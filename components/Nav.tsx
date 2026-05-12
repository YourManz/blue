"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

export default function Nav({ session }: { session: Session | null }) {
  return (
    <header className="border-b border-wire bg-ink sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-12 flex items-center justify-between">
        <Link href="/" className="font-serif text-gold text-xl leading-none">
          BLUE
        </Link>

        <nav className="flex items-center gap-8">
          <div className="flex items-center gap-6">
            {["Subjects", "Hierarchies", "Blocks", "Search"].map((label) => (
              <Link
                key={label}
                href={`/${label.toLowerCase()}`}
                className="font-mono text-xs text-smoke uppercase tracking-widest hover:text-parchment transition-colors"
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="w-px h-4 bg-wire" />

          {session ? (
            <div className="flex items-center gap-6">
              <Link
                href="/dashboard"
                className="font-mono text-xs text-smoke uppercase tracking-widest hover:text-parchment transition-colors"
              >
                Dashboard
              </Link>
              <button
                onClick={() => signOut()}
                className="font-mono text-xs text-smoke uppercase tracking-widest hover:text-parchment transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              <Link
                href="/login"
                className="font-mono text-xs text-smoke uppercase tracking-widest hover:text-parchment transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="font-mono text-xs bg-gold text-ink px-3 py-1.5 uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                Get started
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
