import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const progressSchema = z.object({ action: z.enum(["start", "complete"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  const { action } = progressSchema.parse(await req.json());

  const progress = await db.readingProgress.upsert({
    where: { userId_guideId: { userId: session.user.id, guideId } },
    update: {
      lastViewedAt: new Date(),
      ...(action === "complete" ? { completedAt: new Date() } : {}),
    },
    create: {
      userId: session.user.id,
      guideId,
      ...(action === "complete" ? { completedAt: new Date() } : {}),
    },
  });
  return NextResponse.json(progress);
}
