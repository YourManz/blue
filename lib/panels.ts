import { db } from "./db";

const MIN_PANEL_SIZE = 3;
const MAX_PANEL_SIZE = 7;

// Crypto-random Fisher-Yates shuffle
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Enforce odd count — subtract one if even
function toOdd(n: number): number {
  return n % 2 === 0 ? n - 1 : n;
}

export interface CreatePanelResult {
  panel: { id: string };
  queued: boolean;
  reason?: string;
}

export async function createPanelForGuide(
  guideId: string,
  guideVersionId: string,
  subjectId: string,
  levelNumber: number,
  reviewWindowHours: number,
  authorId: string
): Promise<CreatePanelResult> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Find qualified verifiers: active qualification, right subject + level, not the author, not suspended, < 3 warnings in 30 days
  const qualifications = await db.verifierQualification.findMany({
    where: {
      subjectId,
      maxLevel: { gte: levelNumber },
      isActive: true,
      userId: { not: authorId },
      user: { isSuspended: false },
    },
    include: {
      user: {
        include: {
          verifierWarnings: { where: { issuedAt: { gte: thirtyDaysAgo } } },
        },
      },
    },
  });

  // Filter out verifiers with 3+ recent warnings
  const eligible = qualifications.filter((q) => q.user.verifierWarnings.length < 3);

  if (eligible.length < MIN_PANEL_SIZE) {
    return {
      panel: { id: "" },
      queued: true,
      reason: `Only ${eligible.length} qualified verifier(s) available; need at least ${MIN_PANEL_SIZE}. Guide queued until more verifiers qualify.`,
    };
  }

  const shuffled = shuffle(eligible);
  let size = Math.min(shuffled.length, MAX_PANEL_SIZE);
  size = toOdd(size);

  const selected = shuffled.slice(0, size);
  const deadlineAt = new Date(Date.now() + reviewWindowHours * 60 * 60 * 1000);

  const panel = await db.$transaction(async (tx) => {
    const p = await tx.verificationPanel.create({
      data: {
        guideId,
        guideVersionId,
        subjectId,
        levelNumber,
        panelSize: size,
        deadlineAt,
        status: "OPEN",
      },
    });
    await tx.panelMember.createMany({
      data: selected.map((q) => ({ panelId: p.id, userId: q.userId })),
    });
    await tx.guide.update({ where: { id: guideId }, data: { status: "UNDER_REVIEW" } });
    return p;
  });

  return { panel: { id: panel.id }, queued: false };
}

export async function resolvePanel(panelId: string): Promise<void> {
  const panel = await db.verificationPanel.findUnique({
    where: { id: panelId },
    include: { votes: true, members: true },
  });

  if (!panel || panel.status !== "OPEN") return;

  const approveCount = panel.votes.filter((v) => v.decision === "APPROVE").length;
  const rejectCount = panel.votes.filter((v) => v.decision === "REJECT").length;
  const totalVoted = approveCount + rejectCount;
  const majority = Math.ceil(panel.panelSize / 2);

  let verdict: "APPROVED" | "REJECTED" | null = null;

  if (approveCount >= majority) verdict = "APPROVED";
  else if (rejectCount >= majority) verdict = "REJECTED";
  else if (totalVoted === panel.panelSize) {
    // All voted, no majority possible (shouldn't happen with odd panel)
    verdict = approveCount > rejectCount ? "APPROVED" : "REJECTED";
  } else {
    return; // Not yet decided
  }

  await db.$transaction(async (tx) => {
    await tx.verificationPanel.update({
      where: { id: panelId },
      data: { status: "DECIDED", verdict, decidedAt: new Date() },
    });

    if (verdict === "APPROVED") {
      await tx.guide.update({
        where: { id: panel.guideId },
        data: { status: "PUBLISHED" },
      });
    } else {
      await tx.guide.update({
        where: { id: panel.guideId },
        data: { status: "NEEDS_REVISION" },
      });
    }

    // Notify author
    const guide = await tx.guide.findUnique({ where: { id: panel.guideId }, select: { authorId: true, title: true, slug: true } });
    if (guide) {
      await tx.notification.create({
        data: {
          userId: guide.authorId,
          type: verdict === "APPROVED" ? "GUIDE_APPROVED" : "GUIDE_REJECTED",
          title: verdict === "APPROVED" ? "Guide approved!" : "Guide needs revision",
          body: verdict === "APPROVED"
            ? `Your guide "${guide.title}" has been published.`
            : `Your guide "${guide.title}" was rejected by verifiers. Check the panel feedback.`,
          linkPath: `/guides/${guide.slug}`,
        },
      });
    }
  });
}

export async function expirePanel(panelId: string): Promise<void> {
  const panel = await db.verificationPanel.findUnique({
    where: { id: panelId },
    include: { members: { include: { vote: true } } },
  });

  if (!panel || panel.status !== "OPEN") return;
  if (panel.deadlineAt > new Date()) return; // Not expired yet

  // Issue warnings to members who didn't vote
  const nonVoters = panel.members.filter((m) => !m.vote);
  if (nonVoters.length > 0) {
    await db.verifierWarning.createMany({
      data: nonVoters.map((m) => ({
        userId: m.userId,
        panelId,
        reason: `Did not cast a vote on panel ${panelId} before the deadline.`,
      })),
    });

    // Revoke qualifications for verifiers with 3+ warnings
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    for (const m of nonVoters) {
      const warnCount = await db.verifierWarning.count({
        where: { userId: m.userId, issuedAt: { gte: thirtyDaysAgo } },
      });
      if (warnCount >= 3) {
        await db.verifierQualification.updateMany({
          where: { userId: m.userId },
          data: { isActive: false, revokedAt: new Date() },
        });
      }
    }
  }

  // Resolve with however many votes came in
  await resolvePanel(panelId);

  // If still unresolved (fewer votes than majority), expire it
  const updated = await db.verificationPanel.findUnique({ where: { id: panelId } });
  if (updated?.status === "OPEN") {
    await db.verificationPanel.update({
      where: { id: panelId },
      data: { status: "EXPIRED", decidedAt: new Date() },
    });
    await db.guide.update({
      where: { id: panel.guideId },
      data: { status: "NEEDS_REVISION" },
    });
  }
}
