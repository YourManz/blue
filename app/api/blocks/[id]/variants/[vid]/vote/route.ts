import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; vid: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: blockId, vid: variantId } = await params;
  const variant = await db.blockVariant.findUnique({ where: { id: variantId } });
  if (!variant || variant.blockId !== blockId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const spec = variant.contextSpec as object | null;

  // Check for existing vote on this (block, user, contextSpec) combination
  const existing = await db.blockVariantVote.findFirst({
    where: {
      blockId,
      userId: session.user.id,
      contextSpec: spec === null ? null : { equals: spec },
    },
  });

  if (existing) {
    // Toggle off — remove vote and decrement
    await db.$transaction([
      db.blockVariantVote.delete({ where: { id: existing.id } }),
      db.blockVariant.update({ where: { id: existing.variantId }, data: { voteCount: { decrement: 1 } } }),
    ]);
    return NextResponse.json({ voted: false, voteCount: variant.voteCount - 1 });
  }

  // New vote — create and increment
  await db.$transaction([
    db.blockVariantVote.create({
      data: { blockId, variantId, userId: session.user.id, contextSpec: spec },
    }),
    db.blockVariant.update({ where: { id: variantId }, data: { voteCount: { increment: 1 } } }),
  ]);
  return NextResponse.json({ voted: true, voteCount: variant.voteCount + 1 });
}
