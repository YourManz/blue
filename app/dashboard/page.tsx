import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const [myGuides, myQualifications] = await Promise.all([
    db.guide.findMany({
      where: { authorId: session.user.id },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { id: true, slug: true, title: true, status: true, updatedAt: true },
    }),
    db.verifierQualification.findMany({
      where: { userId: session.user.id, isActive: true },
      include: { subject: { select: { name: true } } },
    }),
  ]);

  const statusColors: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-600",
    PENDING_REVIEW: "bg-yellow-100 text-yellow-700",
    UNDER_REVIEW: "bg-blue-100 text-blue-700",
    PUBLISHED: "bg-green-100 text-green-700",
    NEEDS_REVISION: "bg-red-100 text-red-700",
    ARCHIVED: "bg-gray-100 text-gray-500",
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Welcome back, {session.user.name}</p>
        </div>
        <Link
          href="/guides/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + New guide
        </Link>
      </div>

      {/* My Guides */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">My guides</h2>
        {myGuides.length === 0 ? (
          <p className="text-gray-500 text-sm">
            You haven&apos;t written any guides yet.{" "}
            <Link href="/guides/new" className="text-blue-600 hover:underline">
              Start your first one.
            </Link>
          </p>
        ) : (
          <div className="space-y-2">
            {myGuides.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3"
              >
                <div>
                  <Link
                    href={`/guides/${g.slug}`}
                    className="font-medium text-gray-900 hover:text-blue-600"
                  >
                    {g.title}
                  </Link>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Updated {new Date(g.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[g.status] ?? "bg-gray-100 text-gray-600"}`}
                >
                  {g.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Verifier Qualifications */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Verifier qualifications</h2>
        {myQualifications.length === 0 ? (
          <p className="text-gray-500 text-sm">
            You are not yet a verifier in any subject.{" "}
            <Link href="/subjects" className="text-blue-600 hover:underline">
              Browse subjects to take tests.
            </Link>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {myQualifications.map((q) => (
              <span
                key={q.id}
                className="bg-blue-50 text-blue-700 border border-blue-200 text-sm px-3 py-1 rounded-full"
              >
                {q.subject.name} — up to level {q.maxLevel}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
