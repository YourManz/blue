"use client";

import { useState } from "react";

type ContextValue = { id: string; slug: string; label: string };
type ContextKey = { id: string; slug: string; label: string; description: string | null; values: ContextValue[] };

export default function ContextKeyManager({ initialKeys }: { initialKeys: ContextKey[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [newKey, setNewKey] = useState({ slug: "", label: "" });
  const [newValues, setNewValues] = useState<Record<string, { slug: string; label: string }>>({});
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    setLoading("key");
    setError("");
    const res = await fetch("/api/context-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newKey),
    });
    setLoading("");
    if (!res.ok) { const d = await res.json(); setError(d.error ?? "Failed"); return; }
    const key = await res.json();
    setKeys((prev) => [...prev, { ...key, values: [] }]);
    setNewKey({ slug: "", label: "" });
  }

  async function addValue(keyId: string, e: React.FormEvent) {
    e.preventDefault();
    const val = newValues[keyId];
    if (!val?.slug || !val?.label) return;
    setLoading(keyId);
    setError("");
    const res = await fetch(`/api/context-keys/${keyId}/values`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(val),
    });
    setLoading("");
    if (!res.ok) { const d = await res.json(); setError(d.error ?? "Failed"); return; }
    const created = await res.json();
    setKeys((prev) => prev.map((k) => k.id === keyId ? { ...k, values: [...k.values, created] } : k));
    setNewValues((prev) => ({ ...prev, [keyId]: { slug: "", label: "" } }));
  }

  const inputCls = "bg-surface border border-wire text-parchment px-3 py-2 text-xs font-mono focus:outline-none focus:border-gold transition-colors placeholder:text-smoke";

  return (
    <div className="space-y-10">
      {/* Create new key */}
      <form onSubmit={createKey} className="border border-wire p-5">
        <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-4">Add context key</p>
        <div className="flex gap-3">
          <input
            placeholder="slug (e.g. microcontroller)"
            value={newKey.slug}
            onChange={(e) => setNewKey((p) => ({ ...p, slug: e.target.value }))}
            required pattern="[a-z0-9-]+"
            className={`${inputCls} flex-1`}
          />
          <input
            placeholder="Label (e.g. Microcontroller)"
            value={newKey.label}
            onChange={(e) => setNewKey((p) => ({ ...p, label: e.target.value }))}
            required
            className={`${inputCls} flex-1`}
          />
          <button
            type="submit"
            disabled={loading === "key"}
            className="font-mono text-xs bg-gold text-ink px-4 py-2 uppercase tracking-widest hover:opacity-90 disabled:opacity-40"
          >
            {loading === "key" ? "Adding…" : "Add key"}
          </button>
        </div>
        {error && <p className="font-mono text-xs text-red-400 mt-2">{error}</p>}
      </form>

      {/* Existing keys */}
      {keys.map((key) => (
        <div key={key.id} className="border border-wire">
          <div className="flex items-center justify-between px-5 py-3 border-b border-wire bg-surface">
            <div>
              <span className="font-mono text-xs text-gold uppercase tracking-widest">{key.slug}</span>
              <span className="font-sans text-parchment ml-3">{key.label}</span>
            </div>
            <span className="font-mono text-xs text-smoke">{key.values.length} values</span>
          </div>

          {/* Values list */}
          <div className="divide-y divide-wire">
            {key.values.map((v) => (
              <div key={v.id} className="flex items-center gap-4 px-5 py-2.5">
                <code className="font-mono text-xs text-smoke w-32">{v.slug}</code>
                <span className="text-sm text-parchment">{v.label}</span>
              </div>
            ))}
          </div>

          {/* Add value */}
          <form onSubmit={(e) => addValue(key.id, e)} className="flex gap-3 p-4 border-t border-wire">
            <input
              placeholder="value-slug"
              value={newValues[key.id]?.slug ?? ""}
              onChange={(e) => setNewValues((p) => ({ ...p, [key.id]: { ...p[key.id], slug: e.target.value } }))}
              required pattern="[a-z0-9-]+"
              className={`${inputCls} w-36`}
            />
            <input
              placeholder="Label"
              value={newValues[key.id]?.label ?? ""}
              onChange={(e) => setNewValues((p) => ({ ...p, [key.id]: { ...p[key.id], label: e.target.value } }))}
              required
              className={`${inputCls} flex-1`}
            />
            <button
              type="submit"
              disabled={loading === key.id}
              className="font-mono text-xs border border-wire text-smoke px-3 py-2 uppercase tracking-widest hover:border-gold hover:text-gold transition-colors disabled:opacity-40"
            >
              {loading === key.id ? "…" : "+ Value"}
            </button>
          </form>
        </div>
      ))}

      {keys.length === 0 && (
        <p className="text-smoke font-mono text-sm">No context keys yet. Create the first one above.</p>
      )}
    </div>
  );
}
