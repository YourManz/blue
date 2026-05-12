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
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-8 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">
            Learning paths
          </p>
          <h1 className="font-serif text-4xl text-parchment">Hierarchies</h1>
        </div>
        <Link
          href="/hierarchies/new"
          className="font-mono text-xs bg-gold text-ink px-4 py-2.5 uppercase tracking-widest hover:opacity-90 transition-opacity"
        >
          + New
        </Link>
      </div>

      <div className="divide-y divide-wire border-t border-wire">
        {hierarchies.map((h) => (
          <Link
            key={h.id}
            href={`/hierarchies/${h.slug}`}
            className="flex items-center justify-between py-5 group"
          >
            <div>
              <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-1">
                {h.subject.name}
              </p>
              <span className="font-sans text-parchment group-hover:text-gold transition-colors">
                {h.name}
              </span>
              {h.description && (
                <p className="text-smoke text-sm mt-1">{h.description}</p>
              )}
            </div>
            <div className="font-mono text-xs text-smoke shrink-0 ml-8 flex items-center gap-6">
              <span>{h._count.levels} levels</span>
              <span>{h._count.guideLinks} guides</span>
              <span className="group-hover:text-gold transition-colors">→</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
