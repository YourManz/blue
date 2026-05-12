import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: guideId } = await params;
  const keys = await db.guideContextKey.findMany({
    where: { guideId },
    include: {
      contextKey: { include: { values: { orderBy: { label: "asc" }, select: { id: true, slug: true, label: true } } } },
      defaultValue: { select: { id: true, slug: true, label: true } },
    },
  });
  return NextResponse.json(keys);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  const guide = await db.guide.findUnique({ where: { id: guideId } });
  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (guide.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { contextKeyId } = await req.json();
  if (!contextKeyId) return NextResponse.json({ error: "contextKeyId required" }, { status: 400 });

  const key = await db.guideContextKey.upsert({
    where: { guideId_contextKeyId: { guideId, contextKeyId } },
    update: {},
    create: { guideId, contextKeyId },
    include: {
      contextKey: { include: { values: { select: { id: true, slug: true, label: true } } } },
      defaultValue: true,
    },
  });
  return NextResponse.json(key, { status: 201 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  const guide = await db.guide.findUnique({ where: { id: guideId } });
  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (guide.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { contextKeyId } = await req.json();
  await db.guideContextKey.deleteMany({ where: { guideId, contextKeyId } });
  return NextResponse.json({ ok: true });
}
