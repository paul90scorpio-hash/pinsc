# Concepts — PinSC

Domain rules implemented in code. Prefer this doc over tribal knowledge when onboarding.

## Pin (report)

A **pin** is a community report with:

- `service` — water | electricity | traffic | potholes  
- `lat` / `lng` — must fall inside the Seychelles bounding box  
- `type` — `street` | `residence`  
- `grade` — 1–5 severity  
- optional `note`, `photoUrl`  
- optional private `contact` (residence only)  
- `createdAt`, optional `repostOf`

**Public pin** = same row without `contact`, plus `hasContact`, and for utilities `expiresAt` / `hoursRemaining`.

Code: `src/lib/types.ts`, APIs under `src/app/api/reports/`.

## Street vs residence

| | Street | Residence |
|---|---|---|
| Who | Anonymous on the map | Name + phone required (water & power) |
| Purpose | Neighbourhood visibility | Follow-up without publishing identity |
| Services | All four | Water & electricity only |

Traffic and potholes are street-style only.

## Pin lifetime (decay)

**Dilo** and **Kouran** pins are **live for 24 hours**, then leave the live map.

| Constant | Value | Meaning |
|---|---|---|
| `UTILITY_PIN_TTL_MS` | 24 h | Live window |
| `REPOST_NEAR_M` | ~120 m | Nearby match for “same issue” |
| `REPOST_WINDOW_MS` | 7 days | How long an expired pin can seed a repost |
| `UTILITY_PURGE_AFTER_MS` | TTL + window window | Cleanup horizon |

Traffic and pothole pins do **not** auto-decay in the current build.

Code: `src/lib/pin-lifetime.ts`.

## Repost

When a utility issue remains after decay:

1. User starts a new report near the old location  
2. System offers candidates within `REPOST_NEAR_M`  
3. Choosing **Repost same issue** links via `repostOf`

Keeps the map fresh without pretending every old pin is still true.

## Grid-down claim (electricity)

If **3 or more** live electricity pins form a connected cluster (each within **~600 m** of another), PinSC claims a **grid-down zone**: a circle covering the cluster plus padding (~90 m).

| Constant | Value |
|---|---|
| `GRID_OUTAGE_MIN_PINS` | 3 |
| `GRID_CLUSTER_LINK_M` | 600 m |

This is a **community claim**, not a PUC SCADA feed. Useful for “whole area dark” awareness.

Code: `src/lib/grid-outages.ts`.

## Map briefing

Before Ask PinSC answers, the server builds a text **briefing** of live pins (counts, grades, places, weather). Enrichment uses public APIs only.

Code: `src/lib/map-briefing.ts`, `open-places.ts`, `open-weather.ts`.

## Map tour

A **tour** is an ordered list of stops `{ lat, lng, title, detail… }`. The client flies the map and shows `PinTourOverlay`.

Triggered when:

- User taps **Take me to open issues** (`forceTour: true`), or  
- Message matches `wantsMapTour()` (issues, pins, take me, show me, etc.)

Same behaviour on **all four** service maps.

Code: `src/lib/map-tour.ts`, `HelpSheet.tsx`, `PinTourOverlay.tsx`, `LiveMapApp.tsx`.

## Route corridor scan

1. OSRM returns a driving geometry A→B  
2. Each live pin within **~100 m** of the path becomes a hazard  
3. Severity buckets: blockage / caution / info  

Code: `src/lib/route-check.ts`, `POST /api/route`.

## Ask PinSC modes

| Mode | Env | Reply source |
|---|---|---|
| `ai` | Groq or Google free key | Model + briefing |
| `tips` | No key | `help-tips.ts` curated answers |

`GET /api/help` reports `{ ready, provider, mode }`.

## Legal gate & audit

- **LegalGate** — accept terms before use (client)  
- **Audit** — IP + time on key actions (`legal_accept`, `report_create`, `help_request`) for abuse prevention — not shown in the UI  

Code: `LegalGate.tsx`, `src/lib/audit.ts`, `GET|POST` audit routes as wired.

## Demo TTL

On Vercel, a deploy can soft-expire after N hours (`DEMO_TTL_HOURS`, default 24) so evaluation builds go offline cleanly. Local `next dev` stays online unless you set the env.

Code: `src/lib/demo-expiry.ts`, middleware.

## Rate limits & abuse controls

Per-IP windows for POST reports, GET lists, help chat, and near-duplicate pins. Shared via Upstash Redis in production; in-memory locally.

Caps live in `src/lib/security.ts` (`SECURITY` object). Treat tuning as operational / trade-secret sensitive when sharing publicly.
