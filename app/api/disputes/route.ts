import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const disputeSchema = z.object({
  type: z.enum(["CONTENT_ACCURACY", "HIERARCHY_PLACEMENT", "VERIFIER_MISCONDUCT", "VOTE_MANIPULATION", "DUPLICATE_GUIDE"]),
  guideId: z.string().cuid().optional(),
  panelId: z.string().cuid().optional(),
  description: z.string().min(20).max(2000),
  evidence: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAuditorOrAdmin = ["AUDITOR", "ADMIN"].includes(session.user.role);
  const disputes = await db.dispute.findMany({
    where: isAuditorOrAdmin ? undefined : { openerId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      opener: { select: { name: true } },
      guide: { select: { title: true, slug: true } },
    },
  });
  return NextResponse.json(disputes);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Good-standing checks
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.isSuspended) return NextResponse.json({ error: "Account suspended" }, { status: 403 });

  // Max 2 open disputes at a time
  const openCount = await db.dispute.count({
    where: { openerId: session.user.id, status: { in: ["OPEN", "UNDER_REVIEW"] } },
  });
  if (openCount >= 2) {
    return NextResponse.json({ error: "You already have 2 open disputes. Resolve them before opening a new one." }, { status: 400 });
  }

  // 7-day cooldown between disputes
  if (user.lastDisputeAt) {
    const cooldownEnd = new Date(user.lastDisputeAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    if (cooldownEnd > new Date()) {
      return NextResponse.json({ error: `You must wait until ${cooldownEnd.toDateString()} before opening another dispute.` }, { status: 429 });
    }
  }

  try {
    const body = disputeSchema.parse(await req.json());

    const [dispute] = await db.$transaction([
      db.dispute.create({ data: { ...body, openerId: session.user.id } }),
      db.user.update({ where: { id: session.user.id }, data: { lastDisputeAt: new Date() } }),
    ]);

    return NextResponse.json(dispute, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
