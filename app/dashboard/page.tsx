import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { STATUS_DOT } from "@/lib/status";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const [myGuides, myQualifications] = await Promise.all([
    db.guide.findMany({
      where: { authorId: session.user.id },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, slug: true, title: true, status: true, updatedAt: true },
    }),
    db.verifierQualification.findMany({
      where: { userId: session.user.id, isActive: true },
      include: { subject: { select: { name: true, slug: true } } },
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-10 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">
            {session.user.name}
          </p>
          <h1 className="font-serif text-4xl text-parchment">Dashboard</h1>
        </div>
        <Link
          href="/guides/new"
          className="font-mono text-xs bg-gold text-ink px-4 py-2.5 uppercase tracking-widest hover:opacity-90 transition-opacity"
        >
          + New guide
        </Link>
      </div>

      {/* Qualifications */}
      {myQualifications.length > 0 && (
        <div className="mb-10">
          <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4">
            Verifier qualifications
          </p>
          <div className="flex flex-wrap gap-2">
            {myQualifications.map((q) => (
              <Link
                key={q.id}
                href={`/subjects/${q.subject.slug}`}
                className="font-mono text-xs border border-wire text-smoke px-3 py-1.5 uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
              >
                {q.subject.name} · L{q.maxLevel}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Guides */}
      <div>
        <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4">
          My guides — {myGuides.length}
        </p>
        {myGuides.length === 0 ? (
          <p className="text-smoke text-sm">
            No guides yet.{" "}
            <Link href="/guides/new" className="text-gold hover:opacity-80">
              Write your first one.
            </Link>
          </p>
        ) : (
          <div className="divide-y divide-wire border-t border-wire">
            {myGuides.map((g) => (
              <Link
                key={g.id}
                href={`/guides/${g.slug}`}
                className="flex items-center justify-between py-4 group"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[g.status] ?? "bg-smoke"}`} />
                  <span className="font-sans text-parchment group-hover:text-gold transition-colors">
                    {g.title}
                  </span>
                </div>
                <div className="font-mono text-xs text-smoke flex items-center gap-6 shrink-0 ml-4">
                  <span>{g.status.replace(/_/g, " ")}</span>
                  <span>{new Date(g.updatedAt).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
