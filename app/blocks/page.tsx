import { db } from "@/lib/db";
import Link from "next/link";
import { auth } from "@/lib/auth";

export default async function BlocksPage() {
  const session = await auth();
  const blocks = await db.block.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true } },
      _count: { select: { variants: true, guideRefs: true } },
    },
  });

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-8 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">
            Atomic content
          </p>
          <h1 className="font-serif text-4xl text-parchment">Blocks</h1>
          <p className="text-smoke text-sm mt-2 max-w-lg">
            Reusable content units embedded into guides with{" "}
            <code className="font-mono text-gold text-xs bg-surface px-1">{"![[block-slug]]"}</code>.
            Variants adapt to reader context (board, IDE, OS).
          </p>
        </div>
        {session && (
          <Link
            href="/blocks/new"
            className="font-mono text-xs bg-gold text-ink px-4 py-2.5 uppercase tracking-widest hover:opacity-90 transition-opacity shrink-0"
          >
            + New block
          </Link>
        )}
      </div>

      {blocks.length === 0 ? (
        <p className="text-smoke font-mono text-sm">No published blocks yet.</p>
      ) : (
        <div className="divide-y divide-wire border-t border-wire">
          {blocks.map((b) => (
            <Link
              key={b.id}
              href={`/blocks/${b.slug}`}
              className="flex items-center justify-between py-5 group"
            >
              <div>
                <code className="font-mono text-xs text-smoke mb-1 block">{b.slug}</code>
                <span className="font-sans text-parchment group-hover:text-gold transition-colors">
                  {b.title}
                </span>
                <p className="text-smoke text-xs mt-1">by {b.author.name}</p>
              </div>
              <div className="font-mono text-xs text-smoke shrink-0 ml-8 flex items-center gap-6">
                <span>{b._count.variants} {b._count.variants === 1 ? "variant" : "variants"}</span>
                <span>used in {b._count.guideRefs} {b._count.guideRefs === 1 ? "guide" : "guides"}</span>
                <span className="group-hover:text-gold transition-colors">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
