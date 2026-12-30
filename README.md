# Kumari Game Room

A private web parlor for card nights. One shared password, pretty UI, playable **UNO** and **Monopoly Deal** online, plus a launcher tile for **Krillion**.

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind
- SSE for realtime state sync (Node.js runtime, Fluid Compute)
- Upstash Redis for durable room state (so players can reconnect)
- `jose`-signed cookie session gated by `proxy.ts`

## Local dev

```bash
# 1. install deps
npm install

# 2. set env vars (copy and edit)
cp .env.local.example .env.local
# Required:
#   APP_PASSWORD     = the shared house password
#   SESSION_SECRET   = any 32+ char random string
#   KV_REST_API_URL  } from Upstash (or Vercel Marketplace → Upstash Redis)
#   KV_REST_API_TOKEN}

# 3. run
npm run dev
```

Open two browsers (one incognito) at http://localhost:3000, log in with the shared password, create a table, share the 4-char room code, join from the other window.

## Deploy to Vercel

1. `vercel link` then `vercel deploy`
2. Provision Upstash Redis from the Vercel Marketplace and let it auto-set `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or Upstash Redis's own env vars).
3. Set `APP_PASSWORD` and `SESSION_SECRET` in project env vars.

## File tour
- `app/login/page.tsx` – password gate
- `proxy.ts` – redirects unauthenticated requests to `/login`
- `app/page.tsx` – lobby with game tiles
- `app/room/[code]/` – room page + UNO board + Monopoly Deal board
- `app/api/rooms/` – create, join, action, SSE stream
- `lib/engine/uno.ts` – UNO rules engine (pure, testable)
- `lib/engine/monopoly-deal.ts` – MD engine (MVP; advanced steal cards TODO)

## Game notes
- **UNO**: standard 108-card deck, +2/+4 stacking on, self-declared UNO call with 2-card penalty.
- **Monopoly Deal**: MVP — properties/wilds, money, rent, Pass Go, Birthday, Debt Collector, Houses/Hotels, 3-set win. Sly Deal / Forced Deal / Deal Breaker currently bank for value (placeholder).
