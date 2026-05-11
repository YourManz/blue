import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function SubjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const subject = await db.subject.findUnique({
    where: { slug },
    include: {
      hierarchies: {
        orderBy: { name: "asc" },
        include: { _count: { select: { levels: true, guideLinks: true } } },
      },
    },
  });
  if (!subject) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <Link href="/subjects" className="text-sm text-blue-600 hover:underline">
          ← Subjects
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-2 mb-1">{subject.name}</h1>
        {subject.description && <p className="text-gray-500">{subject.description}</p>}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Hierarchies</h2>
        <Link
          href={`/hierarchies/new?subjectId=${subject.id}`}
          className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          + New hierarchy
        </Link>
      </div>

      {subject.hierarchies.length === 0 ? (
        <p className="text-gray-500">No hierarchies yet.</p>
      ) : (
        <div className="space-y-3">
          {subject.hierarchies.map((h) => (
            <Link
              key={h.id}
              href={`/hierarchies/${h.slug}`}
              className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-blue-700">{h.name}</h3>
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
