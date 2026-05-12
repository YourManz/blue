import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function VerificationDashboard() {
  const session = await auth();
  if (!session) redirect("/login");

  const [panels, qualifications, warnings] = await Promise.all([
    db.verificationPanel.findMany({
      where: { status: "OPEN", members: { some: { userId: session.user.id } } },
      orderBy: { deadlineAt: "asc" },
      include: {
        guide: { select: { slug: true, title: true, summary: true } },
        votes: { where: { voterId: session.user.id }, select: { decision: true } },
        _count: { select: { votes: true, members: true } },
      },
    }),
    db.verifierQualification.findMany({
      where: { userId: session.user.id, isActive: true },
      include: { subject: { select: { name: true, slug: true } } },
    }),
    db.verifierWarning.count({
      where: {
        userId: session.user.id,
        issuedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-10 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">
            Verification
          </p>
          <h1 className="font-serif text-4xl text-parchment">Review queue</h1>
        </div>
        {qualifications.length > 0 && (
          <div className="flex flex-wrap gap-2 justify-end max-w-sm">
            {qualifications.map((q) => (
              <Link
                key={q.id}
                href={`/subjects/${q.subject.slug}`}
                className="font-mono text-xs border border-wire text-smoke px-3 py-1.5 uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
              >
                {q.subject.name} · L{q.maxLevel}
              </Link>
            ))}
          </div>
        )}
      </div>

      {warnings > 0 && (
        <div className="border-l-2 border-gold bg-gold-dim px-5 py-3 mb-8 font-mono text-xs text-gold uppercase tracking-widest">
          {warnings} active warning{warnings > 1 ? "s" : ""} this month — 3 triggers revocation
        </div>
      )}

      {panels.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-mono text-xs text-smoke uppercase tracking-widest">
            No panels assigned
          </p>
          {qualifications.length === 0 && (
            <p className="text-smoke text-sm mt-3">
              <Link href="/subjects" className="text-gold hover:opacity-80">
                Earn verifier qualifications
              </Link>{" "}
              to start reviewing guides.
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4">
            {panels.length} open {panels.length === 1 ? "panel" : "panels"}
          </p>
          <div className="divide-y divide-wire border-t border-wire">
            {panels.map((p) => {
              const myVote = p.votes[0];
              const hoursLeft = Math.max(0, Math.round((p.deadlineAt.getTime() - Date.now()) / 3600000));
              const urgent = hoursLeft < 24;

              return (
                <Link
                  key={p.id}
                  href={`/verification/panels/${p.id}`}
                  className="flex items-center justify-between py-5 group"
                >
                  <div className="flex-1 min-w-0 pr-8">
                    <span className="font-sans text-parchment group-hover:text-gold transition-colors block">
                      {p.guide.title}
                    </span>
                    <p className="text-smoke text-sm mt-1 line-clamp-1">{p.guide.summary}</p>
                  </div>
                  <div className="shrink-0 flex items-center gap-6 font-mono text-xs text-smoke">
                    <span>{p._count.votes}/{p._count.members} voted</span>
                    <span className={urgent ? "text-gold" : ""}>{hoursLeft}h left</span>
                    <span className={myVote ? (myVote.decision === "APPROVE" ? "text-green-400" : "text-red-400") : "text-smoke"}>
                      {myVote ? myVote.decision : "PENDING"}
                    </span>
                    <span className="text-smoke group-hover:text-gold transition-colors">→</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
