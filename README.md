# PinSC

Live civic reporting for Seychelles — one shell, four maps:

| Service | Brand | Path |
|---|---|---|
| Water leaks & outages | **Dilo** | `/s/water` |
| Electricity disruptions | **Couran** | `/s/electricity` |
| Street traffic | **Lari** | `/s/traffic` |
| Potholes | **Troue** | `/s/potholes` |

Hub: `/` · Legal: `/legal`

**Owner:** Paul Herve Jean-Marc Frichot t/a **devBOXsey**

## Documentation (release pack)

Everything from vision to legal/tech for partners, ops, and developers:

**→ [`docs/README.md`](./docs/README.md)**

| Doc | Topic |
|---|---|
| [VISION](./docs/VISION.md) | Why PinSC exists |
| [PRODUCT](./docs/PRODUCT.md) | Features & flows |
| [CONCEPTS](./docs/CONCEPTS.md) | Decay, grid claim, tour, routes |
| [SETUP](./docs/SETUP.md) | Local install & env |
| [ARCHITECTURE](./docs/ARCHITECTURE.md) | Stack & APIs |
| [OPEN-DATA](./docs/OPEN-DATA.md) | Public data sources |
| [deploy-vercel](./docs/deploy-vercel.md) | Production deploy |
| [LEGAL](./docs/LEGAL.md) | Privacy / IP index |
| [RELEASE](./docs/RELEASE.md) | Ship checklist |

Seychelles IP filings & ownership: [`../ip/`](../ip/README.md).

## Languages

UI packs: **English** (`en`) and **Kreol Seselwa** (`crs`). Switch with **EN / KR** (saved in the browser). Packs live in `src/lib/i18n/`.

## Run locally

```bash
cd dilo-map
npm install
cp .env.example .env.local   # optional AI / production stores
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Step-by-step: [docs/SETUP.md](./docs/SETUP.md).

## Ask PinSC

Ask PinSC reads the **live map** for the current service. Use **Take me to open issues** (or ask in chat) to **fly to each pin** with place, grade, and how long open. Without an API key it still runs the tour from the pin list (**tips** mode).

### Public data (no paid Google Maps)

| Source | Role |
|---|---|
| **OpenStreetMap** (Nominatim) | Street / place labels |
| **Open-Meteo** | Current weather near the map |
| **OSRM** (public) | Drive route + PinSC tags along the path |
| **Esri** | Satellite basemap |

Details: [`docs/OPEN-DATA.md`](./docs/OPEN-DATA.md).

Add **one** free API key for live chat + “Suggest grade & note”:

| Provider | Env var |
|---|---|
| [Groq](https://console.groq.com/keys) (preferred) | `GROQ_API_KEY` |
| [Google AI Studio](https://aistudio.google.com/apikey) | `GOOGLE_GENERATIVE_AI_API_KEY` |

Check: `GET /api/help` → `{ ready, provider, mode: "ai"|"tips" }`.

## How it works (short)

1. Pick a service on the hub (or open **Ask PinSC**)
2. Tap **Report** → tap the map (traffic uses GPS when available)
3. **Water / Electricity:** Street = anonymous; Residence = name + phone required  
   **Traffic:** GPS pin (map tap if GPS fails)  
   **Potholes:** street pins, anonymous
4. Optional **Suggest grade & note** → pin on the live satellite map
5. **Dilo / Couran:** pins stay **24 hours** then decay; **Repost same issue** nearby (~120 m) if still open
6. **Couran:** 3+ pins in ~600 m claim a **grid-down** zone

Residence contacts stay private (not on the public pin). Water & power still nudge **PUC 4678910**.

### Data

- Local: `data/reports.json` when `DATABASE_URL` is unset  
- Production: Neon + Blob + Upstash — [`docs/deploy-vercel.md`](./docs/deploy-vercel.md)  
- Vercel demo TTL defaults to **24 h** per deploy; set `DEMO_TTL_HOURS=0` for a permanent site
