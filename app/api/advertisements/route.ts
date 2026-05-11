import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const adSchema = z.object({
  guideId: z.string().cuid(),
  productId: z.string().cuid(),
  relevanceNote: z.string().min(10).max(500).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session || !["ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const ads = await db.guideAdvertisement.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      guide: { select: { title: true, slug: true } },
      product: { include: { advertiser: { select: { name: true } } } },
    },
  });
  return NextResponse.json(ads);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = adSchema.parse(await req.json());
    const ad = await db.guideAdvertisement.create({ data: body });
    return NextResponse.json(ad, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
