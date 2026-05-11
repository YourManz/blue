import { db } from "@/lib/db";
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; hierarchyId?: string }>;
}) {
  const { q, hierarchyId } = await searchParams;

  const guides = q
    ? await db.guide.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { summary: { contains: q, mode: "insensitive" } },
            { bodySnapshot: { contains: q, mode: "insensitive" } },
          ],
          ...(hierarchyId ? { hierarchyLinks: { some: { hierarchyId } } } : {}),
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
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Search guides</h1>

      <form method="GET" action="/search" className="mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search for anything…"
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </div>
      </form>

      {q && (
        <p className="text-sm text-gray-500 mb-4">
          {guides.length === 0
            ? `No results for "${q}"`
            : `${guides.length} result${guides.length !== 1 ? "s" : ""} for "${q}"`}
        </p>
      )}

      <div className="space-y-3">
        {guides.map((g) => {
          const primary = g.hierarchyLinks[0];
          return (
            <Link
              key={g.id}
              href={`/guides/${g.slug}`}
              className="block bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              {primary && (
                <div className="text-xs text-blue-600 mb-1">
                  {primary.hierarchy.name} · Level {primary.level.levelNumber}
                </div>
              )}
              <h2 className="font-semibold text-gray-900 group-hover:text-blue-700 mb-1">{g.title}</h2>
              <p className="text-sm text-gray-500">{g.summary}</p>
              <p className="text-xs text-gray-400 mt-2">by {g.author.name}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
