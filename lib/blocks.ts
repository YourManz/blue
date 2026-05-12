import type { Block, BlockVariant } from "@prisma/client";

export type BlockWithVariants = Block & { variants: BlockVariant[] };

export type BlockVariantMap = {
  [slug: string]: {
    variants: { [specKey: string]: string }; // serialized contextSpec → body
    defaultBody: string;
  };
};

export type Segment =
  | { type: "markdown"; content: string }
  | { type: "block"; slug: string };

export type ContextKeyDef = {
  slug: string;
  label: string;
  values: { id: string; slug: string; label: string }[];
  defaultValueSlug: string | null;
};

// Stable JSON serialization for contextSpec — sort keys so order doesn't matter
export function canonicalizeSpec(spec: object | null): string {
  if (spec === null) return "null";
  const sorted = Object.fromEntries(
    Object.entries(spec as Record<string, string>).sort(([a], [b]) => a.localeCompare(b))
  );
  return JSON.stringify(sorted);
}

// Extract all ![[slug]] references from a body string
export function extractBlockSlugs(body: string): string[] {
  const pattern = /!\[\[([^\]]+)\]\]/g;
  const slugs: string[] = [];
  let match;
  while ((match = pattern.exec(body)) !== null) {
    slugs.push(match[1].trim());
  }
  return [...new Set(slugs)];
}

// Build a variant map from fetched blocks — highest voteCount wins per spec
export function buildVariantMap(blocks: BlockWithVariants[]): BlockVariantMap {
  const map: BlockVariantMap = {};
  for (const block of blocks) {
    const bySpec: { [specKey: string]: string } = {};
    let defaultBody = "";
    const sorted = [...block.variants].sort((a, b) => b.voteCount - a.voteCount);
    for (const v of sorted) {
      const key = canonicalizeSpec(v.contextSpec as object | null);
      if (!(key in bySpec)) bySpec[key] = v.body;
      if (v.contextSpec === null && !defaultBody) defaultBody = v.body;
    }
    map[block.slug] = { variants: bySpec, defaultBody };
  }
  return map;
}

// Resolve the best matching body for a slug given the active context
export function resolveVariant(
  slug: string,
  context: Record<string, string>,
  map: BlockVariantMap
): string {
  const entry = map[slug];
  if (!entry) return "";
  // Try each single-key context dimension first (most common case)
  for (const [keySlug, valueSlug] of Object.entries(context)) {
    const specKey = JSON.stringify({ [keySlug]: valueSlug });
    if (entry.variants[specKey]) return entry.variants[specKey];
  }
  // Full context match
  const fullKey = canonicalizeSpec(context);
  if (entry.variants[fullKey]) return entry.variants[fullKey];
  // Universal default
  return entry.defaultBody;
}

// Build the server-side active context from community-voted guide defaults
export function buildActiveContext(
  guideContextKeys: { contextKey: { slug: string }; defaultValue: { slug: string } | null }[]
): Record<string, string> {
  const ctx: Record<string, string> = {};
  for (const gck of guideContextKeys) {
    if (gck.defaultValue) ctx[gck.contextKey.slug] = gck.defaultValue.slug;
  }
  return ctx;
}

// Split a body string into typed segments for GuideBodyClient
export function splitIntoSegments(body: string): Segment[] {
  const lines = body.split("\n");
  const segments: Segment[] = [];
  let mdBuffer: string[] = [];

  function flushMarkdown() {
    if (mdBuffer.length > 0) {
      segments.push({ type: "markdown", content: mdBuffer.join("\n") });
      mdBuffer = [];
    }
  }

  for (const line of lines) {
    const match = line.match(/^!\[\[([^\]]+)\]\]$/);
    if (match) {
      flushMarkdown();
      segments.push({ type: "block", slug: match[1].trim() });
    } else {
      mdBuffer.push(line);
    }
  }
  flushMarkdown();
  return segments;
}
