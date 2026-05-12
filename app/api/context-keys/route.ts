import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export async function GET() {
  const keys = await db.contextKey.findMany({
    orderBy: { label: "asc" },
    include: { values: { orderBy: { label: "asc" }, select: { id: true, slug: true, label: true } } },
  });
  return NextResponse.json(keys);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const schema = z.object({
    slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(60),
    label: z.string().min(2).max(80),
    description: z.string().optional(),
  });
  try {
    const body = schema.parse(await req.json());
    const key = await db.contextKey.create({ data: body });
    return NextResponse.json(key, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    if ((err as { code?: string }).code === "P2002") return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
