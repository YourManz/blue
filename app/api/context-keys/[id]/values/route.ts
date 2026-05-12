import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id: contextKeyId } = await params;
  const schema = z.object({
    slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(60),
    label: z.string().min(2).max(80),
  });
  try {
    const body = schema.parse(await req.json());
    const value = await db.contextValue.create({ data: { ...body, contextKeyId } });
    return NextResponse.json(value, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    if ((err as { code?: string }).code === "P2002") return NextResponse.json({ error: "Slug already exists for this key" }, { status: 409 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
