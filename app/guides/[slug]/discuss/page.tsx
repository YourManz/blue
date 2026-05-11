import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function DiscussPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  const guide = await db.guide.findUnique({
    where: { slug },
    include: {
      comments: {
        where: { parentId: null, isDeleted: false },
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { name: true } },
          replies: {
            where: { isDeleted: false },
            include: { author: { select: { name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });
  if (!guide) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link href={`/guides/${slug}`} className="text-sm text-blue-600 hover:underline">
        ← {guide.title}
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mt-2 mb-6">
        Discussion ({guide.comments.length})
      </h1>

      {session && <CommentForm guideId={guide.id} />}

      <div className="space-y-6 mt-8">
        {guide.comments.map((c) => (
          <div key={c.id}>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                <span className="font-medium text-gray-700">{c.author.name}</span>
                <span>{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-gray-700 text-sm">{c.body}</p>
            </div>
            {c.replies.length > 0 && (
              <div className="ml-6 mt-2 space-y-2">
                {c.replies.map((r) => (
                  <div key={r.id} className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                      <span className="font-medium text-gray-700">{r.author.name}</span>
                      <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-gray-700 text-sm">{r.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {guide.comments.length === 0 && (
          <p className="text-gray-400 text-sm">No comments yet. Be the first.</p>
        )}
      </div>
    </div>
  );
}

function CommentForm({ guideId }: { guideId: string }) {
  return (
    <form
      action={`/api/guides/${guideId}/comments`}
      method="POST"
      className="bg-white border border-gray-200 rounded-xl p-4"
    >
      <textarea
        name="body"
        rows={3}
        required
        placeholder="Leave a comment…"
        className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
      />
      <button
        type="submit"
        className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        Post comment
      </button>
    </form>
  );
}
