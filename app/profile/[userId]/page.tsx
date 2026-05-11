import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, image: true, role: true, reputation: true, createdAt: true,
      verifierQualifications: {
        where: { isActive: true },
        include: { subject: { select: { name: true, slug: true } } },
      },
      guidesAuthored: {
        where: { status: "PUBLISHED" },
        select: { id: true, slug: true, title: true, summary: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      _count: { select: { guidesAuthored: true, votes: true, comments: true } },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-center gap-5 mb-10">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt={user.name ?? ""} className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-2xl font-bold">
            {(user.name ?? "?")[0].toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{user.name ?? "Anonymous"}</h1>
          <p className="text-gray-500 text-sm">
            {user.role} · joined {new Date(user.createdAt).toLocaleDateString()}
          </p>
          <div className="flex gap-4 mt-1 text-xs text-gray-400">
            <span>{user._count.guidesAuthored} guides</span>
            <span>{user._count.votes} votes cast</span>
            <span>{user._count.comments} comments</span>
          </div>
        </div>
      </div>

      {/* Verifier Badges */}
      {user.verifierQualifications.length > 0 && (
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">Verifier qualifications</h2>
          <div className="flex flex-wrap gap-2">
            {user.verifierQualifications.map((q) => (
              <Link
                key={q.id}
                href={`/subjects/${q.subject.slug}`}
                className="bg-blue-50 border border-blue-200 text-blue-700 text-sm px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors"
              >
                {q.subject.name} · up to L{q.maxLevel}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Published Guides */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Published guides</h2>
        {user.guidesAuthored.length === 0 ? (
          <p className="text-gray-400 text-sm">No published guides yet.</p>
        ) : (
          <div className="space-y-2">
            {user.guidesAuthored.map((g) => (
              <Link
                key={g.id}
                href={`/guides/${g.slug}`}
                className="block bg-white border border-gray-200 rounded-xl px-4 py-3 hover:border-blue-400 hover:shadow-sm transition-all group"
              >
                <h3 className="font-medium text-gray-900 group-hover:text-blue-700">{g.title}</h3>
                <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{g.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
