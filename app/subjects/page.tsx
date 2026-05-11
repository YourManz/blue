import { db } from "@/lib/db";
import Link from "next/link";

export default async function SubjectsPage() {
  const subjects = await db.subject.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { hierarchies: true } } },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Subjects</h1>
      <p className="text-gray-500 mb-8">Browse knowledge domains and the hierarchies within them.</p>

      {subjects.length === 0 ? (
        <p className="text-gray-500">No subjects yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/subjects/${s.slug}`}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-700 mb-1">
                {s.name}
              </h2>
              {s.description && (
                <p className="text-sm text-gray-500 mb-3">{s.description}</p>
              )}
              <p className="text-xs text-gray-400">
                {s._count.hierarchies} {s._count.hierarchies === 1 ? "hierarchy" : "hierarchies"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
