"use client";

import { useState } from "react";
import ContextSelector from "./ContextSelector";
import { resolveVariant } from "@/lib/blocks";
import type { BlockVariantMap, ContextKeyDef, Segment } from "@/lib/blocks";

interface Props {
  segments: Segment[];
  variantMap: BlockVariantMap;
  contextKeys: ContextKeyDef[];
  guideSlug: string;
}

export default function GuideBodyClient({ segments, variantMap, contextKeys, guideSlug }: Props) {
  const [activeContext, setActiveContext] = useState<Record<string, string>>({});

  return (
    <>
      {contextKeys.length > 0 && (
        <ContextSelector
          guideSlug={guideSlug}
          contextKeys={contextKeys}
          variantMap={variantMap}
          onContextChange={setActiveContext}
        />
      )}

      <div>
        {segments.map((seg, i) => {
          if (seg.type === "block") {
            const body = resolveVariant(seg.slug, activeContext, variantMap);
            if (!body) {
              return (
                <div key={i} className="border border-wire px-4 py-2 my-3 font-mono text-xs text-smoke">
                  Block not found: {seg.slug}
                </div>
              );
            }
            return (
              <div key={i} className="border-l-2 border-wire pl-4 my-4">
                <StaticMarkdown content={body} />
              </div>
            );
          }
          return <StaticMarkdown key={i} content={seg.content ?? ""} />;
        })}
      </div>
    </>
  );
}

function StaticMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div>
      {lines.map((line, i) => {
        if (line.startsWith("# "))
          return <h1 key={i} className="font-serif text-3xl text-parchment mt-10 mb-4 leading-tight">{line.slice(2)}</h1>;
        if (line.startsWith("## "))
          return <h2 key={i} className="font-serif text-2xl text-parchment mt-8 mb-3 leading-snug">{line.slice(3)}</h2>;
        if (line.startsWith("### "))
          return <h3 key={i} className="font-sans font-medium text-parchment mt-6 mb-2">{line.slice(4)}</h3>;
        if (line.startsWith("- "))
          return <li key={i} className="text-smoke text-sm leading-relaxed ml-5 list-disc mb-1">{line.slice(2)}</li>;
        if (line.match(/^\d+\. /))
          return <li key={i} className="text-smoke text-sm leading-relaxed ml-5 list-decimal mb-1">{line.replace(/^\d+\. /, "")}</li>;
        if (line.startsWith("```") || line.startsWith("    "))
          return <code key={i} className="block font-mono text-xs bg-surface text-gold px-4 py-3 my-3 border border-wire">{line.replace(/^```\w*|^    /, "")}</code>;
        if (line === "") return <div key={i} className="h-3" />;
        return <p key={i} className="text-smoke text-sm leading-relaxed mb-2">{line}</p>;
      })}
    </div>
  );
}
