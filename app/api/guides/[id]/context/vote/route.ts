import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  const { contextKeyId, contextValueId } = await req.json();
  if (!contextKeyId || !contextValueId) {
    return NextResponse.json({ error: "contextKeyId and contextValueId required" }, { status: 400 });
  }

  const gck = await db.guideContextKey.findUnique({
    where: { guideId_contextKeyId: { guideId, contextKeyId } },
  });
  if (!gck) return NextResponse.json({ error: "Context key not assigned to this guide" }, { status: 404 });

  // Upsert vote
  await db.guideContextDefaultVote.upsert({
    where: { guideContextKeyId_userId: { guideContextKeyId: gck.id, userId: session.user.id } },
    update: { contextValueId },
    create: { guideContextKeyId: gck.id, userId: session.user.id, contextValueId },
  });

  // Recompute winner: group votes by contextValueId, pick most popular
  const tallies = await db.guideContextDefaultVote.groupBy({
    by: ["contextValueId"],
    where: { guideContextKeyId: gck.id },
    _count: { contextValueId: true },
    orderBy: { _count: { contextValueId: "desc" } },
  });

  const winnerId = tallies[0]?.contextValueId ?? null;
  await db.guideContextKey.update({
    where: { id: gck.id },
    data: { defaultValueId: winnerId },
  });

  return NextResponse.json({ defaultValueId: winnerId });
}
