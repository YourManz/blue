import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const panels = await db.verificationPanel.findMany({
    where: {
      status: "OPEN",
      members: { some: { userId: session.user.id } },
    },
    orderBy: { deadlineAt: "asc" },
    include: {
      guide: { select: { id: true, slug: true, title: true, summary: true } },
      guideVersion: { select: { versionNumber: true, body: true, materialsNeeded: true } },
      votes: { where: { voterId: session.user.id }, select: { decision: true, votedAt: true } },
      _count: { select: { votes: true, members: true } },
    },
  });

  return NextResponse.json(panels);
}
