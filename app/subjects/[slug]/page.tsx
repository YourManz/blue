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
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="font-mono text-xs text-smoke uppercase tracking-widest mb-8">
        <Link href="/subjects" className="hover:text-parchment transition-colors">Subjects</Link>
        <span className="mx-2">/</span>
        <span className="text-parchment">{subject.name}</span>
      </div>

      <div className="border-b border-wire pb-8 mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-4xl text-parchment mb-2">{subject.name}</h1>
          {subject.description && <p className="text-smoke">{subject.description}</p>}
        </div>
        <Link
          href={`/hierarchies/new?subjectId=${subject.id}`}
          className="font-mono text-xs bg-gold text-ink px-4 py-2.5 uppercase tracking-widest hover:opacity-90 transition-opacity shrink-0"
        >
          + New hierarchy
        </Link>
      </div>

      <div className="divide-y divide-wire border-t border-wire">
        {subject.hierarchies.length === 0 ? (
          <p className="py-8 text-smoke font-mono text-xs">No hierarchies yet.</p>
        ) : (
          subject.hierarchies.map((h) => (
            <Link
              key={h.id}
              href={`/hierarchies/${h.slug}`}
              className="flex items-center justify-between py-5 group"
            >
              <div>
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
          ))
        )}
      </div>
    </div>
  );
}
