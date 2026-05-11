"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DISPUTE_TYPES = [
  { value: "CONTENT_ACCURACY", label: "Content accuracy" },
  { value: "HIERARCHY_PLACEMENT", label: "Hierarchy placement" },
  { value: "VERIFIER_MISCONDUCT", label: "Verifier misconduct" },
  { value: "VOTE_MANIPULATION", label: "Vote manipulation" },
  { value: "DUPLICATE_GUIDE", label: "Duplicate guide" },
];

export default function NewDisputePage() {
  const router = useRouter();
  const [type, setType] = useState("");
  const [guideId, setGuideId] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        description,
        evidence: evidence || undefined,
        guideId: guideId || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Failed to open dispute");
      return;
    }
    const d = await res.json();
    router.push(`/disputes/${d.id}`);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Open a dispute</h1>
      <p className="text-sm text-gray-500 mb-6">
        You may have at most 2 open disputes at a time, with a 7-day cooldown between new disputes.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Dispute type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select…</option>
            {DISPUTE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Guide ID <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={guideId}
            onChange={(e) => setGuideId(e.target.value)}
            placeholder="cuid…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            minLength={20}
            rows={4}
            placeholder="Describe the issue clearly…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Evidence <span className="text-gray-400 font-normal">(optional — Markdown)</span>
          </label>
          <textarea
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            rows={3}
            placeholder="Links, quotes, screenshots descriptions…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Submitting…" : "Open dispute"}
        </button>
      </form>
    </div>
  );
}
