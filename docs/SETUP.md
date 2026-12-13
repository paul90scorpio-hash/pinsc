# Setup — PinSC (local)

## Requirements

- **Node.js** 20+ recommended (Next.js 16 app)
- npm (comes with Node)
- Optional: free Groq or Google AI Studio key for live Ask PinSC chat

## Install

From the repo root:

```bash
cd dilo-map
npm install
cp .env.example .env.local
```

Edit `.env.local` only as needed (see below). Keys must never be committed.

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

| Command | Purpose |
|---|---|
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:seed` | Seed Neon when `DATABASE_URL` is set |

## Environment variables

Full template: [`.env.example`](../.env.example).

### Optional AI

| Variable | Provider |
|---|---|
| `GROQ_API_KEY` | [Groq](https://console.groq.com/keys) (preferred) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |

Use **one**. Without either, Ask PinSC runs in **tips** mode (tour still works).

Check: `GET http://localhost:3000/api/help` → `{ mode: "ai" | "tips", … }`.

### Local vs production stores

| Variable | Local default if unset | Production |
|---|---|---|
| `DATABASE_URL` | File store `data/reports.json` | Neon Postgres |
| `BLOB_READ_WRITE_TOKEN` | Photos as data-URLs on rows | Vercel Blob URLs |
| `UPSTASH_REDIS_REST_URL` + `_TOKEN` | In-memory rate limits | Shared Redis limits |

### Demo window

| Variable | Effect |
|---|---|
| *(unset, local)* | Stays online |
| *(unset on Vercel)* | Offline ~24 h after deploy |
| `DEMO_TTL_HOURS=0` | Never expire |
| `DEMO_TTL_HOURS=48` | Custom TTL |
| `DEMO_EXPIRES_AT=ISO` | Fixed end time |

## First-run checklist

1. Hub loads at `/`  
2. Accept legal gate  
3. Open `/s/water` — map + pins  
4. Create a test street pin (stays in Seychelles bbox)  
5. Open Ask PinSC → **Take me to open issues**  
6. Switch **EN / KR** and confirm copy swaps  
7. `GET /api/help` shows expected mode  

## Data folders (local)

| Path | Role |
|---|---|
| `data/reports.json` | Reports when Neon is unset |
| `data/audit.json` | Abuse audit when Neon is unset |

Do not commit secrets. Prefer gitignoring local data if it grows with real contacts.

## Production deploy

See [deploy-vercel.md](./deploy-vercel.md) for GitHub → Vercel, Neon schema (`scripts/migrate.sql`), Blob, and Redis.

## Troubleshooting

| Symptom | Likely fix |
|---|---|
| Map blank / Leaflet error | Hard refresh; ensure client-only map mount |
| Ask PinSC always tips | Set `GROQ_API_KEY` in `.env.local`, restart `next dev` |
| Pin rejected | Must be inside Seychelles bbox; check rate limits |
| Photos fail | Size / format caps in `security.ts`; compress on client |
| Vercel offline page | Demo TTL elapsed — redeploy or set `DEMO_TTL_HOURS=0` |
