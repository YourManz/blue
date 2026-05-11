import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createHash } from "crypto";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id: adId } = await params;

  const ad = await db.guideAdvertisement.findUnique({
    where: { id: adId, status: "ACTIVE" },
    include: { product: { select: { affiliateUrl: true } } },
  });
  if (!ad) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex");

  await Promise.all([
    db.adClick.create({ data: { adId, userId: session?.user.id, ipHash } }),
    db.guideAdvertisement.update({ where: { id: adId }, data: { clickCount: { increment: 1 } } }),
  ]);

  return NextResponse.redirect(ad.product.affiliateUrl, 302);
}
