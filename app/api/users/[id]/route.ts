import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      image: true,
      role: true,
      reputation: true,
      createdAt: true,
      verifierQualifications: {
        where: { isActive: true },
        include: { subject: { select: { name: true, slug: true } } },
      },
      guidesAuthored: {
        where: { status: "PUBLISHED" },
        select: { id: true, slug: true, title: true, summary: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      _count: {
        select: {
          guidesAuthored: true,
          votes: true,
          comments: true,
        },
      },
    },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(user);
}
