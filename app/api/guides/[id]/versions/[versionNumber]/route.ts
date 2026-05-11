import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; versionNumber: string }> }
) {
  const { id, versionNumber } = await params;
  const version = await db.guideVersion.findUnique({
    where: { guideId_versionNumber: { guideId: id, versionNumber: Number(versionNumber) } },
    include: { author: { select: { name: true } } },
  });
  if (!version) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(version);
}
