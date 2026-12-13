# Public data sources (PinSC)

PinSC only pulls **public / open** datasets for enrichment.  
**No Google Maps Platform** (Maps, Places, Geocoding, Directions) — those need billing.

## In use

| Source | Use | Licence / terms | Cost |
|---|---|---|---|
| **OpenStreetMap** via [Nominatim](https://nominatim.openstreetmap.org/) | Reverse geocode → street / suburb labels | © OSM contributors, [ODbL](https://www.openstreetmap.org/copyright); [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) | Free |
| **Local Seychelles landmarks** | Offline fallback place names | Public geographic knowledge curated in-app | Free |
| **[Open-Meteo](https://open-meteo.com/)** | Current weather near the map (rain, temp, wind) | Open forecast API / public meteorological models — see their docs | Free, no API key |
| **[OSRM](https://project-osrm.org/)** public demo | Drive route A→B, then scan PinSC tags within ~100 m | OSM road graph; demo server — not for heavy production traffic | Free |
| **Esri World Imagery** (existing basemap) | Satellite tiles | Esri attribution on map | Free tile use under their terms |

## How we stay polite

- Nominatim: identify `User-Agent`, cache results (~7 days), ≤1 request/second, few fetches per Ask PinSC turn  
- Open-Meteo: cache ~15 minutes per area  
- Never send residence contact details to external APIs  

## Not used (intentionally)

- Google Maps / Places / Geocoding / Street View APIs  
- Scraping Google Search or Maps HTML  
- Paid weather vendors  

## Attribution (show in product)

> Places: © OpenStreetMap contributors · Weather: Open-Meteo · Routing: OSRM · Imagery: Esri
