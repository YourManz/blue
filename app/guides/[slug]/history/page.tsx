import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function GuideHistoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await db.guide.findUnique({
    where: { slug },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { author: { select: { name: true } } },
      },
    },
  });
  if (!guide) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href={`/guides/${slug}`} className="text-sm text-blue-600 hover:underline">
          ← {guide.title}
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Version history</h1>
      </div>

      <div className="space-y-3">
        {guide.versions.map((v, i) => (
          <div
            key={v.id}
            className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-medium text-gray-700">v{v.versionNumber}</span>
                {i === 0 && (
                  <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">current</span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {v.changeNote ?? "No change note"} · by {v.author.name} · {new Date(v.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-4">
              {i < guide.versions.length - 1 && (
                <Link
                  href={`/guides/${slug}/history?diff=${guide.versions[i + 1].versionNumber}..${v.versionNumber}`}
                  className="text-xs text-blue-600 hover:underline"
                >
                  diff
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
