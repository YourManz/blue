"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { INPUT_CLS } from "@/lib/cn";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setError("Invalid email or password.");
    else { router.push("/dashboard"); router.refresh(); }
  }

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="font-mono text-xs text-smoke uppercase tracking-[0.2em] mb-3">Account</p>
        <h1 className="font-serif text-3xl text-parchment mb-8">Sign in</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            required placeholder="Email" className={INPUT_CLS} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            required placeholder="Password" className={INPUT_CLS} />

          {error && <p className="font-mono text-xs text-red-400">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full font-mono text-xs bg-gold text-ink py-3 uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-40">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="font-mono text-xs text-smoke mt-6">
          No account?{" "}
          <Link href="/register" className="text-gold hover:opacity-80">Get started</Link>
        </p>
      </div>
    </div>
  );
}
