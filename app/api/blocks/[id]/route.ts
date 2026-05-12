import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const block = await db.block.findUnique({
    where: { id },
    include: {
      author: { select: { name: true, id: true } },
      variants: { orderBy: [{ contextSpec: "asc" }, { voteCount: "desc" }] },
      _count: { select: { guideRefs: true } },
    },
  });
  if (!block) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(block);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const block = await db.block.findUnique({ where: { id } });
  if (!block) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (block.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schema = z.object({
    title: z.string().min(3).max(200).optional(),
    status: z.enum(["DRAFT", "PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "NEEDS_REVISION", "ARCHIVED"]).optional(),
  });

  try {
    const body = schema.parse(await req.json());
    const updated = await db.block.update({ where: { id }, data: body });
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
