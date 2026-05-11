import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import GuideActions from "./GuideActions";

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  await db.guide.update({ where: { slug }, data: { viewCount: { increment: 1 } } }).catch(() => {});

  const guide = await db.guide.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true, id: true } },
      currentVersion: true,
      hierarchyLinks: {
        include: {
          hierarchy: { select: { name: true, slug: true, subject: { select: { name: true, slug: true } } } },
          level: { select: { levelNumber: true, name: true } },
        },
      },
      prerequisites: {
        include: {
          prerequisite: { select: { id: true, slug: true, title: true, summary: true } },
        },
      },
      methods: {
        where: { status: "PUBLISHED" },
        include: { currentVersion: { select: { title: true, summary: true, body: true } } },
        orderBy: { order: "asc" },
      },
      _count: { select: { versions: true, comments: true, ratings: true } },
    },
  });
  if (!guide) notFound();

  const isAuthorOrAdmin = session && (session.user.id === guide.authorId || session.user.role === "ADMIN");
  const primaryLink = guide.hierarchyLinks.find((l) => l.isPrimary) ?? guide.hierarchyLinks[0];

  const statusColors: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-600",
    PENDING_REVIEW: "bg-yellow-100 text-yellow-700",
    UNDER_REVIEW: "bg-blue-100 text-blue-700",
    PUBLISHED: "bg-green-100 text-green-700",
    NEEDS_REVISION: "bg-red-100 text-red-700",
    ARCHIVED: "bg-gray-100 text-gray-500",
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      {primaryLink && (
        <div className="text-sm text-gray-500 mb-4 flex gap-1 items-center flex-wrap">
          <Link href="/subjects" className="text-blue-600 hover:underline">Subjects</Link>
          <span>/</span>
          <Link href={`/subjects/${primaryLink.hierarchy.subject.slug}`} className="text-blue-600 hover:underline">
            {primaryLink.hierarchy.subject.name}
          </Link>
          <span>/</span>
          <Link href={`/hierarchies/${primaryLink.hierarchy.slug}`} className="text-blue-600 hover:underline">
            {primaryLink.hierarchy.name}
          </Link>
          <span>/</span>
          <span className="text-gray-700">Level {primaryLink.level.levelNumber}</span>
        </div>
      )}

      <div className="flex gap-8">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start gap-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-900 flex-1">{guide.title}</h1>
            <span className={`text-xs px-2 py-1 rounded-full font-medium shrink-0 ${statusColors[guide.status]}`}>
              {guide.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-gray-600 text-lg mb-4">{guide.summary}</p>
          <div className="flex items-center gap-4 text-xs text-gray-400 mb-6">
            <span>by {guide.author.name}</span>
            <span>{guide._count.versions} versions</span>
            <span>{guide.viewCount} views</span>
            <Link href={`/guides/${slug}/history`} className="text-blue-600 hover:underline">history</Link>
            <Link href={`/guides/${slug}/discuss`} className="text-blue-600 hover:underline">
              {guide._count.comments} comments
            </Link>
          </div>

          {/* Actions bar */}
          {(isAuthorOrAdmin || session) && (
            <GuideActions
              guideId={guide.id}
              guideSlug={slug}
              status={guide.status}
              isAuthorOrAdmin={!!isAuthorOrAdmin}
              isSignedIn={!!session}
            />
          )}

          {/* Materials needed */}
          {guide.currentVersion?.materialsNeeded && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-amber-800 mb-2 text-sm">Materials needed</h3>
              <p className="text-sm text-amber-700 whitespace-pre-line">{guide.currentVersion.materialsNeeded}</p>
            </div>
          )}

          {/* Body */}
          <div className="prose prose-gray max-w-none">
            {guide.currentVersion?.body ? (
              <MarkdownRenderer content={guide.currentVersion.body} />
            ) : (
              <p className="text-gray-400 italic">No content yet.</p>
            )}
          </div>

          {/* Methods */}
          {guide.methods.length > 0 && (
            <section className="mt-10 border-t border-gray-200 pt-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Methods ({guide.methods.length})
              </h2>
              <div className="space-y-4">
                {guide.methods.map((m) => (
                  <div key={m.id} className="bg-gray-50 border border-gray-200 rounded-xl p-5">
                    <h3 className="font-semibold text-gray-900 mb-2">{m.currentVersion?.title ?? m.title}</h3>
                    <p className="text-sm text-gray-600">{m.currentVersion?.summary ?? m.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="w-64 shrink-0">
          {/* Prerequisites */}
          {guide.prerequisites.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Prerequisites</h3>
              <ul className="space-y-2">
                {guide.prerequisites.map(({ prerequisite }) => (
                  <li key={prerequisite.id}>
                    <Link
                      href={`/guides/${prerequisite.slug}`}
                      className="text-sm text-blue-600 hover:underline block"
                    >
                      {prerequisite.title}
                    </Link>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{prerequisite.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Also appears in */}
          {guide.hierarchyLinks.length > 1 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Also in</h3>
              <ul className="space-y-2">
                {guide.hierarchyLinks
                  .filter((l) => !l.isPrimary)
                  .map((l) => (
                    <li key={l.id}>
                      <Link href={`/hierarchies/${l.hierarchy.slug}`} className="text-sm text-blue-600 hover:underline">
                        {l.hierarchy.name}
                      </Link>
                      <span className="text-xs text-gray-400 ml-1">L{l.level.levelNumber}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        if (line.startsWith("# ")) return <h1 key={i} className="text-2xl font-bold mt-6 mb-3">{line.slice(2)}</h1>;
        if (line.startsWith("## ")) return <h2 key={i} className="text-xl font-bold mt-5 mb-2">{line.slice(3)}</h2>;
        if (line.startsWith("### ")) return <h3 key={i} className="text-lg font-semibold mt-4 mb-2">{line.slice(4)}</h3>;
        if (line.startsWith("- ")) return <li key={i} className="list-disc ml-4 text-gray-700">{line.slice(2)}</li>;
        if (line === "") return <div key={i} className="h-2" />;
        return <p key={i} className="text-gray-700 leading-relaxed">{line}</p>;
      })}
    </div>
  );
}
