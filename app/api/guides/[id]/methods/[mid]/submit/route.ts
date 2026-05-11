import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createPanelForGuide } from "@/lib/panels";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string; mid: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId, mid: methodId } = await params;
  const [guide, method] = await Promise.all([
    db.guide.findUnique({
      where: { id: guideId },
      include: { hierarchyLinks: { include: { hierarchy: { include: { subject: true } }, level: true }, where: { isPrimary: true } } },
    }),
    db.method.findUnique({ where: { id: methodId }, include: { currentVersion: true } }),
  ]);

  if (!guide || !method) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (method.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!["DRAFT", "NEEDS_REVISION"].includes(method.status)) {
    return NextResponse.json({ error: "Method is not in a submittable state" }, { status: 400 });
  }
  if (!method.currentVersion) return NextResponse.json({ error: "Method has no content" }, { status: 400 });

  const primaryLink = guide.hierarchyLinks[0];
  if (!primaryLink) return NextResponse.json({ error: "Guide has no primary hierarchy" }, { status: 400 });

  await db.method.update({ where: { id: methodId }, data: { status: "PENDING_REVIEW" } });

  const result = await createPanelForGuide(
    guideId,
    method.currentVersion.id,
    primaryLink.hierarchy.subjectId,
    primaryLink.level.levelNumber,
    primaryLink.level.reviewWindowHours,
    method.authorId
  );

  return NextResponse.json({ status: "PENDING_REVIEW", queued: result.queued });
}
