# Legal & compliance index — PinSC

This document points operators and partners to the right notice for each question.  
**Not legal advice.** Confirm filings and contracts with a Seychelles lawyer / IP agent.

## 1. Who owns PinSC?

| Field | Value |
|---|---|
| Legal owner | **Paul Herve Jean-Marc Frichot** (individual) |
| Trading as | **devBOXsey** (sole trader — same legal person) |
| Territory focus | Seychelles |

Full ownership note: [`../../ip/OWNERSHIP.md`](../../ip/OWNERSHIP.md).

Suggested copyright line:

```
© 2026 Paul Herve Jean-Marc Frichot trading as devBOXsey. All rights reserved.
PinSC, Dilo, Couran, Lari and Troue are trademarks of Paul Herve Jean-Marc Frichot.
```

## 2. User-facing terms (shipped in the app)

| Surface | Path / component |
|---|---|
| First-run acceptance | `LegalGate` |
| Full notice | `/legal` (`LegalPage` + i18n `legal.sections`) |

Topics covered in product copy:

- What PinSC is (independent civic tool)  
- **Not** official PUC / SLTA / government  
- Emergencies & safety (police / PUC first)  
- Accuracy & liability (community reports)  
- Privacy (pins, residence contacts, abuse logs, language cookie/local storage)  
- Optional AI (what may be sent to a provider)  
- Acceptable use & rate limits  
- Contact / evaluation build wording  

Update the **i18n** strings (`en.ts` / `crs.ts`) when legal text changes — keep EN and Kreol aligned.

## 3. Intellectual property pack

Primary index: [`../../ip/README.md`](../../ip/README.md).

| File | Use |
|---|---|
| [SEYCHELLES-IP-STRATEGY.md](../../ip/SEYCHELLES-IP-STRATEGY.md) | What to protect, Madrid note, filing order |
| [ASSET-INVENTORY.md](../../ip/ASSET-INVENTORY.md) | Brands, copyright works, trade secrets |
| [TRADEMARK-FILING-CHECKLIST.md](../../ip/TRADEMARK-FILING-CHECKLIST.md) | Form M-1, Nice classes, fees |
| [COPYRIGHT-DEPOSIT.md](../../ip/COPYRIGHT-DEPOSIT.md) | Voluntary deposit pack |
| [templates/](../../ip/templates/) | Contractor assignment, founder deed, NDA |
| [filings/](../../ip/filings/) | Application numbers & receipts |
| [evidence/](../../ip/evidence/) | Dated proof of creation |

**Important:** Seychelles is **not** in the Madrid System — file **national** trademarks. Lead with trademarks + copyright deposit + trade secrets (see strategy doc).

Canonical brands: **Dilo**, **Couran**, **Lari**, **Troue** (same in UI and filings) — see [README.md](./README.md).

## 4. Privacy & data handling (ops summary)

| Data | Public map? | Notes |
|---|---|---|
| Location, service, grade, note, photo | Yes (if submitted) | Street pins anonymous |
| Residence name / phone | **No** | Stored privately; `hasContact` flag only |
| Language preference | Client-only | Browser storage |
| Abuse audit (IP, time, basic browser) | **No** | Fraud / misuse prevention |
| Ask PinSC message / note / photo description | Sent to AI provider **only if** a key is configured | Never send residence contacts |

Hosting may use Vercel / Neon / Blob / Redis under their practices. Publish a real operator contact email before a lasting public launch (replace evaluation wording on `/legal`).

## 5. Third-party & open data

Attribution and licence notes: [OPEN-DATA.md](./OPEN-DATA.md).

Do not imply Google Maps, PUC, or SLTA endorsement. Keep OSS licence notices for npm dependencies.

## 6. Disclaimers operators must keep visible

1. Not an official utility / government channel  
2. Call **PUC 4678910** / emergency services when safety is at stake  
3. Pins are community-sourced and may be wrong or stale  
4. Utility pins (water/power) expire after 24 hours unless reposted  

## 7. Before sharing with partners or investors

- Point to [VISION.md](./VISION.md) + this index  
- Attach or link `ip/` ownership + strategy  
- Do not paste API keys, residence contacts, or raw audit logs into decks  
- Prefer redacted screenshots in `ip/evidence/`  

## Official Seychelles IP office (reference)

- Registration Division (Intellectual Property Rights), Independence House, Victoria  
- +248 4280900 · regdiv@registry.gov.sc  
- Laws: Industrial Property Act, 2014 · Copyright Act, 2014  

Links and filing detail live in the `ip/` pack — keep those as the living legal workflow.
