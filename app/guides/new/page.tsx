"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

type Hierarchy = { id: string; name: string; slug: string; subject: { name: string } };
type Level = { id: string; levelNumber: number; name: string | null };

export default function NewGuidePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hierarchies, setHierarchies] = useState<Hierarchy[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [hierarchyId, setHierarchyId] = useState(searchParams.get("hierarchyId") ?? "");
  const [levelId, setLevelId] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("# Guide title\n\n");
  const [materialsNeeded, setMaterialsNeeded] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/hierarchies").then((r) => r.json()).then(setHierarchies);
  }, []);

  useEffect(() => {
    if (!hierarchyId) { setLevels([]); setLevelId(""); return; }
    fetch(`/api/hierarchies?id=${hierarchyId}`)
      .then(() => {
        // Fetch levels from the hierarchy detail
        const h = hierarchies.find((x) => x.id === hierarchyId);
        if (!h) return;
        // We need to fetch levels — use a simple db route or embed in the hierarchies list
        // For now we get them from the hierarchy page data via a separate fetch
        fetch(`/api/hierarchies/${hierarchyId}/levels-list`)
          .then((r) => r.ok ? r.json() : [])
          .then(setLevels)
          .catch(() => setLevels([]));
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hierarchyId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/guides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, summary, body, materialsNeeded: materialsNeeded || undefined, hierarchyId, levelId }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Failed to create guide");
      return;
    }
    const g = await res.json();
    router.push(`/guides/${g.slug}`);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create guide</h1>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hierarchy</label>
            <select
              value={hierarchyId}
              onChange={(e) => setHierarchyId(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select…</option>
              {hierarchies.map((h) => (
                <option key={h.id} value={h.id}>{h.subject.name} → {h.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
            <select
              value={levelId}
              onChange={(e) => setLevelId(e.target.value)}
              required
              disabled={levels.length === 0}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="">Select…</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  Level {l.levelNumber}{l.name ? ` — ${l.name}` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={5}
            placeholder="How to build a transistor"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Summary <span className="text-gray-400 font-normal">(1-2 sentences)</span>
          </label>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            required
            minLength={10}
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Content (Markdown)</label>
          <div data-color-mode="light">
            <MDEditor value={body} onChange={(v) => setBody(v ?? "")} height={400} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Materials needed <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={materialsNeeded}
            onChange={(e) => setMaterialsNeeded(e.target.value)}
            rows={2}
            placeholder="List tools, materials, software, etc."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Saving…" : "Save draft"}
          </button>
        </div>
      </form>
    </div>
  );
}
