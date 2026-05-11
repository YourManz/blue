import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const resolveSchema = z.object({
  resolution: z.string().min(10).max(2000),
  verdict: z.enum(["RESOLVED", "DISMISSED"]),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || !["AUDITOR", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const dispute = await db.dispute.findUnique({ where: { id } });
  if (!dispute) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!["OPEN", "UNDER_REVIEW"].includes(dispute.status)) {
    return NextResponse.json({ error: "Dispute already resolved" }, { status: 400 });
  }

  try {
    const { resolution, verdict } = resolveSchema.parse(await req.json());
    const updated = await db.dispute.update({
      where: { id },
      data: { status: verdict, resolution, auditorId: session.user.id, resolvedAt: new Date() },
    });

    // Notify opener
    await db.notification.create({
      data: {
        userId: dispute.openerId,
        type: "DISPUTE_RESOLVED",
        title: `Dispute ${verdict.toLowerCase()}`,
        body: resolution,
        linkPath: `/disputes/${id}`,
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
