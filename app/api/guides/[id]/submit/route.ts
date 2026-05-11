import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createPanelForGuide } from "@/lib/panels";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const guide = await db.guide.findUnique({
    where: { id },
    include: {
      currentVersion: true,
      hierarchyLinks: {
        include: {
          hierarchy: { include: { subject: true } },
          level: true,
        },
      },
      prerequisites: {
        include: {
          prerequisite: { include: { hierarchyLinks: { include: { level: true } } } },
        },
      },
    },
  });

  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (guide.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!["DRAFT", "NEEDS_REVISION"].includes(guide.status)) {
    return NextResponse.json({ error: "Guide is not in a submittable state" }, { status: 400 });
  }
  if (!guide.currentVersion) {
    return NextResponse.json({ error: "Guide has no content" }, { status: 400 });
  }

  const primaryLink = guide.hierarchyLinks.find((l) => l.isPrimary);
  if (!primaryLink) {
    return NextResponse.json({ error: "Guide must belong to at least one hierarchy" }, { status: 400 });
  }

  // Validate level completability for all prerequisites in the same hierarchy
  for (const prereq of guide.prerequisites) {
    const prereqLink = prereq.prerequisite.hierarchyLinks.find(
      (l) => l.hierarchyId === primaryLink.hierarchyId
    );
    if (!prereqLink) continue;
    if (prereqLink.level.levelNumber >= primaryLink.level.levelNumber) {
      return NextResponse.json(
        { error: `Prerequisite "${prereq.prerequisite.id}" must be at a strictly lower level` },
        { status: 400 }
      );
    }
  }

  await db.guide.update({ where: { id }, data: { status: "PENDING_REVIEW" } });

  // Attempt to create a verification panel
  const result = await createPanelForGuide(
    id,
    guide.currentVersion.id,
    primaryLink.hierarchy.subjectId,
    primaryLink.level.levelNumber,
    primaryLink.level.reviewWindowHours,
    guide.authorId
  );

  if (result.queued) {
    return NextResponse.json({ status: "PENDING_REVIEW", queued: true, reason: result.reason });
  }

  return NextResponse.json({ status: "UNDER_REVIEW", panelId: result.panel.id });
}
