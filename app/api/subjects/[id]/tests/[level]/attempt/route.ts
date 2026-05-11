import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const attemptSchema = z.object({
  answers: z.array(z.number().int().min(0)),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; level: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: subjectId, level: levelStr } = await params;
  const level = Number(levelStr);

  const test = await db.verifierTest.findUnique({
    where: { subjectId_level: { subjectId, level } },
  });
  if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });

  // Cooldown check — find latest attempt
  const lastAttempt = await db.verifierTestAttempt.findFirst({
    where: { userId: session.user.id, testId: test.id },
    orderBy: { attemptedAt: "desc" },
  });
  if (lastAttempt?.nextRetryAt && lastAttempt.nextRetryAt > new Date()) {
    return NextResponse.json(
      { error: `You must wait until ${lastAttempt.nextRetryAt.toISOString()} to retry` },
      { status: 429 }
    );
  }

  try {
    const { answers } = attemptSchema.parse(await req.json());
    const questions = test.questions as Array<{ correctIndex: number }>;

    if (answers.length !== questions.length) {
      return NextResponse.json({ error: "Answer count mismatch" }, { status: 400 });
    }

    const correct = answers.filter((a, i) => a === questions[i].correctIndex).length;
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= test.passingScore;
    const nextRetryAt = passed ? null : new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Upsert qualification
    let qualificationId: string | null = null;
    if (passed) {
      const existing = await db.verifierQualification.findUnique({
        where: { userId_subjectId: { userId: session.user.id, subjectId } },
      });
      if (existing) {
        const updated = await db.verifierQualification.update({
          where: { id: existing.id },
          data: {
            maxLevel: Math.max(existing.maxLevel, level),
            isActive: true,
            revokedAt: null,
          },
        });
        qualificationId = updated.id;
      } else {
        const created = await db.verifierQualification.create({
          data: { userId: session.user.id, subjectId, maxLevel: level },
        });
        qualificationId = created.id;
      }
    }

    const attempt = await db.verifierTestAttempt.create({
      data: {
        testId: test.id,
        userId: session.user.id,
        qualificationId,
        score,
        passed,
        answers: answers as number[],
        nextRetryAt,
      },
    });

    return NextResponse.json({ score, passed, correct, total: questions.length, attempt });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
