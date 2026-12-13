# Product — PinSC

How the shipped product behaves for users and support.

## Surfaces

| URL | What users see |
|---|---|
| `/` | Hub — four services, intro, Ask PinSC entry, language switch |
| `/s/water` | **Dilo** live map |
| `/s/electricity` | **Couran** live map |
| `/s/traffic` | **Lari** live map |
| `/s/potholes` | **Troue** live map |
| `/legal` | Full legal & privacy (EN / Kreol) |

First visit: **LegalGate** must be accepted before using the app. Choice is remembered in the browser.

## Languages

- **English** (`en`) and **Kreol Seselwa** (`crs`)
- Switcher: **EN / KR** on hub and maps
- Preference saved in the browser
- Packs: `src/lib/i18n/`

## Service matrix

| Service | Brand | Pin placement | Residence + contact | Hotline nudge | Pin lifetime |
|---|---|---|---|---|---|
| Water | Dilo | Map tap | Yes (name + phone required for residence) | PUC **4678910** | **24 h** then decay; repost nearby |
| Electricity | Couran | Map tap | Yes (name + phone required for residence) | PUC **4678910** | **24 h** then decay; repost nearby |
| Traffic | Lari | **GPS** preferred; map tap fallback | No | — | No auto-decay |
| Potholes | Troue | Map tap | No (street / anonymous) | — | No auto-decay |

## Report flow

1. Open a service map → **Report**
2. Choose location (tap or GPS)
3. Choose type where offered (Street vs Residence for water/power)
4. Set **grade 1–5** (labels differ per service)
5. Optional note and photo
6. Optional **Suggest grade & note** (Ask PinSC assist — AI or tips)
7. Submit → pin appears on the live satellite map

**Repost (Dilo / Couran):** After decay, if the issue remains, report again near the old pin (~120 m) and choose **Repost same issue** when offered.

Public pins never show residence contact details. The API exposes `hasContact: true/false` only.

## Live map

- Satellite basemap (Esri World Imagery) via Leaflet
- Pins refresh periodically (~30 s)
- Hub can show summary counts across services
- Electricity: clusters of **3+** pins within ~**600 m** draw a **grid-down** claim circle (see [CONCEPTS.md](./CONCEPTS.md))

## Ask PinSC

Available on every service map (and from the hub without a map tour).

| Mode | When | Behaviour |
|---|---|---|
| **AI** | `GROQ_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY` set | Model replies with live map briefing |
| **Tips** | No key | Curated local tips; map tour still works |

### Map tour (“take me to open issues”)

On each service map Help sheet:

- Button: **Take me to open issues** (Kreol: **Menm mwa lo problem ouver**)
- Or chat phrases like “take me / show me / open issues / where are the pins”
- App flies to each open pin one at a time with a floating card (place, grade, when pinned, how long open)

Characters: Pin family guides (**Dilo**, **Couran**, **Lari**, **Troue**) — greetings mention the tour CTA.

### What Ask PinSC can use

- Live pin list for the current service (and hub-scoped asks)
- Public place labels (Nominatim + local landmarks)
- Current weather near the map (Open-Meteo)
- **Never** residence contact fields

## Route check (A → B)

Users can plan a drive and see PinSC tags near the path:

- Routing: public **OSRM**
- Corridor scan: pins within ~**100 m** of the route
- Results list blockages / cautions with distance along the drive

Not a traffic authority product — community pins only.

## Grades (severity)

Each service defines its own 1–5 labels in `src/lib/services.ts`. Examples:

- Water: Minor drip → Outage / no water  
- Electricity: Flickering → Wide outage  
- Traffic: Slow moving → Accident / emergency  
- Potholes: Small dip → Dangerous to vehicles  

## Photos

- Optional JPEG/PNG/WebP (client-compressed)
- Local: may store as data-URL on the report row
- Production: prefer **Vercel Blob** URL on the row

## Support cheat-sheet

| User asks | Point them to |
|---|---|
| Is this official PUC? | No — `/legal` “Not an official service” |
| Emergency / sparking line | Police / emergency first; PUC **4678910** |
| Why did my water pin disappear? | 24 h decay; repost if still there |
| How do I see all issues? | Ask PinSC → **Take me to open issues** |
| Contact data on the map? | Never shown publicly for residence |
| Language | EN / KR switcher |
