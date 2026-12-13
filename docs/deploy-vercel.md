# Deploy PinSC on Vercel (GitHub)

**Free tier (default):** no Neon, Blob, or Redis. Pins write to `/tmp` on Vercel (works, light caps, not shared across every serverless instance). Photos are not stored on free Vercel (avoids filling storage). Local `next dev` still uses `data/reports.json` and can keep photo data-URLs.

**Optional paid/storage add-ons** when you outgrow the demo: Neon + Blob + Upstash for durable multi-instance traffic.

## 1. Push to GitHub

Create a GitHub repo and push the `dilo-map` app (or the monorepo root with Root Directory set to `dilo-map` in Vercel).

## 2. Import on Vercel

1. [vercel.com/new](https://vercel.com/new) → import the GitHub repo
2. Framework: **Next.js**
3. If the app lives in a subfolder, set **Root Directory** to `dilo-map`

## 3. Marketplace stores

In the Vercel project → **Storage** / **Integrations**:

| Store | Purpose | Env vars (auto or manual) |
| --- | --- | --- |
| **Neon** | Reports + contacts | `DATABASE_URL` |
| **Blob** | Photo files | `BLOB_READ_WRITE_TOKEN` |
| **Upstash Redis** | Rate limits + duplicate-pin | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |

Optional AI (Ask PinSC):

- `GROQ_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`

## 4. Migrate + seed Neon

In the Neon SQL editor (or `psql` with `DATABASE_URL`):

```bash
# From dilo-map/
# Run the schema once:
# paste scripts/migrate.sql into the Neon console

# Then seed demo pins:
DATABASE_URL="postgres://..." node scripts/seed.mjs
```

Schema file: [`scripts/migrate.sql`](../scripts/migrate.sql) (includes `reports` + `audit_log` for IP/time abuse logs).

Abuse audit events (`legal_accept`, `report_create`, `help_request`) store IP + timestamp. Without Neon they go to local `data/audit.json` (not durable on Vercel).

## 5. 24-hour demo window

By default on Vercel, each deploy stays live for **24 hours** from build time, then every visitor sees an offline page (`410`).

| Env | Effect |
| --- | --- |
| *(default on Vercel)* | Offline 24h after this deploy |
| `DEMO_TTL_HOURS=0` | Stay online (no auto-offline) |
| `DEMO_TTL_HOURS=48` | Offline after 48h |
| `DEMO_EXPIRES_AT=…` | Fixed ISO end time |

Redeploy to open a new 24h window. Pausing/deleting the project in Vercel still removes hosting entirely.

## 6. Deploy

Push to `main` (or click **Deploy**). Confirm:

- Hub loads and summary counts work (`GET /api/reports?summary=1`)
- Creating a report with a photo stores a `https://…blob.vercel-storage.com/…` URL
- `GET /api/help` returns `{ mode: "ai" | "tips" }`

## Behaviour matrix

| Env | Reports | Photos | Rate limits |
| --- | --- | --- | --- |
| None (local) | `data/reports.json` | data-URL on row | In-memory |
| `DATABASE_URL` | Neon | data-URL only if no Blob | In-memory unless Redis |
| + `BLOB_READ_WRITE_TOKEN` | Neon | Blob URLs | — |
| + Upstash | — | — | Shared across instances |

## Caching

List/summary responses send:

`Cache-Control: public, s-maxage=15, stale-while-revalidate=60`

POST create sends `no-store`. Map clients refresh every **30s**.
