import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { value } = await req.json();
  if (value !== 1 && value !== -1) {
    return NextResponse.json({ error: "value must be 1 or -1" }, { status: 400 });
  }

  const guide = await db.guide.findUnique({ where: { id } });
  if (!guide || guide.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Guide not found or not published" }, { status: 404 });
  }

  const rating = await db.guideRating.upsert({
    where: { userId_guideId: { userId: session.user.id, guideId: id } },
    update: { value, ratedAt: new Date() },
    create: { userId: session.user.id, guideId: id, value },
  });

  // Check downvote threshold — if triggered, set guide back to PENDING_REVIEW
  if (value === -1) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const link = await db.guideHierarchyLink.findFirst({
      where: { guideId: id, isPrimary: true },
      include: { level: { select: { downvoteThreshold: true } } },
    });
    const threshold = link?.level.downvoteThreshold ?? 10;
    const recentDownvotes = await db.guideRating.count({
      where: { guideId: id, value: -1, ratedAt: { gte: thirtyDaysAgo } },
    });
    const openPanel = await db.verificationPanel.findFirst({
      where: { guideId: id, status: "OPEN" },
    });
    if (recentDownvotes >= threshold && !openPanel) {
      await db.guide.update({ where: { id }, data: { status: "PENDING_REVIEW" } });
    }
  }

  return NextResponse.json(rating);
}
