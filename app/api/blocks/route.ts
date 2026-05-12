import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import slugify from "@/lib/slugify";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const status = (searchParams.get("status") ?? "PUBLISHED") as never;

  const blocks = await db.block.findMany({
    where: {
      status,
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      author: { select: { name: true } },
      _count: { select: { variants: true, guideRefs: true } },
    },
  });
  return NextResponse.json(blocks);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schema = z.object({
    title: z.string().min(3).max(200),
    slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(100).optional(),
    body: z.string().min(1),
  });

  try {
    const body = schema.parse(await req.json());
    const slug = body.slug ?? slugify(body.title);

    const result = await db.$transaction(async (tx) => {
      const block = await tx.block.create({
        data: { slug, title: body.title, authorId: session.user.id, status: "DRAFT" },
      });
      const variant = await tx.blockVariant.create({
        data: { blockId: block.id, contextSpec: null, body: body.body },
      });
      return { block, variant };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    if ((err as { code?: string }).code === "P2002") return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
