import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateGuideSchema } from "@/lib/validation/guide";
import { extractBlockSlugs } from "@/lib/blocks";
import { z } from "zod";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guide = await db.guide.findUnique({
    where: { id },
    include: {
      author: { select: { name: true, id: true } },
      currentVersion: true,
      hierarchyLinks: {
        include: {
          hierarchy: { select: { name: true, slug: true } },
          level: { select: { levelNumber: true, name: true } },
        },
      },
      prerequisites: {
        include: {
          prerequisite: {
            select: {
              id: true,
              slug: true,
              title: true,
              summary: true,
              hierarchyLinks: {
                include: { level: { select: { levelNumber: true } } },
              },
            },
          },
        },
      },
      methods: {
        where: { status: "PUBLISHED" },
        include: { currentVersion: true },
        orderBy: { order: "asc" },
      },
      _count: { select: { ratings: true, comments: true } },
    },
  });
  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(guide);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const guide = await db.guide.findUnique({ where: { id } });
  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAuthorOrAdmin = guide.authorId === session.user.id || session.user.role === "ADMIN";
  if (!isAuthorOrAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = updateGuideSchema.parse(await req.json());
    const lastVersion = await db.guideVersion.findFirst({
      where: { guideId: id },
      orderBy: { versionNumber: "desc" },
    });
    const nextVersion = (lastVersion?.versionNumber ?? 0) + 1;

    const updated = await db.$transaction(async (tx) => {
      const version = await tx.guideVersion.create({
        data: {
          guideId: id,
          authorId: session.user.id,
          versionNumber: nextVersion,
          title: body.title,
          summary: body.summary,
          body: body.body,
          materialsNeeded: body.materialsNeeded,
          changeNote: body.changeNote ?? "Updated",
        },
      });
      const guide = await tx.guide.update({
        where: { id },
        data: {
          title: body.title,
          summary: body.summary,
          bodySnapshot: body.body,
          currentVersionId: version.id,
          status: "DRAFT",
        },
      });

      // Sync GuideBlock join rows with current block references in body
      const slugs = extractBlockSlugs(body.body);
      const referencedBlocks = slugs.length > 0
        ? await tx.block.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } })
        : [];
      await tx.guideBlock.deleteMany({ where: { guideId: id } });
      if (referencedBlocks.length > 0) {
        await tx.guideBlock.createMany({
          data: referencedBlocks.map((b) => ({
            guideId: id,
            blockId: b.id,
            order: slugs.indexOf(b.slug),
          })),
        });
      }

      return guide;
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors }, { status: 400 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
