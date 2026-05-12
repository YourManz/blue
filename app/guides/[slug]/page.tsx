import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import GuideActions from "./GuideActions";
import GuideBodyClient from "@/components/GuideBodyClient";
import { STATUS_LABELS } from "@/lib/status";
import {
  extractBlockSlugs,
  buildVariantMap,
  buildActiveContext,
  splitIntoSegments,
} from "@/lib/blocks";
import type { ContextKeyDef } from "@/lib/blocks";

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  await db.guide.update({ where: { slug }, data: { viewCount: { increment: 1 } } }).catch(() => {});

  const guide = await db.guide.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true, id: true } },
      currentVersion: true,
      hierarchyLinks: {
        include: {
          hierarchy: { select: { name: true, slug: true, subject: { select: { name: true, slug: true } } } },
          level: { select: { levelNumber: true, name: true } },
        },
      },
      prerequisites: {
        include: {
          prerequisite: { select: { id: true, slug: true, title: true, summary: true } },
        },
      },
      methods: {
        where: { status: "PUBLISHED" },
        include: { currentVersion: { select: { title: true, summary: true, body: true } } },
        orderBy: { order: "asc" },
      },
      _count: { select: { versions: true, comments: true, ratings: true } },
    },
  });
  if (!guide) notFound();

  const body = guide.currentVersion?.body ?? "";
  const slugs = extractBlockSlugs(body);

  const [blocks, guideContextKeys] = await Promise.all([
    slugs.length > 0
      ? db.block.findMany({ where: { slug: { in: slugs }, status: "PUBLISHED" }, include: { variants: true } })
      : Promise.resolve([]),
    db.guideContextKey.findMany({
      where: { guideId: guide.id },
      include: {
        contextKey: { include: { values: { orderBy: { label: "asc" }, select: { id: true, slug: true, label: true } } } },
        defaultValue: { select: { id: true, slug: true, label: true } },
      },
    }),
  ]);

  const variantMap = buildVariantMap(blocks);
  const segments = splitIntoSegments(body);
  const contextKeyDefs: ContextKeyDef[] = guideContextKeys.map((gck) => ({
    slug: gck.contextKey.slug,
    label: gck.contextKey.label,
    values: gck.contextKey.values,
    defaultValueSlug: gck.defaultValue?.slug ?? null,
  }));

  const isAuthorOrAdmin = session && (session.user.id === guide.authorId || session.user.role === "ADMIN");
  const primaryLink = guide.hierarchyLinks.find((l) => l.isPrimary) ?? guide.hierarchyLinks[0];

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Breadcrumb */}
      {primaryLink && (
        <div className="font-mono text-xs text-smoke uppercase tracking-widest mb-8 flex gap-2 items-center flex-wrap">
          <Link href="/subjects" className="hover:text-parchment transition-colors">Subjects</Link>
          <span>/</span>
          <Link href={`/subjects/${primaryLink.hierarchy.subject.slug}`} className="hover:text-parchment transition-colors">
            {primaryLink.hierarchy.subject.name}
          </Link>
          <span>/</span>
          <Link href={`/hierarchies/${primaryLink.hierarchy.slug}`} className="hover:text-parchment transition-colors">
            {primaryLink.hierarchy.name}
          </Link>
          <span>/</span>
          <span>Level {primaryLink.level.levelNumber}</span>
        </div>
      )}

      <div className="flex gap-14">
        {/* Main */}
        <article className="flex-1 min-w-0">
          {/* Header */}
          <div className="border-b border-wire pb-8 mb-8">
            <h1 className="font-serif text-4xl text-parchment leading-tight mb-3">
              {guide.title}
            </h1>
            <p className="text-smoke text-lg leading-relaxed mb-5">{guide.summary}</p>
            <div className="flex items-center gap-5 font-mono text-xs text-smoke uppercase tracking-widest">
              <span>{guide.author.name}</span>
              <span>·</span>
              <span>{guide._count.versions} {guide._count.versions === 1 ? "version" : "versions"}</span>
              <span>·</span>
              <span>{guide.viewCount} views</span>
              <span>·</span>
              <Link href={`/guides/${slug}/history`} className="hover:text-parchment transition-colors">
                History
              </Link>
              <span>·</span>
              <Link href={`/guides/${slug}/discuss`} className="hover:text-parchment transition-colors">
                {guide._count.comments} comments
              </Link>
              <span className="ml-auto text-gold">{STATUS_LABELS[guide.status] ?? guide.status}</span>
            </div>
          </div>

          {/* Actions */}
          {(isAuthorOrAdmin || session) && (
            <div className="mb-8">
              <GuideActions
                guideId={guide.id}
                guideSlug={slug}
                status={guide.status}
                isAuthorOrAdmin={!!isAuthorOrAdmin}
                isSignedIn={!!session}
              />
            </div>
          )}

          {/* Materials */}
          {guide.currentVersion?.materialsNeeded && (
            <div className="border-l-2 border-gold bg-gold-dim px-5 py-4 mb-8">
              <p className="font-mono text-xs text-gold uppercase tracking-widest mb-2">
                Materials needed
              </p>
              <p className="text-sm text-parchment leading-relaxed whitespace-pre-line">
                {guide.currentVersion.materialsNeeded}
              </p>
            </div>
          )}

          {/* Body */}
          {guide.currentVersion?.body ? (
            <GuideBodyClient
              segments={segments}
              variantMap={variantMap}
              contextKeys={contextKeyDefs}
              guideSlug={slug}
            />
          ) : (
            <p className="text-smoke italic font-mono text-sm">No content yet.</p>
          )}

          {/* Methods */}
          {guide.methods.length > 0 && (
            <section className="mt-14 border-t border-wire pt-10">
              <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-6">
                Methods — {guide.methods.length} approaches
              </p>
              <div className="divide-y divide-wire">
                {guide.methods.map((m, i) => (
                  <div key={m.id} className="py-6">
                    <div className="flex items-baseline gap-4 mb-2">
                      <span className="font-serif text-xl text-gold">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="font-sans font-medium text-parchment">
                        {m.currentVersion?.title ?? m.title}
                      </h3>
                    </div>
                    <p className="text-smoke text-sm leading-relaxed ml-8">
                      {m.currentVersion?.summary ?? m.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sidebar */}
        <aside className="w-52 shrink-0 space-y-8">
          {guide.prerequisites.length > 0 && (
            <div>
              <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4 pb-2 border-b border-wire">
                Prerequisites
              </p>
              <ul className="space-y-3">
                {guide.prerequisites.map(({ prerequisite }) => (
                  <li key={prerequisite.id}>
                    <Link
                      href={`/guides/${prerequisite.slug}`}
                      className="text-sm text-smoke hover:text-gold transition-colors block"
                    >
                      {prerequisite.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {guide.hierarchyLinks.length > 1 && (
            <div>
              <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4 pb-2 border-b border-wire">
                Also in
              </p>
              <ul className="space-y-3">
                {guide.hierarchyLinks.filter((l) => !l.isPrimary).map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/hierarchies/${l.hierarchy.slug}`}
                      className="text-sm text-smoke hover:text-gold transition-colors block"
                    >
                      {l.hierarchy.name}
                      <span className="font-mono text-xs ml-1 text-smoke opacity-60">
                        L{l.level.levelNumber}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

