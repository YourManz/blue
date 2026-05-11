import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePanel } from "@/lib/panels";
import { z } from "zod";

const voteSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  justification: z.string().min(50, "Justification must be at least 50 characters"),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: panelId } = await params;

  const panel = await db.verificationPanel.findUnique({
    where: { id: panelId },
    include: { members: { where: { userId: session.user.id } } },
  });

  if (!panel) return NextResponse.json({ error: "Panel not found" }, { status: 404 });
  if (panel.status !== "OPEN") return NextResponse.json({ error: "Panel is closed" }, { status: 400 });
  if (panel.deadlineAt < new Date()) return NextResponse.json({ error: "Panel deadline has passed" }, { status: 400 });
  if (panel.members.length === 0) return NextResponse.json({ error: "You are not a member of this panel" }, { status: 403 });

  const existingVote = await db.verificationVote.findUnique({
    where: { panelId_voterId: { panelId, voterId: session.user.id } },
  });
  if (existingVote) return NextResponse.json({ error: "You have already voted" }, { status: 409 });

  try {
    const { decision, justification } = voteSchema.parse(await req.json());

    await db.verificationVote.create({
      data: { panelId, voterId: session.user.id, decision, justification },
    });

    // Notify guide author of vote progress
    await db.notification.create({
      data: {
        userId: (await db.guide.findUnique({ where: { id: panel.guideId }, select: { authorId: true } }))!.authorId,
        type: "PANEL_VOTE",
        title: "New vote on your guide",
        body: `A verifier has voted on your guide.`,
        linkPath: `/guides/${panel.guideId}`,
      },
    });

    // Try to resolve the panel after each vote
    await resolvePanel(panelId);

    return NextResponse.json({ ok: true, decision });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
