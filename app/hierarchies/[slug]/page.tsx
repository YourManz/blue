import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function HierarchyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  const hierarchy = await db.hierarchy.findUnique({
    where: { slug },
    include: {
      subject: { select: { name: true, slug: true } },
      owner: { select: { name: true } },
      levels: {
        orderBy: { levelNumber: "asc" },
        include: {
          guideLinks: {
            include: {
              guide: {
                select: {
                  id: true, slug: true, title: true, summary: true, status: true,
                  author: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!hierarchy) notFound();

  const isOwnerOrAdmin =
    session && (session.user.id === hierarchy.ownerId || session.user.role === "ADMIN");

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-4 flex gap-1 items-center">
        <Link href="/subjects" className="text-blue-600 hover:underline">Subjects</Link>
        <span>/</span>
        <Link href={`/subjects/${hierarchy.subject.slug}`} className="text-blue-600 hover:underline">
          {hierarchy.subject.name}
        </Link>
        <span>/</span>
        <span className="text-gray-700">{hierarchy.name}</span>
      </div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">{hierarchy.name}</h1>
          {hierarchy.description && <p className="text-gray-500">{hierarchy.description}</p>}
          <p className="text-xs text-gray-400 mt-2">by {hierarchy.owner.name}</p>
        </div>
        <Link
          href={`/guides/new?hierarchyId=${hierarchy.id}`}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shrink-0 ml-4"
        >
          + Submit guide
        </Link>
      </div>

      {hierarchy.levels.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>No levels defined yet.</p>
          {isOwnerOrAdmin && (
            <p className="text-sm mt-2">Add levels via the API or admin panel.</p>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {hierarchy.levels.map((level) => {
            const published = level.guideLinks.filter((l) => l.guide.status === "PUBLISHED");
            const other = level.guideLinks.filter((l) => l.guide.status !== "PUBLISHED");
            return (
              <section key={level.id}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm shrink-0">
                    {level.levelNumber}
                  </span>
                  <div>
                    <h2 className="font-semibold text-gray-900">
                      {level.name ?? `Level ${level.levelNumber}`}
                    </h2>
                    {level.description && (
                      <p className="text-xs text-gray-500">{level.description}</p>
                    )}
                  </div>
                </div>

                {level.guideLinks.length === 0 ? (
                  <p className="text-sm text-gray-400 ml-11">No guides at this level yet.</p>
                ) : (
                  <div className="ml-11 space-y-2">
                    {published.map(({ guide }) => (
                      <Link
                        key={guide.id}
                        href={`/guides/${guide.slug}`}
                        className="block bg-white border border-gray-200 rounded-lg px-4 py-3 hover:border-blue-400 hover:shadow-sm transition-all group"
                      >
                        <h3 className="font-medium text-gray-900 group-hover:text-blue-700">
                          {guide.title}
                        </h3>
                        <p className="text-sm text-gray-500 mt-0.5">{guide.summary}</p>
                        <p className="text-xs text-gray-400 mt-1">by {guide.author.name}</p>
                      </Link>
                    ))}
                    {other.map(({ guide }) => (
                      <div
                        key={guide.id}
                        className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 opacity-60"
                      >
                        <span className="text-sm text-gray-600">{guide.title}</span>
                        <span className="text-xs px-2 py-0.5 bg-gray-200 rounded-full text-gray-500">
                          {guide.status.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
