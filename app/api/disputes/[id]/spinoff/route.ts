import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const spinoffSchema = z.object({
  reason: z.string().min(20).max(1000),
  newSlug: z.string().regex(/^[a-z0-9-]+$/).min(3).max(100),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || !["AUDITOR", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: disputeId } = await params;
  const dispute = await db.dispute.findUnique({
    where: { id: disputeId },
    include: { guide: { include: { currentVersion: true, hierarchyLinks: true } } },
  });
  if (!dispute) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!dispute.guideId || !dispute.guide) {
    return NextResponse.json({ error: "Dispute is not attached to a guide" }, { status: 400 });
  }
  if (dispute.spinoff) {
    return NextResponse.json({ error: "Spinoff already created for this dispute" }, { status: 409 });
  }

  try {
    const { reason, newSlug } = spinoffSchema.parse(await req.json());
    const originalGuide = dispute.guide;

    const spinoffResult = await db.$transaction(async (tx) => {
      // Create new guide as a fork
      const newGuide = await tx.guide.create({
        data: {
          slug: newSlug,
          title: `${originalGuide.title} (fork)`,
          summary: originalGuide.summary,
          bodySnapshot: originalGuide.bodySnapshot,
          authorId: originalGuide.authorId,
          status: "DRAFT",
        },
      });

      // Copy current version as the fork's first version
      if (originalGuide.currentVersion) {
        const newVersion = await tx.guideVersion.create({
          data: {
            guideId: newGuide.id,
            authorId: session.user.id,
            versionNumber: 1,
            title: originalGuide.currentVersion.title,
            summary: originalGuide.currentVersion.summary,
            body: originalGuide.currentVersion.body,
            materialsNeeded: originalGuide.currentVersion.materialsNeeded,
            changeNote: `Spun off from ${originalGuide.slug} via dispute ${disputeId}`,
          },
        });
        await tx.guide.update({
          where: { id: newGuide.id },
          data: { currentVersionId: newVersion.id },
        });
      }

      // Create spinoff record
      const spinoff = await tx.guideSpinoff.create({
        data: { disputeId, originalGuideId: originalGuide.id, newGuideId: newGuide.id, reason },
      });

      // Mark dispute as resolved
      await tx.dispute.update({
        where: { id: disputeId },
        data: {
          status: "RESOLVED",
          resolution: `Guide forked into ${newSlug}. ${reason}`,
          auditorId: session.user.id,
          resolvedAt: new Date(),
        },
      });

      return { spinoff, newGuide };
    });

    return NextResponse.json(spinoffResult, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    if ((err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "That slug is already taken" }, { status: 409 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
