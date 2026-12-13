# Architecture — PinSC

Technical map of the `dilo-map` Next.js app.

## Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router) + **React 19** + TypeScript |
| Maps | **Leaflet** / **react-leaflet**, Esri World Imagery tiles |
| AI | **Vercel AI SDK** + Groq or Google Generative AI (optional) |
| Validation | **Zod** where used on inputs |
| Styling | Global CSS + Tailwind 4 toolchain |
| Hosting target | **Vercel** (serverless) |
| DB (prod) | **Neon** Postgres |
| Files (prod) | **Vercel Blob** |
| Rate limits (prod) | **Upstash Redis** |

Local fallbacks: JSON file store + in-memory limits — no cloud required for `next dev`.

## High-level flow

```
Browser (hub / LiveMapApp / HelpSheet)
    │
    ├─ GET  /api/reports          → list / summary (public pins)
    ├─ POST /api/reports          → create pin (+ optional Blob upload)
    ├─ POST /api/help             → Ask PinSC chat / assist (+ optional tour)
    ├─ POST /api/route            → OSRM + corridor hazard scan
    └─ audit events               → IP/time logs (Neon or data/audit.json)
```

External enrichments (server-side, public only):

- Nominatim (places)  
- Open-Meteo (weather)  
- OSRM public demo (routing)  

See [OPEN-DATA.md](./OPEN-DATA.md).

## Directory map

| Path | Role |
|---|---|
| `src/app/page.tsx` | Hub |
| `src/app/s/[service]/page.tsx` | Service map shell |
| `src/app/legal/page.tsx` | Legal & privacy |
| `src/app/api/reports/` | Create / list / summary |
| `src/app/api/help/` | Ask PinSC + assist |
| `src/app/api/route/` | Drive route + tags |
| `src/app/api/audit/` | Abuse audit |
| `src/components/` | UI (MapView, HelpSheet, LegalGate, tour, route sheet, fills) |
| `src/lib/services.ts` | Service config & brands |
| `src/lib/types.ts` | Report shapes; `toPublicReport` |
| `src/lib/store/` | File vs Neon persistence |
| `src/lib/security.ts` | Caps, Seychelles bbox, photo rules |
| `src/lib/rate-limit.ts` | Memory / Redis windows |
| `src/lib/pin-lifetime.ts` | 24 h decay + repost |
| `src/lib/grid-outages.ts` | Electricity cluster claim |
| `src/lib/map-tour.ts` | Tour stops + intent detection |
| `src/lib/map-briefing.ts` | Text context for AI / tips |
| `src/lib/route-check.ts` | OSRM + corridor scan |
| `src/lib/free-ai.ts` | Provider selection |
| `src/lib/i18n/` | EN / Kreol packs |
| `src/middleware.ts` | Demo expiry / edge checks |
| `scripts/migrate.sql` | Neon schema |
| `scripts/seed.mjs` | Demo seed |
| `docs/` | This documentation set |

## API contracts (summary)

### Reports

- **GET** `/api/reports?service=…` — public pins for a service  
- **GET** `/api/reports?summary=1` — hub counts  
- **POST** `/api/reports` — create (JSON: service, coords, type, grade, note, photo, contact, repostOf)

Responses strip `contact`. Cache-Control on lists: short `s-maxage` + SWR (see deploy doc).

### Help

- **GET** `/api/help` — readiness `{ mode, provider, … }`  
- **POST** `/api/help` — `{ mode: "chat"|"assist", service?, message?, note?, photoDataUrl?, locale, forceTour? }`  
  - Returns `{ reply, tour? }`  

### Route

- **POST** `/api/route` — from/to (and optional service filter) → geometry + hazards  

## Storage model

```
Report row
  id, service, lat, lng, type, grade, note?, photoUrl?,
  contact? (private), createdAt, repostOf?
```

| Environment | Reports | Photos | Audit |
|---|---|---|---|
| Local | `data/reports.json` | data-URL optional | `data/audit.json` |
| Prod | Neon `reports` | Blob URL | Neon `audit_log` |

Store selection: `src/lib/store/index.ts`.

## Security posture

- Seychelles geographic gate on create  
- Body / photo / note size caps  
- Per-IP rate limits + near-duplicate pin lockout  
- Residence contacts never returned on public list  
- AI path must not receive contact fields  
- Client IP from `x-forwarded-for` / `x-real-ip` for limits & audit  

Details: `src/lib/security.ts`. Abuse logs are internal, not a public feed.

## i18n

`LanguageProvider` loads `en` or `crs`. All user-visible strings (including legal sections and Ask PinSC CTAs) live in the packs — avoid hardcoding English in components when a key exists.

## Client map notes

- Leaflet must run only in the browser (dynamic / gated mount)  
- Tour and route overlays sit above the map without covering hub chrome permanently  
- Ask PinSC FAB stays bottom-right with padding so it does not hide hub footer text  

## Extending safely

1. New service → `services.ts` + i18n + hub card + seed grades  
2. New public enricher → document in OPEN-DATA.md; cache; never send contacts  
3. New AI behaviour → keep tips fallback; gate tours with `forceTour` / `wantsMapTour`  
4. Production secrets → Vercel env / Marketplace only; never argv or git  
