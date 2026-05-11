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
    setMsg(res.ok ? (value === 1 ? "Upvoted!" : "Downvoted.") : "Failed to vote.");
  }

  async function submitForReview() {
    setSubmitting(true);
    setMsg("");
    const res = await fetch(`/api/guides/${guideId}/submit`, { method: "POST" });
    setSubmitting(false);
    if (res.ok) {
      setMsg("Submitted for review!");
      window.location.reload();
    } else {
      const data = await res.json();
      setMsg(data.error ?? "Submission failed.");
    }
  }

  return (
    <div className="flex items-center gap-3 mb-6 flex-wrap">
      {isAuthorOrAdmin && (
        <Link
          href={`/guides/${guideSlug}/edit`}
          className="text-sm border border-gray-300 px-3 py-1.5 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Edit
        </Link>
      )}
      {isAuthorOrAdmin && ["DRAFT", "NEEDS_REVISION"].includes(status) && (
        <button
          onClick={submitForReview}
          disabled={submitting}
          className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit for review"}
        </button>
      )}
      {isSignedIn && status === "PUBLISHED" && (
        <div className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => vote(1)}
            disabled={voting}
            className="text-sm border border-gray-300 px-3 py-1.5 rounded-lg text-gray-700 hover:bg-green-50 hover:border-green-400 transition-colors disabled:opacity-50"
          >
            👍
          </button>
          <button
            onClick={() => vote(-1)}
            disabled={voting}
            className="text-sm border border-gray-300 px-3 py-1.5 rounded-lg text-gray-700 hover:bg-red-50 hover:border-red-400 transition-colors disabled:opacity-50"
          >
            👎
          </button>
        </div>
      )}
      {msg && <span className="text-sm text-gray-500">{msg}</span>}
    </div>
  );
}
