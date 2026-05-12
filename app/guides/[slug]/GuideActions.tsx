"use client";

import Link from "next/link";
import { useState } from "react";

interface Props {
  guideId: string;
  guideSlug: string;
  status: string;
  isAuthorOrAdmin: boolean;
  isSignedIn: boolean;
}

export default function GuideActions({ guideId, guideSlug, status, isAuthorOrAdmin, isSignedIn }: Props) {
  const [voting, setVoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  async function vote(value: 1 | -1) {
    setVoting(true);
    setMsg("");
    const res = await fetch(`/api/guides/${guideId}/ratings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    setVoting(false);
    setMsg(res.ok ? (value === 1 ? "Upvoted" : "Downvoted") : "Failed");
  }

  async function submitForReview() {
    setSubmitting(true);
    setMsg("");
    const res = await fetch(`/api/guides/${guideId}/submit`, { method: "POST" });
    setSubmitting(false);
    if (res.ok) {
      setMsg("Submitted for review");
      window.location.reload();
    } else {
      const data = await res.json();
      setMsg(data.error ?? "Submission failed");
    }
  }

  const btnBase = "font-mono text-xs uppercase tracking-widest px-4 py-2 transition-colors";

  return (
    <div className="flex items-center gap-4 flex-wrap">
      {isAuthorOrAdmin && (
        <Link href={`/guides/${guideSlug}/edit`} className={`${btnBase} border border-wire text-smoke hover:border-parchment hover:text-parchment`}>
          Edit
        </Link>
      )}
      {isAuthorOrAdmin && ["DRAFT", "NEEDS_REVISION"].includes(status) && (
        <button
          onClick={submitForReview}
          disabled={submitting}
          className={`${btnBase} bg-gold text-ink hover:opacity-90 disabled:opacity-40`}
        >
          {submitting ? "Submitting…" : "Submit for review"}
        </button>
      )}
      {isSignedIn && status === "PUBLISHED" && (
        <div className="flex items-center gap-2 ml-auto">
          <button onClick={() => vote(1)} disabled={voting}
            className={`${btnBase} border border-wire text-smoke hover:border-parchment hover:text-parchment disabled:opacity-40`}>
            ↑
          </button>
          <button onClick={() => vote(-1)} disabled={voting}
            className={`${btnBase} border border-wire text-smoke hover:border-parchment hover:text-parchment disabled:opacity-40`}>
            ↓
          </button>
        </div>
      )}
      {msg && <span className="font-mono text-xs text-smoke">{msg}</span>}
    </div>
  );
}
