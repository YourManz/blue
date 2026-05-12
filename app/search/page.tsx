import { db } from "@/lib/db";
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const guides = q
    ? await db.guide.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { summary: { contains: q, mode: "insensitive" } },
            { bodySnapshot: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 30,
        include: {
          author: { select: { name: true } },
          hierarchyLinks: {
            where: { isPrimary: true },
            include: {
              hierarchy: { select: { name: true, slug: true } },
              level: { select: { levelNumber: true } },
            },
          },
        },
        orderBy: { viewCount: "desc" },
      })
    : [];

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-8">
        <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">Search</p>
        <form method="GET" action="/search">
          <div className="flex gap-0">
            <input
              type="text"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search guides…"
              autoFocus
              className="flex-1 bg-surface border border-wire border-r-0 text-parchment px-5 py-3 text-sm font-mono focus:outline-none focus:border-gold transition-colors placeholder:text-smoke"
            />
            <button
              type="submit"
              className="font-mono text-xs bg-gold text-ink px-6 uppercase tracking-widest hover:opacity-90 transition-opacity shrink-0"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {q && (
        <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-6">
          {guides.length === 0 ? `No results for "${q}"` : `${guides.length} result${guides.length !== 1 ? "s" : ""} — ${q}`}
        </p>
      )}

      <div className="divide-y divide-wire border-t border-wire">
        {guides.map((g) => {
          const primary = g.hierarchyLinks[0];
          return (
            <Link key={g.id} href={`/guides/${g.slug}`} className="flex items-start justify-between py-5 group">
              <div className="flex-1 min-w-0 pr-8">
                {primary && (
                  <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-1">
                    {primary.hierarchy.name} · Level {primary.level.levelNumber}
                  </p>
                )}
                <span className="font-sans text-parchment group-hover:text-gold transition-colors">
                  {g.title}
                </span>
                <p className="text-smoke text-sm mt-1 line-clamp-1">{g.summary}</p>
              </div>
              <span className="font-mono text-xs text-smoke shrink-0 mt-1">{g.author.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
