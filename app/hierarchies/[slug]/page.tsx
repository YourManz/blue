import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function HierarchyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  const hierarchy = await db.hierarchy.findUnique({
    where: { slug },
    include: {
      subject: { select: { name: true, slug: true } },
      owner: { select: { name: true } },
      levels: {
        orderBy: { levelNumber: "asc" },
        include: {
          guideLinks: {
            include: {
              guide: {
                select: {
                  id: true, slug: true, title: true, summary: true, status: true,
                  author: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!hierarchy) notFound();

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <div className="font-mono text-xs text-smoke uppercase tracking-widest mb-8 flex gap-2 items-center">
        <Link href="/subjects" className="hover:text-parchment transition-colors">Subjects</Link>
        <span>/</span>
        <Link href={`/subjects/${hierarchy.subject.slug}`} className="hover:text-parchment transition-colors">
          {hierarchy.subject.name}
        </Link>
        <span>/</span>
        <span className="text-parchment">{hierarchy.name}</span>
      </div>

      {/* Header */}
      <div className="border-b border-wire pb-8 mb-12 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-4xl text-parchment mb-2">{hierarchy.name}</h1>
          {hierarchy.description && (
            <p className="text-smoke max-w-xl">{hierarchy.description}</p>
          )}
          <p className="font-mono text-xs text-smoke mt-3 uppercase tracking-widest">
            by {hierarchy.owner.name} · {hierarchy.levels.length} levels
          </p>
        </div>
        <Link
          href={`/guides/new?hierarchyId=${hierarchy.id}`}
          className="font-mono text-xs bg-gold text-ink px-4 py-2.5 uppercase tracking-widest hover:opacity-90 transition-opacity shrink-0"
        >
          + Submit guide
        </Link>
      </div>

      {/* Levels */}
      {hierarchy.levels.length === 0 ? (
        <p className="text-smoke font-mono text-sm">No levels defined yet.</p>
      ) : (
        <div>
          {hierarchy.levels.map((level, idx) => {
            const published = level.guideLinks.filter((l) => l.guide.status === "PUBLISHED");
            const pending = level.guideLinks.filter((l) => l.guide.status !== "PUBLISHED");
            const isLast = idx === hierarchy.levels.length - 1;

            return (
              <div key={level.id} className="flex gap-10 mb-0">
                {/* Level number + connector */}
                <div className="flex flex-col items-center w-12 shrink-0">
                  <span className="font-serif text-3xl text-gold leading-none">
                    {String(level.levelNumber).padStart(2, "0")}
                  </span>
                  {!isLast && <div className="w-px flex-1 bg-wire mt-4" />}
                </div>

                {/* Content */}
                <div className={`flex-1 ${!isLast ? "pb-12" : "pb-0"}`}>
                  <div className="mb-5">
                    <h2 className="font-sans font-medium text-parchment">
                      {level.name ?? `Level ${level.levelNumber}`}
                    </h2>
                    {level.description && (
                      <p className="text-smoke text-sm mt-1">{level.description}</p>
                    )}
                  </div>

                  {level.guideLinks.length === 0 ? (
                    <p className="font-mono text-xs text-smoke">No guides at this level yet.</p>
                  ) : (
                    <div className="divide-y divide-wire border-t border-wire">
                      {published.map(({ guide }) => (
                        <Link
                          key={guide.id}
                          href={`/guides/${guide.slug}`}
                          className="flex items-start justify-between py-4 group"
                        >
                          <div className="flex-1 min-w-0 pr-6">
                            <span className="font-sans text-parchment group-hover:text-gold transition-colors">
                              {guide.title}
                            </span>
                            <p className="text-smoke text-sm mt-1 line-clamp-1">{guide.summary}</p>
                          </div>
                          <span className="font-mono text-xs text-smoke shrink-0 mt-1">
                            {guide.author.name}
                          </span>
                        </Link>
                      ))}
                      {pending.map(({ guide }) => (
                        <div
                          key={guide.id}
                          className="flex items-center justify-between py-4 opacity-40"
                        >
                          <span className="text-sm text-smoke">{guide.title}</span>
                          <span className="font-mono text-xs text-smoke">
                            {guide.status.replace(/_/g, " ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
