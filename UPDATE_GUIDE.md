# คู่มืออัปเดตข้อมูลรายสัปดาห์ (สำหรับ Claude)

This repo (PampamTPK/whv-australia-data, public) holds only the reference data for the owner's Android app WHV Australia (app code is in the private repo PampamTPK/whv-australia). The weekly job edits **only `data.json`**, validates, commits and pushes to `main`.
The app downloads data.json from raw.githubusercontent.com every time it opens, so a push is all that is needed.
All user-facing text in data.json is Thai. The owner is a Thai woman on (or about to start) a first Work and Holiday (subclass 462) visa,
targeting FIFO hospitality and barista work, likely starting in Perth or Sydney.

## Steps
1. `git pull`, read `data.json`.
2. Check each item below against the **official source**. Only change a value when an official page shows it changed.
   Never guess. If a source can't be reached or is unclear, leave the value and add a changelog item saying what could not be verified.
3. Update `money.audThb` + `money.audThbDate` every week (mid-market rate, e.g. Wise/XE, round to 1 decimal).
4. If anything changed: edit the value, add a Thai bullet to a new `meta.changelog` entry **at the top** with today's date
   (say what changed and the source name), and set `meta.updated` to today.
   If nothing changed except the exchange rate: still bump `meta.updated` and add one changelog item like
   "ตรวจแล้ว ไม่มีกฎเปลี่ยน (อัปเดตอัตราแลกเปลี่ยน)". Keep at most ~20 changelog entries (drop the oldest).
5. For a big change the owner must act on (deadline, new requirement), add or edit an item in `alerts` with `level: "important"` and a **new id** (so it shows again).
   Remove alerts that are no longer true.
6. Run `node check-data.mjs` — it must print OK. Then commit `data.json` only:
   `git commit -m "data: weekly check YYYY-MM-DD"` and push to `main`.

## What to check (source)
| Area in data.json | Official source |
|---|---|
| `visa.*`, `alerts` (invitation process, 88/120/179 days, dates, places) | immi.homeaffairs.gov.au – Work and Holiday 462 pages, "Changes to WHM visa application rules", WHM latest news |
| `areas.*`, `workTypes` (specified work kinds & postcodes for 462) | legislation.gov.au – Migration (Specified work and areas for subclass 462 visas) Instrument (LIN 22/013), latest compilation; Home Affairs specified-462-work page. Note new flood/bushfire areas in `areas.notes` |
| `visa.employerLimit` | Home Affairs 6-month work limitation (462) page |
| `money.minWage` | fairwork.gov.au minimum wages (changes 1 July each year) |
| `money.tax` | ato.gov.au tax rates – working holiday makers |
| `money.super`, `money.dasp` | ato.gov.au super guarantee / DASP pages |
| `certs.white_card` (online vs face-to-face by state) | state regulators (WorkSafe WA, SafeWork NSW, etc.) / Safe Work Australia |
| `certs.rsa`, `certs.rsa_nsw` | WA Racing Gaming & Liquor, Liquor & Gaming NSW |
| `certs.driver` (overseas licence rules, esp. WA and NSW) | transport.wa.gov.au, nsw.gov.au, austroads.gov.au |
| `certs.usi` | usi.gov.au international students |
| `certs.police` | afp.gov.au national police checks |

## Where to study / sit tests (`certs.*.how`, `certs.*.official`)
Each cert lists ways to do it: `mode` online|onsite|virtual, `where` th|au (can be done from Thailand or only in Australia), `text` (Thai), optional `link`. Re-check these against the official registers (L&GNSW provider finder, WA RGL RTO list, QLD OLGR, WorkSafe WA, St John, Red Cross, AFP). Update prices/rules only from those pages. Name a provider only if it appears on an official list or its own page confirms it delivers the unit.

## Rules
- Do not rename or delete existing ids in `workTypes`, `certs`, `jobs`, `phases[].items` (saved user data refers to them). Add new ones instead.
- Keep `schema: 1`. Links must be https.
- No personal data goes in this repo.
- Do not change anything except data.json in the weekly job. If an app change seems needed, write it in the run summary for the owner instead.
