import { db } from "@/lib/db";
import Link from "next/link";

export default async function SubjectsPage() {
  const subjects = await db.subject.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { hierarchies: true } } },
  });

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-8 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">
            Knowledge domains
          </p>
          <h1 className="font-serif text-4xl text-parchment">Subjects</h1>
        </div>
        <span className="font-mono text-xs text-smoke">{subjects.length} total</span>
      </div>

      {subjects.length === 0 ? (
        <p className="text-smoke font-mono text-sm">No subjects yet.</p>
      ) : (
        <div className="divide-y divide-wire">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/subjects/${s.slug}`}
              className="flex items-center justify-between py-5 group"
            >
              <div>
                <h2 className="font-sans font-medium text-parchment group-hover:text-gold transition-colors">
                  {s.name}
                </h2>
                {s.description && (
                  <p className="text-smoke text-sm mt-1">{s.description}</p>
                )}
              </div>
              <div className="flex items-center gap-6 shrink-0 ml-8">
                <span className="font-mono text-xs text-smoke">
                  {s._count.hierarchies} {s._count.hierarchies === 1 ? "hierarchy" : "hierarchies"}
                </span>
                <span className="text-smoke group-hover:text-gold transition-colors text-sm">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
