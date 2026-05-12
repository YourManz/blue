"use client";

import { useState } from "react";

interface Props {
  blockId: string;
  variantId: string;
  voteCount: number;
}

export default function BlockVariantVoteButton({ blockId, variantId, voteCount: initial }: Props) {
  const [count, setCount] = useState(initial);
  const [voted, setVoted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    const res = await fetch(`/api/blocks/${blockId}/variants/${variantId}/vote`, { method: "POST" });
    setLoading(false);
    if (res.ok) {
      const data = await res.json();
      setCount(data.voteCount);
      setVoted(data.voted);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`font-mono text-xs px-3 py-1 border transition-colors disabled:opacity-40 ${
        voted ? "border-gold text-gold" : "border-wire text-smoke hover:border-gold hover:text-gold"
      }`}
    >
      ↑ {count}
    </button>
  );
}
