# Release checklist — PinSC

Use this before a public or partner-facing release. Tick in order; skip only with a written reason.

## A. Documentation pack

- [ ] [docs/README.md](./README.md) index is current  
- [ ] [VISION.md](./VISION.md), [PRODUCT.md](./PRODUCT.md), [CONCEPTS.md](./CONCEPTS.md) match shipped behaviour  
- [ ] [SETUP.md](./SETUP.md) + [ARCHITECTURE.md](./ARCHITECTURE.md) match env vars and APIs  
- [ ] [OPEN-DATA.md](./OPEN-DATA.md) lists every external public source in use  
- [ ] [LEGAL.md](./LEGAL.md) links to `ip/` and `/legal`  
- [ ] Root + app READMEs point at this pack  

## B. Product acceptance

- [ ] Hub loads; all four services open (`/s/water|electricity|traffic|potholes`)  
- [ ] Legal gate appears once; `/legal` readable in EN and Kreol  
- [ ] Create street pin (each service); residence + contact on water/power only  
- [ ] Contacts never appear on public pin / list API  
- [ ] Dilo/Kouran: 24 h decay messaging; repost near expired pin works  
- [ ] Electricity: 3+ nearby pins show grid-down claim  
- [ ] Ask PinSC: tips mode without key; AI mode with key  
- [ ] **Take me to open issues** works on **all four** maps  
- [ ] Route A→B lists nearby PinSC hazards  
- [ ] PUC 4678910 / emergency copy visible where expected  
- [ ] Rate limit / bad photo / out-of-bbox create fail safely  

## C. Environment & ops

- [ ] `.env.example` documents every supported variable  
- [ ] Production: Neon migrated (`scripts/migrate.sql`), seed if needed  
- [ ] Production: Blob + Upstash wired (see [deploy-vercel.md](./deploy-vercel.md))  
- [ ] AI key set only if live chat is intended; otherwise tips mode accepted  
- [ ] `DEMO_TTL_HOURS` set intentionally (`0` for permanent; default 24 h on Vercel)  
- [ ] No secrets in git, PR descriptions, or screenshots  

## D. Legal / IP (founder)

- [ ] `/legal` “Last updated” date correct; EN/Kreol aligned  
- [ ] Operator contact email published if this is more than an evaluation build  
- [ ] Ownership confirmed in [`ip/OWNERSHIP.md`](../../ip/OWNERSHIP.md)  
- [ ] Trademark clearance / filing plan reviewed ([`ip/`](../../ip/README.md))  
- [ ] Copyright deposit pack planned or archived ([`ip/COPYRIGHT-DEPOSIT.md`](../../ip/COPYRIGHT-DEPOSIT.md))  
- [ ] Contractor IP assignments signed if anyone else wrote code ([`ip/templates/`](../../ip/templates/))  
- [ ] Trade secrets (keys, contact store, limit tuning) access-listed  

## E. Attribution & third parties

- [ ] Map / places / weather / routing attribution available (OPEN-DATA)  
- [ ] No false claim of PUC / SLTA / Google affiliation  
- [ ] OSS licences respected for redistributed notices if required  

## F. Ship

- [ ] `npm run build` succeeds in `dilo-map`  
- [ ] Deployed URL smoke-tested (hub, one create, Ask PinSC tour, legal)  
- [ ] Tag or release notes mention version / date / known limits  
- [ ] Demo TTL or permanent mode communicated to stakeholders  

## Known evaluation limits (declare in notes)

- Community pins are not official tickets  
- OSRM public demo is not production-grade routing capacity  
- Nominatim usage must stay polite (cache + low QPS)  
- Without Neon/Blob/Redis, multi-instance Vercel will not share durable state  

When this checklist is done, the project is **documented and releasable** for evaluation; lasting public ops still need a live contact channel and completed IP filings as advised by counsel.
