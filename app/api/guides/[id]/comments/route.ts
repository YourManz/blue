import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const commentSchema = z.object({
  body: z.string().min(2).max(2000),
  parentId: z.string().cuid().optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const comments = await db.comment.findMany({
    where: { guideId: id, parentId: null, isDeleted: false },
    orderBy: { createdAt: "asc" },
    include: {
      author: { select: { name: true, id: true } },
      replies: {
        where: { isDeleted: false },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return NextResponse.json(comments);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  try {
    const body = commentSchema.parse(await req.json());
    const comment = await db.comment.create({
      data: { guideId, authorId: session.user.id, body: body.body, parentId: body.parentId },
      include: { author: { select: { name: true } } },
    });
    return NextResponse.json(comment, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
