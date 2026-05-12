"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

export default function NewBlockPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [body, setBody] = useState("Write the default (universal) variant here.\n\nThis content shows when no specific context matches.");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleTitleChange(val: string) {
    setTitle(val);
    setSlug(
      val.toLowerCase().trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 100)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, slug, body }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Failed to create block");
      return;
    }
    const { block } = await res.json();
    router.push(`/blocks/${block.slug}`);
  }

  const inputCls = "w-full bg-surface border border-wire text-parchment px-4 py-3 text-sm font-mono focus:outline-none focus:border-gold transition-colors placeholder:text-smoke";

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">New block</p>
      <h1 className="font-serif text-4xl text-parchment mb-8">Create atomic block</h1>

      <div className="bg-gold-dim border-l-2 border-gold px-5 py-3 mb-8 text-sm text-parchment">
        You are creating the <strong>universal default</strong> variant. After creating, add
        context-specific variants (e.g. for ESP32-S3) from the block detail page.
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block font-mono text-xs text-smoke uppercase tracking-widest mb-2">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            required
            minLength={3}
            placeholder="Configure GPIO pins"
            className={inputCls}
          />
        </div>

        <div>
          <label className="block font-mono text-xs text-smoke uppercase tracking-widest mb-2">
            Slug <span className="text-smoke opacity-60 normal-case">(used in guides as <code className="text-gold">{"![[slug]]"}</code>)</span>
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
            pattern="[a-z0-9-]+"
            className={inputCls}
          />
        </div>

        <div>
          <label className="block font-mono text-xs text-smoke uppercase tracking-widest mb-2">
            Default content (Markdown)
          </label>
          <div data-color-mode="dark">
            <MDEditor value={body} onChange={(v) => setBody(v ?? "")} height={320} />
          </div>
        </div>

        {error && <p className="font-mono text-xs text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="font-mono text-xs bg-gold text-ink px-6 py-3 uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          {loading ? "Creating…" : "Create block"}
        </button>
      </form>
    </div>
  );
}
