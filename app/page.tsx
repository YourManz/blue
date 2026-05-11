import Link from "next/link";
import { db } from "@/lib/db";

export default async function Home() {
  const [subjectCount, guideCount, hierarchyCount] = await Promise.all([
    db.subject.count(),
    db.guide.count({ where: { status: "PUBLISHED" } }),
    db.hierarchy.count(),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-gray-900 mb-4 tracking-tight">
          Learn how to do anything.
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
          BLUE is a free, open platform where anyone can contribute exhaustive, hierarchical
          how-to guides — from soldering a transistor to building a car engine.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/subjects"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Browse subjects
          </Link>
          <Link
            href="/register"
            className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors"
          >
            Start contributing
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-6 mb-16">
        {[
          { label: "Subjects", value: subjectCount },
          { label: "Hierarchies", value: hierarchyCount },
          { label: "Published guides", value: guideCount },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-6 text-center">
            <div className="text-4xl font-bold text-blue-600 mb-1">{s.value}</div>
            <div className="text-gray-500 text-sm">{s.label}</div>
          </div>
        ))}
      </div>

      {/* How it works */}
      <div className="bg-white border border-gray-200 rounded-xl p-8">
        <h2 className="text-2xl font-bold mb-6 text-gray-900">How it works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: "1",
              title: "Hierarchical knowledge",
              desc: "Every guide lives at a specific level in a subject hierarchy. Level 1 teaches fundamentals; higher levels build on them. You can never skip a prerequisite.",
            },
            {
              step: "2",
              title: "Community verification",
              desc: "Submitted guides are reviewed by a randomly selected jury of qualified verifiers — experts in that subject and level — before publication.",
            },
            {
              step: "3",
              title: "Open to all",
              desc: "Anyone can read for free. Earn verifier status by passing subject tests. Contribute guides, methods, and improvements.",
            },
          ].map((item) => (
            <div key={item.step} className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center flex-shrink-0 text-sm">
                {item.step}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
