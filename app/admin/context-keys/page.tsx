import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import ContextKeyManager from "./ContextKeyManager";

export default async function ContextKeysPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/");

  const keys = await db.contextKey.findMany({
    orderBy: { label: "asc" },
    include: { values: { orderBy: { label: "asc" } } },
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="border-b border-wire pb-8 mb-8">
        <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">Admin</p>
        <h1 className="font-serif text-4xl text-parchment">Context keys</h1>
        <p className="text-smoke text-sm mt-2">
          Global dimensions readers use to configure guide content. Examples: microcontroller, ide, os.
        </p>
      </div>
      <ContextKeyManager initialKeys={keys} />
    </div>
  );
}
