import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import BlockVariantVoteButton from "./BlockVariantVoteButton";

export default async function BlockDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  const block = await db.block.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true, id: true } },
      variants: { orderBy: [{ voteCount: "desc" }, { createdAt: "asc" }] },
      _count: { select: { guideRefs: true } },
    },
  });
  if (!block) notFound();

  const isAuthorOrAdmin = session && (session.user.id === block.authorId || session.user.role === "ADMIN");

  function specLabel(spec: unknown): string {
    if (spec === null || spec === undefined) return "Default (universal)";
    return Object.entries(spec as Record<string, string>)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <Link href="/blocks" className="font-mono text-xs text-smoke uppercase tracking-widest hover:text-parchment transition-colors">
        ← Blocks
      </Link>

      <div className="border-b border-wire pb-8 mb-10 mt-6 flex items-end justify-between">
        <div>
          <code className="font-mono text-xs text-smoke block mb-2">{block.slug}</code>
          <h1 className="font-serif text-4xl text-parchment">{block.title}</h1>
          <p className="font-mono text-xs text-smoke mt-3 uppercase tracking-widest">
            by {block.author.name} · {block.variants.length} variants · used in {block._count.guideRefs} guides
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {isAuthorOrAdmin && (
            <AddVariantButton blockId={block.id} />
          )}
        </div>
      </div>

      <div className="space-y-6">
        {block.variants.map((v) => (
          <div key={v.id} className="border border-wire bg-surface">
            <div className="flex items-center justify-between px-5 py-3 border-b border-wire">
              <div>
                <span className="font-mono text-xs text-gold uppercase tracking-widest">
                  {specLabel(v.contextSpec)}
                </span>
                {v.contextSpec !== null && (
                  <code className="font-mono text-xs text-smoke ml-4">
                    {JSON.stringify(v.contextSpec)}
                  </code>
                )}
              </div>
              <div className="flex items-center gap-4 font-mono text-xs text-smoke shrink-0">
                <span>{v.voteCount} votes</span>
                {session && (
                  <BlockVariantVoteButton
                    blockId={block.id}
                    variantId={v.id}
                    voteCount={v.voteCount}
                  />
                )}
              </div>
            </div>
            <pre className="px-5 py-4 text-sm text-parchment font-sans whitespace-pre-wrap leading-relaxed">
              {v.body}
            </pre>
          </div>
        ))}

        {block.variants.length === 0 && (
          <p className="text-smoke font-mono text-sm">No variants yet.</p>
        )}
      </div>

      <div className="mt-10 border-t border-wire pt-6">
        <p className="font-mono text-xs text-smoke uppercase tracking-widest mb-2">Embed in a guide</p>
        <code className="font-mono text-sm text-gold bg-surface border border-wire px-4 py-2 block">
          {"![["}
          {block.slug}
          {"]]"}
        </code>
      </div>
    </div>
  );
}

function AddVariantButton({ blockId }: { blockId: string }) {
  return (
    <Link
      href={`/blocks/${blockId}/variants/new`}
      className="font-mono text-xs border border-wire text-smoke px-3 py-1.5 uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
    >
      + Add variant
    </Link>
  );
}
