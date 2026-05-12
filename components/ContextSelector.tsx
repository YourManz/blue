"use client";

import { useEffect, useState } from "react";
import type { BlockVariantMap, ContextKeyDef } from "@/lib/blocks";

interface Props {
  guideSlug: string;
  contextKeys: ContextKeyDef[];
  variantMap: BlockVariantMap;
  onContextChange: (ctx: Record<string, string>) => void;
}

function loadStored(guideSlug: string, keys: ContextKeyDef[]): Record<string, string> {
  let stored: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(`blue:context:${guideSlug}`);
    if (raw) stored = JSON.parse(raw);
  } catch {}

  const ctx: Record<string, string> = {};
  for (const key of keys) {
    const storedVal = stored[key.slug];
    const valid = key.values.some((v) => v.slug === storedVal);
    ctx[key.slug] = valid
      ? storedVal
      : (key.defaultValueSlug ?? key.values[0]?.slug ?? "");
  }
  return ctx;
}

export default function ContextSelector({ guideSlug, contextKeys, onContextChange }: Props) {
  const [ctx, setCtx] = useState<Record<string, string>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const initial = loadStored(guideSlug, contextKeys);
    setCtx(initial);
    onContextChange(initial);
    setMounted(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideSlug]);

  function select(keySlug: string, valueSlug: string) {
    const next = { ...ctx, [keySlug]: valueSlug };
    setCtx(next);
    try { localStorage.setItem(`blue:context:${guideSlug}`, JSON.stringify(next)); } catch {}
    onContextChange(next);
  }

  if (!mounted || contextKeys.length === 0) return null;

  return (
    <div className="border border-wire bg-surface px-5 py-4 mb-8">
      <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-4">
        Configure guide context
      </p>
      <div className="flex flex-wrap gap-6">
        {contextKeys.map((key) => (
          <div key={key.slug}>
            <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-2">{key.label}</p>
            <div className="flex gap-2 flex-wrap">
              {key.values.map((val) => (
                <button
                  key={val.slug}
                  onClick={() => select(key.slug, val.slug)}
                  className={`font-mono text-xs px-3 py-1.5 border transition-colors ${
                    ctx[key.slug] === val.slug
                      ? "border-gold text-gold"
                      : "border-wire text-smoke hover:border-parchment hover:text-parchment"
                  }`}
                >
                  {val.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
