# Job listings run (for Claude)

Goal: keep `jobs.json` filled with **real, currently open** job ads that match the owner's goals, so her Android app (WHV Australia) can show them.
She is a Thai woman on a first Work and Holiday (subclass 462) visa (still in Thailand until she flies; she may arrive any time before Dec 2027).
The same file also feeds the public Play Store edition, whose users pick any job goal. Goals and cities are in `jobs.json → search` (goal ids match `data.json → jobs[].id`). Search **every** goal in `search.goals`; give the owner's `search.priorityGoals` (`fifo_hosp` = FIFO hospitality at mine villages, `barista`) the most ads.

## Two parts of jobs.json
- `employers` = long-term list of companies that hire often (never pruned). The owner uses it to prepare months ahead (licences, certs, timing).
  Update it every run: refresh `whvNote`/`needs`/`bases` from ads you open, set `lastChecked`, and ADD a company when you have seen it hiring
  hospitality roles that fit her goals more than once. `whv`: "yes" = an ad/official page says WHV accepted; "sometimes" = some ads yes, others need unrestricted rights;
  "12m" = needs 12 months of work rights left; "unknown"; "no" = consistently citizen/PR/unrestricted only. Only write what ads or official pages show.
- `items` = individual live ads (pruned after 21 days). Set `employer` to the matching employers id when there is one.
  Each employer has `goals` (job ids from data.json it hires for: fifo_hosp, barista, hosp_city, housekeeping, farm, construction — not only FIFO) and `workType` (data.json workTypes id used to judge its sites, e.g. hospitality, cultivation, construction).
  When the owner's goals include non-FIFO jobs, also look for frequent employers in those fields.
  Each employer has `sites`: camps/villages/workplaces it hires for, as `{name, postcode}` (postcode of the site itself, never the fly-out city). Add sites you see in ads.
  If an ad or the company states a site doesn't count, add `{name, postcode: null, count: false, note}`. The app works out per-site "counts for 2nd-year visa".
  Prefer ads that accept WHV, especially in QLD and NT (see `search.priority`). Fresh ads matter: she wants to apply quickly, so always check for ads posted in the last few days.

## Steps
1. `git pull`. Read `jobs.json`, `data.json` (jobs, certs, areas) and this guide.
2. Remove listings that are closed: for existing items older than ~7 days, re-open the URL if practical; if the page says closed/expired/no longer available or 404s, delete the item.
3. Search for new ads (WebSearch, then open each ad with WebFetch or the cloud browser to confirm it is live and read the details). Good sources:
   - Seek (seek.com.au), Indeed (au.indeed.com), Jora, Workforce Australia, Backpacker Job Board, Employment Hero jobs
   - FIFO camp operators' own career sites: Compass Group / ESS (careers.compass-group.com.au), Sodexo, Civeo, Aurenne, ISS, Spotless/Downer, Morris Group
   Search terms: "FIFO utility", "FIFO hospitality all-rounder", "mine site housekeeper", "village attendant", "kitchen hand FIFO", "barista" + city, "barista working holiday".
   Do not log in anywhere, do not submit applications, and open only a modest number of pages per run (be polite to sites).
4. Add each matching, live ad as an item. Runs are **daily**: aim for 15–30 new ads per run — at least 5 for the priority goals, and spread the rest so that every goal in `search.goals` gets ads over the week (1–3 per goal per run where available). Skip duplicates of ads already in `items` (same URL or same title+company+location). Quality still matters: every ad must be real and open. Skip ads that require Australian citizenship / permanent residency / "unrestricted" or "full" working rights with no WHV option, sponsorship, or a trade qualification she doesn't have (e.g. Cert III cook) — do not add those at all.
5. `node jobs.mjs --prune` (removes listings older than `maxAgeDays` = 21 days by `posted`, or by `firstSeen` if no posted date), then it validates. Set `updated` to today. Commit `jobs.json` only (items + employers): `git commit -m "jobs: YYYY-MM-DD"` and push to `main`.
6. Finish with a short Thai summary (put any ad posted in the last 3 days that accepts WHV at the top, marked ด่วน): how many added/removed, and 2–3 standout ads (title, company, city, why it fits) with links.

## Item format
```json
{
  "id": "seek-12345678",            // source + the ad's own id, or source + short slug; unique
  "goal": "fifo_hosp",              // one of data.json jobs ids
  "employer": "sodexo",             // optional: id from employers
  "title": "FIFO Utility All-rounder",
  "company": "Compass Group (ESS)",
  "location": "Pilbara WA (fly out Perth)",
  "state": "WA",
  "postcode": "6753",               // postcode of the WORK SITE (mine village/cafe), not the fly-out city. If the ad names the site or town (e.g. Newman, Roy Hill, Karratha), look up that town's postcode. Omit only if the ad gives no location beyond the fly-out city.
  "workType": "hospitality",        // optional: data.json workTypes id if different from the goal's usual type
  "url": "https://...",             // the ad itself, https
  "source": "Compass careers",
  "posted": "2026-12-18",           // from the ad ("3d ago" -> convert); omit if unknown
  "firstSeen": "2026-12-20",        // the day you first added it; KEEP the original value on later runs
  "pay": "$42/hr casual",           // as written in the ad, optional
  "roster": "14/7",                 // optional
  "whv": "unknown",                 // "yes" = ad says WHV/backpackers welcome; "unknown" = not stated
  "count2nd": null,                 // true/false from: node jobs.mjs --eligible <postcode> hospitality ; null if no postcode
  "needs": ["rsa", "white_card", "driver", "police", "medical"],   // cert ids from data.json the ad asks for
  "note": "ภาษาไทยสั้นๆ: จุดเด่น/ข้อควรระวัง เช่น ต้องมีใบขับขี่ WA"
}
```

## 2nd-year visa days
The app works out "counts for 2nd-year visa" itself from `postcode` + type of work, so getting the work-site postcode right matters most. Also set `count2nd` with `node jobs.mjs --eligible <postcode> <workType>`. If the ad only says "various WA sites" leave postcode out and count2nd null (the app shows "ยังไม่รู้").

## Rules
- Never invent or guess an ad, a URL, a date, pay or requirements. Only what the opened ad shows.
- Edit only `jobs.json` in this run (not data.json, not app code).
- No personal data about the owner goes in this repo.
