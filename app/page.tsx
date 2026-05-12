import Link from "next/link";
import { db } from "@/lib/db";

export default async function Home() {
  const [subjectCount, guideCount, hierarchyCount] = await Promise.all([
    db.subject.count(),
    db.guide.count({ where: { status: "PUBLISHED" } }),
    db.hierarchy.count(),
  ]);

  const principles = [
    {
      n: "I",
      title: "Hierarchical knowledge",
      desc: "Every guide occupies a precise level in a subject hierarchy. Level 1 teaches fundamentals; higher levels build on them. Prerequisites are enforced — there are no shortcuts.",
    },
    {
      n: "II",
      title: "Jury verification",
      desc: "Each submission is reviewed by a randomly selected panel of qualified verifiers — domain experts who earned their status by examination, not appointment.",
    },
    {
      n: "III",
      title: "Radically open",
      desc: "Anyone can read, for free, forever. Earn verifier status by passing subject tests. Contribute guides, challenge disputes, improve the record.",
    },
  ];

  return (
    <>
      {/* Hero */}
      <section className="border-b border-wire">
        <div className="max-w-6xl mx-auto px-6 py-20 flex items-end gap-16">
          <div className="flex-1">
            <p className="font-mono text-gold text-xs tracking-[0.2em] uppercase mb-8">
              Broad Learning Universal Education
            </p>
            <h1 className="font-serif text-6xl text-parchment leading-[1.05]">
              Every skill.<br />Every level.<br />Free, forever.
            </h1>
            <div className="flex gap-4 mt-10">
              <Link
                href="/subjects"
                className="font-mono text-xs bg-gold text-ink px-5 py-3 uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                Browse subjects
              </Link>
              <Link
                href="/register"
                className="font-mono text-xs border border-wire text-smoke px-5 py-3 uppercase tracking-widest hover:border-smoke hover:text-parchment transition-colors"
              >
                Start contributing
              </Link>
            </div>
          </div>

          <div className="w-56 shrink-0 border-l border-wire pl-10 space-y-8 pb-1">
            {[
              { value: subjectCount, label: "Subjects" },
              { value: hierarchyCount, label: "Hierarchies" },
              { value: guideCount, label: "Published guides" },
            ].map((s) => (
              <div key={s.label}>
                <div className="font-serif text-5xl text-gold leading-none">{s.value}</div>
                <div className="font-mono text-xs text-smoke uppercase tracking-[0.15em] mt-2">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-10">
          How it works
        </p>
        <div className="grid grid-cols-3 gap-0 divide-x divide-wire">
          {principles.map((p) => (
            <div key={p.n} className="px-8 first:pl-0 last:pr-0">
              <span className="font-serif text-3xl text-gold">{p.n}</span>
              <h3 className="font-sans font-medium text-parchment mt-4 mb-3">{p.title}</h3>
              <p className="text-smoke text-sm leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
