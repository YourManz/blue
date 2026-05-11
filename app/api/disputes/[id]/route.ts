import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const dispute = await db.dispute.findUnique({
    where: { id },
    include: {
      opener: { select: { name: true, id: true } },
      auditor: { select: { name: true } },
      guide: { select: { title: true, slug: true } },
      votes: { include: { user: { select: { name: true } } } },
      spinoff: true,
    },
  });
  if (!dispute) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isOpener = dispute.openerId === session.user.id;
  const isAuditorOrAdmin = ["AUDITOR", "ADMIN"].includes(session.user.role);
  if (!isOpener && !isAuditorOrAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(dispute);
}
