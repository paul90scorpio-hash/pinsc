# Vision — PinSC

**PinSC** is a Seychelles-first civic reporting hub: one place for people to pin live community issues on a map, see what neighbours already reported, and get clear next steps — without pretending to be the utility or the government.

## Problem

On Mahé and the other islands, water leaks, blackouts, jammed roads, and potholes are felt locally long before they appear as a formal ticket. Residents often:

- Do not know if the same issue was already reported nearby
- Have no shared live picture of what is open right now
- Need safety guidance (especially for electricity and floods) before or alongside any pin
- Still must call **PUC 4678910** (or police) for real emergencies — an app must never replace that

## Product idea

**One shell, four live maps**, each with its own character and severity grades:

1. **Dilo** — water leaks and outages  
2. **Couran** — power disruptions (with neighbourhood “grid down” claims)  
3. **Lari** — traffic and blockages  
4. **Troue** — road surface damage  

The hub (**PinSC**) is the family brand. **Ask PinSC** is the map-aware guide that can answer in English or **Kreol Seselwa** and fly the map to open issues one pin at a time.

## Principles

1. **Civic, not official** — Independent tool. Not affiliated with PUC, SLTA, or government unless separately agreed in writing.
2. **Safety first** — Emergencies go to police / PUC first; the app reinforces that in legal copy and help tips.
3. **Public map, private contacts** — Street pins stay anonymous on the map. Residence name/phone (water & power) stay off the public pin.
4. **Seychelles-shaped** — Pins only inside a Seychelles bounding box; local hotlines; bilingual UI (EN / Kreol).
5. **Open data over paid maps** — Places, weather, and routing use public sources (OSM Nominatim, Open-Meteo, OSRM). No Google Maps Platform billing.
6. **Honest AI** — Live model when a free key is set; otherwise the same map tour and curated tips still work.
7. **Owned locally** — IP and brand strategy is Seychelles-first (national trademarks, copyright deposit). Legal owner: Paul Herve Jean-Marc Frichot t/a **devBOXsey**.

## What success looks like

- A resident opens PinSC, sees live pins for their service, and either adds a useful pin or learns the issue is already known.
- Ask PinSC can say *where*, *how bad*, and *how long open*, and can **take you** to each issue on the map.
- Drivers can check a route for PinSC tags/blockages along the path.
- Operators can deploy on Vercel with durable storage, without leaking residence contacts to the public API.

## What PinSC is not

- Not an official PUC / SLTA ticket system  
- Not a replacement for emergency services  
- Not a guaranteed-accurate sensor network (community reports can be wrong or outdated)  
- Not a patent play on “pins on a map” — moat is brand, execution, data care, and local trust (see [`../../ip/SEYCHELLES-IP-STRATEGY.md`](../../ip/SEYCHELLES-IP-STRATEGY.md))

## Near-term posture

Ship a clear **evaluation / demo** build with documented legal notice, then harden for lasting public use: published contact email, production stores (Neon / Blob / Redis), trademark filings, and copyright deposit evidence.

Longer term (only with partnerships): deeper utility workflows, more languages, island-specific ops — without diluting the “community live map” core.
