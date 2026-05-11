import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// DFS cycle detection — returns true if adding prerequisiteId would create a cycle
async function wouldCreateCycle(guideId: string, newPrereqId: string): Promise<boolean> {
  // Walk prerequisite graph upward from newPrereqId; if we reach guideId, it's a cycle
  const visited = new Set<string>();
  const queue = [newPrereqId];
  while (queue.length > 0) {
    const current = queue.pop()!;
    if (current === guideId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const prereqs = await db.guidePrerequisite.findMany({
      where: { guideId: current },
      select: { prerequisiteId: true },
    });
    queue.push(...prereqs.map((p) => p.prerequisiteId));
  }
  return false;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const prereqs = await db.guidePrerequisite.findMany({
    where: { guideId: id },
    include: {
      prerequisite: {
        select: {
          id: true, slug: true, title: true, summary: true,
          hierarchyLinks: { include: { level: { select: { levelNumber: true } }, hierarchy: { select: { name: true } } } },
        },
      },
    },
  });
  return NextResponse.json(prereqs.map((p) => p.prerequisite));
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { prerequisiteId } = await req.json();
  if (!prerequisiteId) return NextResponse.json({ error: "prerequisiteId required" }, { status: 400 });
  if (prerequisiteId === id) return NextResponse.json({ error: "A guide cannot require itself" }, { status: 400 });

  const [guide, prereq] = await Promise.all([
    db.guide.findUnique({ where: { id }, include: { hierarchyLinks: { include: { level: true } } } }),
    db.guide.findUnique({ where: { id: prerequisiteId }, include: { hierarchyLinks: { include: { level: true } } } }),
  ]);

  if (!guide || !prereq) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (guide.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Level check: prereq must be at a strictly lower level in a shared hierarchy
  const sharedHierarchyIds = guide.hierarchyLinks.map((l) => l.hierarchyId);
  const prereqLinks = prereq.hierarchyLinks.filter((l) => sharedHierarchyIds.includes(l.hierarchyId));

  let levelOk = prereqLinks.length === 0; // if no shared hierarchy, allow (cross-hierarchy case)
  for (const pLink of prereqLinks) {
    const gLink = guide.hierarchyLinks.find((l) => l.hierarchyId === pLink.hierarchyId);
    if (gLink && pLink.level.levelNumber < gLink.level.levelNumber) {
      levelOk = true;
      break;
    }
  }
  if (!levelOk) {
    return NextResponse.json({ error: "Prerequisite must be at a strictly lower level" }, { status: 400 });
  }

  // Cycle detection
  if (await wouldCreateCycle(id, prerequisiteId)) {
    return NextResponse.json({ error: "Adding this prerequisite would create a circular dependency" }, { status: 400 });
  }

  const link = await db.guidePrerequisite.create({ data: { guideId: id, prerequisiteId } });
  return NextResponse.json(link, { status: 201 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { prerequisiteId } = await req.json();

  const guide = await db.guide.findUnique({ where: { id } });
  if (!guide) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (guide.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.guidePrerequisite.deleteMany({ where: { guideId: id, prerequisiteId } });
  return NextResponse.json({ ok: true });
}
