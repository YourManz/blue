import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const levels = await db.hierarchyLevel.findMany({
    where: { hierarchyId: id },
    orderBy: { levelNumber: "asc" },
    select: { id: true, levelNumber: true, name: true },
  });
  return NextResponse.json(levels);
}
