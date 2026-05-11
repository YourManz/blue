import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const panel = await db.verificationPanel.findUnique({
    where: { id },
    include: {
      guide: {
        select: {
          id: true, slug: true, title: true, summary: true, authorId: true,
          prerequisites: { include: { prerequisite: { select: { slug: true, title: true } } } },
        },
      },
      guideVersion: true,
      members: {
        include: {
          user: { select: { name: true, id: true } },
          vote: { select: { decision: true, justification: true, votedAt: true } },
        },
      },
      votes: {
        include: { voter: { select: { name: true } } },
      },
    },
  });
  if (!panel) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Only panel members, admins, or auditors can see it
  const isMember = panel.members.some((m) => m.userId === session.user.id);
  const isAdminOrAuditor = ["ADMIN", "AUDITOR"].includes(session.user.role);
  if (!isMember && !isAdminOrAuditor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(panel);
}
