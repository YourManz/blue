import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

const statusColors: Record<string, string> = {
  OPEN: "bg-yellow-100 text-yellow-700",
  UNDER_REVIEW: "bg-blue-100 text-blue-700",
  RESOLVED: "bg-green-100 text-green-700",
  DISMISSED: "bg-gray-100 text-gray-500",
};

export default async function DisputesPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const isAuditorOrAdmin = ["AUDITOR", "ADMIN"].includes(session.user.role);
  const disputes = await db.dispute.findMany({
    where: isAuditorOrAdmin ? undefined : { openerId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      opener: { select: { name: true } },
      guide: { select: { title: true, slug: true } },
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disputes</h1>
          <p className="text-gray-500 text-sm mt-1">
            {isAuditorOrAdmin ? "All disputes" : "Your disputes"}
          </p>
        </div>
        <Link
          href="/disputes/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          Open dispute
        </Link>
      </div>

      {disputes.length === 0 ? (
        <p className="text-gray-400 text-sm">No disputes.</p>
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <Link
              key={d.id}
              href={`/disputes/${d.id}`}
              className="flex items-start justify-between bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              <div className="flex-1 min-w-0">
                <div className="text-xs text-gray-400 mb-1">{d.type.replace(/_/g, " ")}</div>
                <p className="font-medium text-gray-900 group-hover:text-blue-700 line-clamp-1">{d.description}</p>
                {d.guide && (
                  <p className="text-xs text-gray-400 mt-1">Re: {d.guide.title}</p>
                )}
                <p className="text-xs text-gray-400 mt-0.5">
                  by {d.opener.name} · {new Date(d.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className={`shrink-0 ml-4 text-xs px-2 py-1 rounded-full font-medium ${statusColors[d.status] ?? ""}`}>
                {d.status.replace(/_/g, " ")}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
