import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createLevelSchema } from "@/lib/validation/guide";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: hierarchyId } = await params;
  const hierarchy = await db.hierarchy.findUnique({ where: { id: hierarchyId } });
  if (!hierarchy) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isOwnerOrAdmin =
    hierarchy.ownerId === session.user.id || session.user.role === "ADMIN";
  if (!isOwnerOrAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = createLevelSchema.parse(await req.json());
    const level = await db.hierarchyLevel.create({ data: { ...body, hierarchyId } });
    return NextResponse.json(level, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
