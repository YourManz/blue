import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { canonicalizeSpec } from "@/lib/blocks";
import { z } from "zod";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: blockId } = await params;
  const variants = await db.blockVariant.findMany({
    where: { blockId },
    orderBy: [{ voteCount: "desc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(variants);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: blockId } = await params;
  const block = await db.block.findUnique({ where: { id: blockId } });
  if (!block) return NextResponse.json({ error: "Block not found" }, { status: 404 });

  const schema = z.object({
    contextSpec: z.record(z.string()).nullable().default(null),
    body: z.string().min(1),
  });

  try {
    const body = schema.parse(await req.json());
    // Normalize spec: sort keys for stable comparison
    const spec = body.contextSpec
      ? JSON.parse(canonicalizeSpec(body.contextSpec))
      : null;

    // App-level uniqueness check (Prisma can't unique-index jsonb null)
    const existing = await db.blockVariant.findFirst({
      where: {
        blockId,
        contextSpec: spec === null ? null : { equals: spec },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "A variant for this context already exists" }, { status: 409 });
    }

    const variant = await db.blockVariant.create({
      data: { blockId, contextSpec: spec, body: body.body },
    });
    return NextResponse.json(variant, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
