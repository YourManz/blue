import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function VerificationDashboard() {
  const session = await auth();
  if (!session) redirect("/login");

  const panels = await db.verificationPanel.findMany({
    where: {
      status: "OPEN",
      members: { some: { userId: session.user.id } },
    },
    orderBy: { deadlineAt: "asc" },
    include: {
      guide: { select: { slug: true, title: true, summary: true } },
      votes: { where: { voterId: session.user.id }, select: { decision: true } },
      _count: { select: { votes: true, members: true } },
    },
  });

  const qualifications = await db.verifierQualification.findMany({
    where: { userId: session.user.id, isActive: true },
    include: { subject: { select: { name: true, slug: true } } },
  });

  const warnings = await db.verifierWarning.count({
    where: {
      userId: session.user.id,
      issuedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification Dashboard</h1>
      <p className="text-gray-500 mb-8 text-sm">Review and vote on submitted guides in your subject areas.</p>

      {warnings > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-sm text-red-700">
          ⚠️ You have {warnings} active warning{warnings > 1 ? "s" : ""} in the last 30 days. At 3 warnings your verifier status is revoked.
        </div>
      )}

      {/* Qualifications */}
      {qualifications.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Your qualifications</h2>
          <div className="flex flex-wrap gap-2">
            {qualifications.map((q) => (
              <Link
                key={q.id}
                href={`/subjects/${q.subject.slug}`}
                className="bg-blue-50 border border-blue-200 text-blue-700 text-sm px-3 py-1 rounded-full hover:bg-blue-100 transition-colors"
              >
                {q.subject.name} — up to level {q.maxLevel}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Open panels */}
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Open panels assigned to you ({panels.length})</h2>

      {panels.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p>No panels assigned right now.</p>
          {qualifications.length === 0 && (
            <p className="text-sm mt-2">
              <Link href="/subjects" className="text-blue-600 hover:underline">
                Earn verifier qualifications
              </Link>{" "}
              to start reviewing guides.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {panels.map((p) => {
            const myVote = p.votes[0];
            const hoursLeft = Math.max(0, Math.round((p.deadlineAt.getTime() - Date.now()) / 3600000));
            const isUrgent = hoursLeft < 24;
            return (
              <Link
                key={p.id}
                href={`/verification/panels/${p.id}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-700 truncate">
                      {p.guide.title}
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{p.guide.summary}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-gray-400">
                    <div className={isUrgent ? "text-red-600 font-medium" : ""}>
                      {hoursLeft}h left
                    </div>
                    <div>{p._count.votes}/{p._count.members} voted</div>
                  </div>
                </div>
                {myVote ? (
                  <div className={`mt-3 text-xs font-medium px-2 py-1 rounded-full inline-block ${
                    myVote.decision === "APPROVE"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}>
                    You voted: {myVote.decision}
                  </div>
                ) : (
                  <div className="mt-3 text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 inline-block font-medium">
                    Awaiting your vote
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
