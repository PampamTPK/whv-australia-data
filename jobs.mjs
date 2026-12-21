// Validates jobs.json and removes expired listings.
// Run: node jobs.mjs            (validate only)
//      node jobs.mjs --prune    (also delete listings older than maxAgeDays, then save)
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('./jobs.json', import.meta.url);
const j = JSON.parse(readFileSync(file, 'utf8'));
const d = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const iso = /^\d{4}-\d{2}-\d{2}$/;
const today = new Date().toISOString().slice(0, 10);
const age = (s) => Math.floor((Date.parse(today) - Date.parse(s)) / 86400000);
// Helper: node jobs.mjs --eligible <postcode> <workTypeId>  -> prints whether that work counts for 462 specified work
function parse(str) { return str === 'all' ? [] : String(str).split(/[,;]/).map((x) => x.trim().split('-').map(Number)).map(([a, b]) => [a, b || a]); }
function stateOf(n) { if (n === 2899) return 'NF'; if (n >= 800 && n <= 999) return 'NT'; if ((n >= 2600 && n <= 2618) || (n >= 2900 && n <= 2920)) return 'ACT'; return { 1: 'NSW', 2: 'NSW', 3: 'VIC', 4: 'QLD', 5: 'SA', 6: 'WA', 7: 'TAS' }[Math.floor(n / 1000)] || ''; }
function eligible(pc, wt) {
  const n = Number(pc); const st = stateOf(n); const has = new Set();
  for (const kind of ['northern', 'regional', 'remote']) for (const [k, v] of Object.entries(d.areas[kind])) { if (k === 'label') continue; if (v === 'all' ? k === st : parse(v).some(([a, b]) => n >= a && n <= b)) has.add(kind); }
  if (parse(d.areas.hospitalityExtra).some(([a, b]) => n >= a && n <= b)) has.add('hospitalityExtra');
  const w = d.workTypes.find((x) => x.id === wt); return !!w && w.areas.some((a) => has.has(a));
}
const ei = process.argv.indexOf('--eligible');
if (ei > 0) { console.log(eligible(process.argv[ei + 1], process.argv[ei + 2]) ? 'true' : 'false'); process.exit(0); }
const errs = [];
const need = (c, m) => { if (!c) errs.push(m); };
need(j.schema === 1, 'schema must be 1');
need(iso.test(j.updated), 'updated must be YYYY-MM-DD');
need(Number.isInteger(j.maxAgeDays) && j.maxAgeDays > 0, 'maxAgeDays must be a positive integer');
need(Array.isArray(j.items), 'items must be an array');
const goals = new Set(d.jobs.map((x) => x.id));
const empIds = new Set();
for (const [n, e] of (j.employers || []).entries()) {
  const tag = `employers[${n}] (${e.name || '?'})`;
  for (const k of ['id', 'name', 'whv', 'whvNote', 'careers', 'lastChecked']) need(e[k], `${tag}: missing ${k}`);
  need(['yes', 'sometimes', '12m', 'unknown', 'no'].includes(e.whv), `${tag}: whv must be yes|sometimes|12m|unknown|no`);
  need(/^https:\/\//.test(e.careers || ''), `${tag}: careers must be https`);
  need(iso.test(e.lastChecked || ''), `${tag}: lastChecked must be YYYY-MM-DD`);
  (e.needs || []).forEach((c) => need(d.certs[c], `${tag}: unknown cert ${c}`));
  need(Array.isArray(e.goals) && e.goals.length && e.goals.every((g) => goals.has(g)), `${tag}: goals must list job ids from data.json`);
  if (e.workType) need(d.workTypes.some((w) => w.id === e.workType), `${tag}: unknown workType ${e.workType}`);
  (e.sites || []).forEach((st, i) => { need(st.name, `${tag}: sites[${i}] needs name`); if (st.postcode) need(/^\d{4}$/.test(st.postcode), `${tag}: sites[${i}] postcode must be 4 digits`); else need(st.count === false || st.count === true, `${tag}: sites[${i}] without postcode needs count true/false`); });
  need(!empIds.has(e.id), `${tag}: duplicate id`); empIds.add(e.id);
}
const seen = new Set();
for (const [n, it] of (j.items || []).entries()) {
  const tag = `items[${n}] (${it.title || '?'})`;
  for (const k of ['id', 'goal', 'title', 'company', 'location', 'url', 'source', 'firstSeen']) need(it[k], `${tag}: missing ${k}`);
  need(goals.has(it.goal), `${tag}: goal "${it.goal}" is not a job id in data.json`);
  need(/^https:\/\//.test(it.url || ''), `${tag}: url must be https`);
  need(iso.test(it.firstSeen || ''), `${tag}: firstSeen must be YYYY-MM-DD`);
  if (it.posted) need(iso.test(it.posted), `${tag}: posted must be YYYY-MM-DD`);
  need(['yes', 'no', 'unknown'].includes(it.whv), `${tag}: whv must be yes|no|unknown`);
  need(it.count2nd === true || it.count2nd === false || it.count2nd === null, `${tag}: count2nd must be true|false|null`);
  if (it.employer) need(empIds.has(it.employer), `${tag}: employer "${it.employer}" not in employers`);
  need(!seen.has(it.url), `${tag}: duplicate url`); seen.add(it.url);
  need(!seen.has('id:' + it.id), `${tag}: duplicate id`); seen.add('id:' + it.id);
}
if (process.argv.includes('--prune')) {
  const before = j.items.length;
  j.items = j.items.filter((it) => age(it.posted || it.firstSeen) <= j.maxAgeDays && it.whv !== 'no');
  j.items.sort((a, b) => (b.posted || b.firstSeen).localeCompare(a.posted || a.firstSeen));
  writeFileSync(file, JSON.stringify(j, null, 2) + '\n');
  console.log(`pruned ${before - j.items.length} expired/ineligible listing(s)`);
}
if (errs.length) { console.error(`jobs.json has ${errs.length} problem(s):\n- ` + errs.join('\n- ')); process.exit(1); }
console.log(`jobs.json OK (${j.items.length} listings)`);
