import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const methodSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(80),
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(500),
  body: z.string().min(50),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const methods = await db.method.findMany({
    where: { guideId: id },
    orderBy: { order: "asc" },
    include: { currentVersion: true, author: { select: { name: true } } },
  });
  return NextResponse.json(methods);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: guideId } = await params;
  const guide = await db.guide.findUnique({ where: { id: guideId } });
  if (!guide) return NextResponse.json({ error: "Guide not found" }, { status: 404 });

  try {
    const body = methodSchema.parse(await req.json());
    const method = await db.$transaction(async (tx) => {
      const m = await tx.method.create({
        data: { guideId, slug: body.slug, title: body.title, summary: body.summary, authorId: session.user.id, status: "DRAFT" },
      });
      const version = await tx.methodVersion.create({
        data: { methodId: m.id, authorId: session.user.id, versionNumber: 1, title: body.title, summary: body.summary, body: body.body, changeNote: "Initial version" },
      });
      return tx.method.update({ where: { id: m.id }, data: { currentVersionId: version.id } });
    });
    return NextResponse.json(method, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
