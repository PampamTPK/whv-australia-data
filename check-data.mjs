// Validates www/data.json before it is committed. Run: node scripts/check-data.mjs
import { readFileSync } from 'node:fs';
const errs = [];
let d;
try { d = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8')); }
catch (e) { console.error('data.json is not valid JSON:', e.message); process.exit(1); }
const iso = /^\d{4}-\d{2}-\d{2}$/;
const need = (cond, msg) => { if (!cond) errs.push(msg); };
need(d.schema === 1, 'schema must be 1');
for (const k of ['meta', 'alerts', 'money', 'visa', 'areas', 'workTypes', 'cities', 'certs', 'jobs', 'phases', 'links']) need(k in d, `missing top-level key: ${k}`);
need(iso.test(d.meta?.updated), 'meta.updated must be YYYY-MM-DD');
need(Array.isArray(d.meta?.changelog) && d.meta.changelog.length, 'meta.changelog must be a non-empty array');
if (d.meta?.changelog?.length) {
  need(d.meta.changelog[0].date === d.meta.updated, 'newest changelog entry (first) must have date == meta.updated');
  d.meta.changelog.forEach((c, i) => { need(iso.test(c.date), `changelog[${i}].date bad`); need(Array.isArray(c.items) && c.items.length, `changelog[${i}].items empty`); });
}
const m = d.money || {};
for (const [k, v] of Object.entries({ audThb: m.audThb, 'minWage.hourly': m.minWage?.hourly, 'minWage.casualHourly': m.minWage?.casualHourly, 'tax.whmRate': m.tax?.whmRate, 'tax.whmUpTo': m.tax?.whmUpTo, 'super.rate': m.super?.rate, 'dasp.whmRate': m.dasp?.whmRate })) need(typeof v === 'number' && v > 0, `money.${k} must be a positive number`);
need(m.audThb > 10 && m.audThb < 40, 'money.audThb looks wrong');
need(iso.test(m.audThbDate), 'money.audThbDate bad');
const v = d.visa || {};
for (const k of ['daysTransitional', 'daysNew']) need(Number.isInteger(v.second?.[k]), `visa.second.${k} must be integer`);
need(Number.isInteger(v.third?.days), 'visa.third.days must be integer');
need(iso.test(v.second?.transitionalLodgeBy) && iso.test(v.second?.newFrom), 'visa.second dates bad');
const rangeOk = (s) => s === 'all' || String(s).split(/[,;]/).every((x) => /^\s*\d{3,4}(-\d{3,4})?\s*$/.test(x));
for (const kind of ['northern', 'regional', 'remote']) for (const [st, val] of Object.entries(d.areas?.[kind] || {})) if (st !== 'label') need(rangeOk(val), `areas.${kind}.${st} has a bad postcode list`);
need(rangeOk(d.areas?.hospitalityExtra), 'areas.hospitalityExtra bad');
const areaKeys = new Set(['northern', 'regional', 'remote', 'hospitalityExtra']);
const wtIds = new Set();
for (const w of d.workTypes || []) { wtIds.add(w.id); (w.areas || []).forEach((a) => need(areaKeys.has(a), `workType ${w.id}: unknown area ${a}`)); }
for (const id of ['hospitality', 'cultivation', 'construction', 'other']) need(wtIds.has(id), `workTypes must keep id "${id}" (saved shifts use it)`);
for (const [id, c] of Object.entries(d.certs || {})) {
  need(c.name && c.th && c.whereNote, `cert ${id}: name/th/whereNote required`);
  need(['th', 'au', 'both'].includes(c.where), `cert ${id}: where must be th|au|both`);
  if (c.link) need(/^https:\/\//.test(c.link), `cert ${id}: link must be https`);
  (c.how || []).forEach((h, i) => { need(['online', 'onsite', 'virtual'].includes(h.mode), `cert ${id}: how[${i}].mode must be online|onsite|virtual`); need(['th', 'au'].includes(h.where), `cert ${id}: how[${i}].where must be th|au`); need(h.text, `cert ${id}: how[${i}].text required`); });
}
for (const j of d.jobs || []) {
  for (const c of [...(j.required || []), ...(j.recommended || [])]) need(d.certs?.[c], `job ${j.id}: unknown cert ${c}`);
  need(j.name && j.summary && j.icon, `job ${j.id}: name/summary/icon required`);
}
for (const p of d.phases || []) { const ids = new Set(); for (const i of p.items) { need(!ids.has(i.id), `phase ${p.id}: duplicate item id ${i.id}`); ids.add(i.id); } }
for (const a of d.alerts || []) { need(a.id && a.title && a.body, 'alert needs id/title/body'); need(['important', 'info'].includes(a.level), `alert ${a.id}: level must be important|info`); }
const urls = JSON.stringify(d).match(/"(url|link|sourceUrl)":\s*"([^"]*)"/g) || [];
for (const u of urls) { const x = u.split(/:\s*"/)[1].slice(0, -1); if (x) need(/^(https:\/\/|tel:)/.test(x), `non-https link: ${x}`); }
if (errs.length) { console.error(`data.json has ${errs.length} problem(s):\n- ` + errs.join('\n- ')); process.exit(1); }
console.log(`data.json OK (updated ${d.meta.updated}, ${Object.keys(d.certs).length} certs, ${d.jobs.length} jobs)`);
