import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createPatch } from "diff";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const from = Number(searchParams.get("from") ?? 1);
  const to = Number(searchParams.get("to") ?? 2);

  const [vA, vB] = await Promise.all([
    db.guideVersion.findUnique({ where: { guideId_versionNumber: { guideId: id, versionNumber: from } } }),
    db.guideVersion.findUnique({ where: { guideId_versionNumber: { guideId: id, versionNumber: to } } }),
  ]);

  if (!vA || !vB) return NextResponse.json({ error: "Version not found" }, { status: 404 });

  const patch = createPatch(
    `guide-${id}.md`,
    vA.body,
    vB.body,
    `v${from}`,
    `v${to}`
  );

  return NextResponse.json({ from, to, patch });
}
