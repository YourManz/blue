import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createHierarchySchema } from "@/lib/validation/guide";
import { z } from "zod";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const subjectId = searchParams.get("subjectId") ?? undefined;

  const hierarchies = await db.hierarchy.findMany({
    where: subjectId ? { subjectId } : undefined,
    orderBy: { name: "asc" },
    include: {
      subject: { select: { name: true, slug: true } },
      _count: { select: { levels: true, guideLinks: true } },
    },
  });
  return NextResponse.json(hierarchies);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = createHierarchySchema.parse(await req.json());
    const hierarchy = await db.hierarchy.create({
      data: { ...body, ownerId: session.user.id },
    });
    return NextResponse.json(hierarchy, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
