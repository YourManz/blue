# BLUE — Broad Learning Universal Education

A free, open education platform prototype: every skill is taught through guides that occupy a precise level in a subject hierarchy, with prerequisites enforced and quality controlled by jury-style verification.

## Core ideas (from the built pages/schema)

- **Hierarchical knowledge** — subjects contain hierarchies with numbered levels; guides link into levels and declare prerequisites.
- **Jury verification** — submitted guides are reviewed by randomly selected panels of verifiers who earn status by passing subject tests (`VerifierTest`, `VerificationPanel`, votes, warnings, disputes).
- **Reusable blocks** — content blocks with variants, voting, and transclusion into guides, plus a context-key system for context-aware guide rendering.
- Also modeled: guide ratings/comments/reading progress, notifications, spinoffs, and an advertising subsystem (advertisers, products, ad clicks).

## Stack

Next.js 16 (App Router) + React 19, Tailwind 4, Prisma 7 + Postgres, NextAuth v5 (credentials + optional GitHub OAuth). ~50 Prisma models in `prisma/schema.prisma`; pages under `app/` (subjects, guides, blocks, hierarchies, disputes, verification, admin).

## Run

```bash
docker compose up   # Postgres + app on :3000, runs migrations then `npm run dev`
# or locally: set DATABASE_URL in .env, then
npx prisma migrate deploy && npm run dev
npm run db:seed     # seed data
```

## Status

Ambitious two-day prototype (May 10–11, 2026, 2 commits), untouched since. The data model and landing page are fleshed out; several admin sections (`advertisements`, `tests`, `users`) are empty directories. Dormant.
