"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { INPUT_CLS } from "@/lib/cn";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Registration failed.");
      setLoading(false);
      return;
    }
    await signIn("credentials", { email, password, redirect: false });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">Join BLUE</p>
        <h1 className="font-serif text-3xl text-parchment mb-8">Create account</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)}
            required minLength={2} placeholder="Name" className={INPUT_CLS} />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            required placeholder="Email" className={INPUT_CLS} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            required minLength={8} placeholder="Password (min 8 chars)" className={INPUT_CLS} />

          {error && <p className="font-mono text-xs text-red-400">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full font-mono text-xs bg-gold text-ink py-3 uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-40">
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="font-mono text-xs text-smoke mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-gold hover:opacity-80">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
