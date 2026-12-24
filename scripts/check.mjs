// npm run check: the reminder clock, run minute by minute over whole envelopes, and the words.
import assert from 'node:assert/strict';
import { awake, daysLeft, deadline, due, plan } from '../src/lib/schedule.js';
import { LANGS, mailWords, say, words } from '../src/lib/words.js';
import { findFields } from '../public/fields.js';
import { REMINDERS } from '../src/lib/knowledge.js';
import { lock, unlock } from '../src/lib/util.js';
const M = 60000, iso = t => new Date(t).toISOString(), il = 'Asia/Jerusalem', ny = 'America/New_York';
function run(start, tz, { days = 14, openAt, quietAt } = {}) {
  const s = Date.parse(start), e = { status: 'sent', tz, lang: 'en', sent_at: iso(s), from_at: iso(s), expires_at: iso(deadline(s, days, tz)) }, done = new Set(), out = []; let last = s;
  for (let t = s; t < Date.parse(e.expires_at); t += 5 * M) {
    if (openAt && t >= s + openAt * M) e.opened_at = iso(s + openAt * M);
    if (quietAt && t >= s + quietAt * M) e.quiet_at = iso(t);
    const d = due(e, done, last, t); if (!d) continue;
    d.drop.forEach(k => done.add(k)); assert(!done.has(d.send.key)); done.add(d.send.key);
    assert(awake(t, tz), 'only in working hours'); assert(t - last >= 2 * 60 * M, 'never a burst'); last = t; out.push({ id: d.send.id, t, left: daysLeft(e, t) });
  }
  return { e, out, ids: out.map(o => o.id) };
}
for (const [start, tz] of [['2026-12-23T09:00:00Z', il], ['2026-12-24T18:30:00Z', il], ['2026-12-25T15:00:00Z', ny], ['2027-03-10T15:00:00Z', ny], ['2027-03-22T10:00:00Z', il]]) for (const openAt of [0, 30, 4000]) {
  const r = run(start, tz, { openAt }); console.log(start, tz, openAt ? `opened after ${openAt} min` : 'never opened', '->', r.out.length, r.ids.join(' '));
  assert(r.out.length >= 8, 'plenty of reminders'); assert(r.ids.at(-1) === 'b4', 'ends with the last call'); assert.equal(r.out.at(-1).left, 0);
  if (!openAt) assert(!r.ids.includes('open')); if (openAt === 30) assert(r.ids.includes('open') && !r.ids.includes('h4')); // opened on a weekend: the daily one speaks instead
  const end = new Date(r.e.expires_at).toLocaleString('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }); assert(/20/.test(end) && !/Sat/.test(end) && !(tz === il && /Fri/.test(end)), end);
}
assert.equal(run('2026-12-23T09:00:00Z', il, { quietAt: 1 }).out.length, 0, 'quiet means quiet');
assert.equal(due({ ...run('2026-12-23T09:00:00Z', il).e, status: 'signed' }, new Set(), 0, Date.parse('2026-12-24T10:00:00Z')), null, 'signed means silence');
// both languages have the same words, every step has a text, nothing is left unfilled, no long dashes
// a week and five days: plenty of reminders in them too, and "two days left" is said two days ahead, "one day" one day ahead
for (const [start, tz] of [['2026-12-24T10:30:00Z', il], ['2026-12-28T15:00:00Z', ny], ['2027-01-05T09:00:00Z', il], ['2027-01-08T19:00:00Z', ny]]) for (const openAt of [0, 30]) for (const days of [5, 7]) {
  const r = run(start, tz, { days, openAt }); console.log(start, tz, `${days} days ->`, r.out.length, r.out.map(o => `${o.id}(${o.left})`).join(' '));
  assert(r.out.length >= 4); assert.equal(r.ids.at(-1), 'b4'); for (const o of r.out) { if (o.id === 'b48') assert.equal(o.left, 2); if (o.id === 'b24') assert.equal(o.left, 1); }
}
{ const e = { ...run('2027-01-05T09:00:00Z', il, { days: 5 }).e, asked_at: '2027-01-06T08:00:00Z' }, at = h => due(e, new Set(), 0, Date.parse('2027-01-06T08:00:00Z') + h * 60 * M); assert(!at(1) && !at(23), 'a question holds the reminders'); assert(at(25), 'for a day'); }
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]).sort();
for (const [lang] of LANGS) {
  assert.deepEqual(keys(words('en')), keys(words(lang)), `${lang} has every word`); assert(!JSON.stringify(words(lang, 'A "B" $& Ltd')).includes('{co}'));
  assert(!/[\u2013\u2014]/.test(JSON.stringify(words(lang)))); for (const opened_at of [null, 'x']) for (const id of ['request', 'manual:1', 'done', 'expired@1', 'canceled', ...REMINDERS.map(r => `${r.id}@1`)]) { const w = mailWords({ lang, opened_at }, id); assert(w?.s && w.h && w.p.length, id); assert(!/[{}]/.test(say([w.s, w.h, ...w.p].join(' '), { title: 1, client: 1, date: 1, name: 1, by: 1 }))); } }
// signature lines: two layouts, our own name as the heading, and none
const pg = items => [{ width: 612, height: 792, items: items.map(([x, y, w, s]) => ({ x, y, w, s })) }];
const two = findFields(pg([[68, 677, 98, 'Contractor: Acme LLC'], [68, 636, 35, 'Signature'], [68, 606, 42, 'Print Name'], [328, 677, 161, 'Company: Client Inc'], [328, 636, 35, 'Signature'], [328, 606, 42, 'Print Name'], [68, 700, 400, 'is made as of __________ (the date)']])).fields.map(f => f.f);
assert.deepEqual(two, ['provider_signature', 'provider_name', 'client_signature', 'client_name', 'effective_date']);
assert.deepEqual(findFields(pg([[50, 596, 60, 'The Provider'], [50, 547, 44, 'Signature:'], [50, 522, 29, 'Name:'], [50, 444, 47, 'The Client'], [50, 419, 44, 'Signature:'], [50, 393, 29, 'Name:']])).fields.map(f => [f.f, f.x > 100]), [['provider_signature', true], ['provider_name', true], ['client_signature', true], ['client_name', true]]);
assert.equal(findFields(pg([[68, 209, 90, '[Signature page to follow]'], [68, 100, 90, 'One signature']])).fields.length, 0);
{ const s = findFields(pg([[68, 660, 98, 'Contractor: Acme LLC'], [68, 625, 35, 'Signature'], [328, 660, 161, 'Company: X'], [328, 625, 35, 'Signature']])).fields; assert(s.length === 2 && s.every(f => f.y + f.h < 658 && f.h >= 16), 'a signature stays under the heading'); }
// a block headed with our own name is ours, wherever it stands
assert.deepEqual(findFields(pg([[68, 660, 98, 'Client: Bolt Inc'], [68, 625, 35, 'Signature'], [328, 660, 98, 'Acme LLC'], [328, 625, 35, 'Signature']]), 'ACME LLC').fields.map(f => f.f), ['client_signature', 'provider_signature']);
// the mailbox password comes back only with the right key
{ const box = await lock('k1', 'pass word'); assert(!box.includes('pass')); assert.equal(await unlock('k1', box), 'pass word'); await assert.rejects(unlock('k2', box)); }
console.log('check ok');
