import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createGuideSchema } from "@/lib/validation/guide";
import { z } from "zod";
import slugify from "@/lib/slugify";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const hierarchyId = searchParams.get("hierarchyId") ?? undefined;
  const levelId = searchParams.get("levelId") ?? undefined;
  const status = searchParams.get("status") ?? "PUBLISHED";

  const guides = await db.guide.findMany({
    where: {
      status: status as never,
      ...(q ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { summary: { contains: q, mode: "insensitive" } },
        ],
      } : {}),
      ...(hierarchyId || levelId ? {
        hierarchyLinks: {
          some: {
            ...(hierarchyId ? { hierarchyId } : {}),
            ...(levelId ? { levelId } : {}),
          },
        },
      } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      author: { select: { name: true } },
      hierarchyLinks: {
        include: {
          hierarchy: { select: { name: true, slug: true } },
          level: { select: { levelNumber: true, name: true } },
        },
      },
    },
  });
  return NextResponse.json(guides);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = createGuideSchema.parse(await req.json());
    const slug = slugify(body.title);

    const guide = await db.$transaction(async (tx) => {
      const g = await tx.guide.create({
        data: {
          slug,
          title: body.title,
          summary: body.summary,
          bodySnapshot: body.body,
          authorId: session.user.id,
          status: "DRAFT",
        },
      });

      const version = await tx.guideVersion.create({
        data: {
          guideId: g.id,
          authorId: session.user.id,
          versionNumber: 1,
          title: body.title,
          summary: body.summary,
          body: body.body,
          materialsNeeded: body.materialsNeeded,
          changeNote: "Initial version",
        },
      });

      await tx.guide.update({
        where: { id: g.id },
        data: { currentVersionId: version.id },
      });

      await tx.guideHierarchyLink.create({
        data: {
          guideId: g.id,
          hierarchyId: body.hierarchyId,
          levelId: body.levelId,
          isPrimary: true,
        },
      });

      return g;
    });

    return NextResponse.json(guide, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    if ((err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "A guide with that title already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
