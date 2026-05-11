import { db } from "@/lib/db";
import Link from "next/link";

export default async function HierarchiesPage() {
  const hierarchies = await db.hierarchy.findMany({
    orderBy: { name: "asc" },
    include: {
      subject: { select: { name: true, slug: true } },
      _count: { select: { levels: true, guideLinks: true } },
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Hierarchies</h1>
          <p className="text-gray-500">Structured learning paths from basics to advanced.</p>
        </div>
        <Link
          href="/hierarchies/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + New hierarchy
        </Link>
      </div>

      {hierarchies.length === 0 ? (
        <p className="text-gray-500">No hierarchies yet.</p>
      ) : (
        <div className="space-y-3">
          {hierarchies.map((h) => (
            <Link
              key={h.id}
              href={`/hierarchies/${h.slug}`}
              className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              <div>
                <div className="text-xs text-blue-600 mb-0.5">{h.subject.name}</div>
                <h2 className="font-semibold text-gray-900 group-hover:text-blue-700">{h.name}</h2>
                {h.description && <p className="text-sm text-gray-500 mt-0.5">{h.description}</p>}
              </div>
              <div className="text-right text-xs text-gray-400 shrink-0 ml-4">
                <div>{h._count.levels} levels</div>
                <div>{h._count.guideLinks} guides</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
