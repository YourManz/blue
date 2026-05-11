"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Panel = {
  id: string;
  status: string;
  panelSize: number;
  deadlineAt: string;
  verdict: string | null;
  guide: { slug: string; title: string; summary: string };
  guideVersion: { versionNumber: number; body: string; materialsNeeded: string | null };
  members: Array<{ userId: string; user: { name: string }; vote: { decision: string; justification: string } | null }>;
  votes: Array<{ voter: { name: string }; decision: string; justification: string; votedAt: string }>;
};

export default function PanelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<"APPROVE" | "REJECT" | "">("");
  const [justification, setJustification] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch(`/api/verification/panels/${id}`)
      .then((r) => r.json())
      .then(setPanel)
      .catch(() => setError("Failed to load panel"))
      .finally(() => setLoading(false));
  }, [id]);

  async function submitVote(e: React.FormEvent) {
    e.preventDefault();
    if (!decision) return;
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/verification/panels/${id}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, justification }),
    });
    setSubmitting(false);
    if (res.ok) {
      setSuccess(`Vote cast: ${decision}`);
      setTimeout(() => router.push("/verification"), 1500);
    } else {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Failed to submit vote");
    }
  }

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-10 text-gray-400">Loading…</div>;
  if (!panel) return <div className="max-w-4xl mx-auto px-4 py-10 text-red-600">{error || "Panel not found"}</div>;

  const deadline = new Date(panel.deadlineAt);
  const hoursLeft = Math.max(0, Math.round((deadline.getTime() - Date.now()) / 3600000));
  const approveCount = panel.votes.filter((v) => v.decision === "APPROVE").length;
  const rejectCount = panel.votes.filter((v) => v.decision === "REJECT").length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Link href="/verification" className="text-sm text-blue-600 hover:underline">← Verification dashboard</Link>

      <div className="mt-4 mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{panel.guide.title}</h1>
          <p className="text-gray-500 text-sm mt-1">{panel.guide.summary}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span>Version {panel.guideVersion.versionNumber}</span>
            <span>Panel size: {panel.panelSize}</span>
            <span className={hoursLeft < 24 ? "text-red-600 font-medium" : ""}>{hoursLeft}h remaining</span>
          </div>
        </div>
        <div className="shrink-0 flex gap-3 text-sm">
          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">✓ {approveCount}</span>
          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full font-medium">✗ {rejectCount}</span>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Guide content */}
        <div className="flex-1 min-w-0">
          {panel.guideVersion.materialsNeeded && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-amber-800 text-sm mb-1">Materials needed</h3>
              <p className="text-sm text-amber-700 whitespace-pre-line">{panel.guideVersion.materialsNeeded}</p>
            </div>
          )}

          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">Guide content</h2>
            <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
              {panel.guideVersion.body}
            </pre>
          </div>

          {/* Existing votes */}
          {panel.votes.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold mb-3 text-gray-800">Votes so far</h2>
              <div className="space-y-3">
                {panel.votes.map((v, i) => (
                  <div key={i} className={`border rounded-xl p-4 ${v.decision === "APPROVE" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`font-medium text-sm ${v.decision === "APPROVE" ? "text-green-700" : "text-red-700"}`}>
                        {v.decision} — {v.voter.name}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{v.justification}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Vote form */}
        <aside className="w-72 shrink-0">
          <div className="bg-white border border-gray-200 rounded-xl p-5 sticky top-4">
            <h2 className="font-semibold text-gray-900 mb-4">Cast your vote</h2>

            {success ? (
              <p className="text-green-600 font-medium text-sm">{success}</p>
            ) : (
              <form onSubmit={submitVote} className="space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision("APPROVE")}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      decision === "APPROVE"
                        ? "bg-green-600 text-white border-green-600"
                        : "border-gray-300 text-gray-600 hover:border-green-400 hover:text-green-600"
                    }`}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision("REJECT")}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      decision === "REJECT"
                        ? "bg-red-600 text-white border-red-600"
                        : "border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600"
                    }`}
                  >
                    Reject
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Justification <span className="text-gray-400 font-normal">(min 50 chars)</span>
                  </label>
                  <textarea
                    value={justification}
                    onChange={(e) => setJustification(e.target.value)}
                    rows={6}
                    required
                    minLength={50}
                    placeholder="Explain your vote clearly. What is strong or weak about this guide? What should the author improve?"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">{justification.length}/50 chars minimum</p>
                </div>

                {error && <p className="text-sm text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={!decision || justification.length < 50 || submitting}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {submitting ? "Submitting…" : "Submit vote"}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
