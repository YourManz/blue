import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const testSchema = z.object({
  level: z.number().int().min(1),
  title: z.string().min(3).max(100),
  description: z.string().optional(),
  passingScore: z.number().int().min(50).max(100).default(70),
  questions: z.array(
    z.object({
      question: z.string().min(5),
      options: z.array(z.string().min(1)).min(2).max(6),
      correctIndex: z.number().int().min(0),
      explanation: z.string().optional(),
    })
  ).min(3),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tests = await db.verifierTest.findMany({
    where: { subjectId: id },
    orderBy: { level: "asc" },
    select: { id: true, level: true, title: true, description: true, passingScore: true, updatedAt: true },
  });
  return NextResponse.json(tests);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id: subjectId } = await params;
  try {
    const body = testSchema.parse(await req.json());
    const test = await db.verifierTest.upsert({
      where: { subjectId_level: { subjectId, level: body.level } },
      update: { ...body },
      create: { ...body, subjectId },
    });
    return NextResponse.json(test, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
