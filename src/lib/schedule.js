// Pure: when things happen. Times are ms since 1970.
import { ASK, DAY, DEADLINE_HOUR, REMINDERS } from './knowledge.js';
const H = 3600000, fmts = {};
const wall = (t, tz) => {
  const f = fmts[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
};
// a wall clock time in a zone, as a real moment (asked twice, so a clock change that day lands right)
const zoned = (g, tz) => { let t = g - (wall(g, tz) - g); return g - (wall(t, tz) - t); };
const off = (w, tz) => { const d = new Date(w), day = d.getUTCDay(); return DAY.israel.includes(tz) ? day === 6 || (day === 5 && d.getUTCHours() >= DAY.fri) : day === 6 || day === 0; };

export const awake = (t, tz) => { const w = wall(t, tz), h = new Date(w).getUTCHours(); return h >= DAY.from && h < DAY.to && !off(w, tz); };
export function deadline(from, days, tz) {
  const d = new Date(wall(from, tz)); d.setUTCDate(d.getUTCDate() + days); d.setUTCHours(DEADLINE_HOUR, 0, 0, 0);
  while (off(d.getTime(), tz)) d.setUTCDate(d.getUTCDate() + 1);
  return zoned(d.getTime(), tz);
}
const ms = v => v ? Date.parse(v) : 0;
// every reminder of this envelope with its time, in order. A deadline that moved starts a fresh round (from_at).
export function plan(e) {
  const from = ms(e.from_at), opened = ms(e.opened_at), end = ms(e.expires_at);
  return REMINDERS.map((r, i) => ({ ...r, i, key: `${r.id}@${(r.before ? e.expires_at : e.from_at).slice(0, 10)}`,
    at: r.after ? from + r.after * H : r.before ? end - r.before * H : opened ? opened + r.opened * H : 0 }))
    .filter(r => r.at > from && r.at < end && !(r.only === 'unopened' && opened)).sort((a, b) => a.at - b.at || a.i - b.i);
}
// what to do now: { send, drop } (keys of the steps that lost their turn), or null
export function due(e, done, lastAt, t) {
  if (e.status !== 'sent' || e.quiet_at || t >= ms(e.expires_at) || !awake(t, e.tz)) return null;
  if (e.asked_at && t - ms(e.asked_at) < ASK.hold * H) return null; // they asked something: a person answers first
  const open = plan(e).filter(r => r.at <= t && !done.has(r.key)), send = open.findLast(r => r.left == null || r.left === daysLeft(e, t));
  if (!send || t - Math.max(lastAt || 0, ms(e.from_at)) < send.gap * H) return null;
  return { send, drop: open.filter(r => r !== send).map(r => r.key) };
}
// the reminders that will really go out if nothing changes, with their real times
export function forecast(e, done, lastAt, t) {
  const out = [], seen = new Set(done); let last = lastAt || 0;
  for (t = Math.ceil(t / (H / 2)) * (H / 2); e.status === 'sent' && !e.quiet_at && t < ms(e.expires_at); t += H / 2) { const d = due(e, seen, last, t); if (d) { [...d.drop, d.send.key].forEach(k => seen.add(k)); last = t; out.push({ ...d.send, at: t }); } }
  return out;
}
export const daysLeft = (e, t) => Math.max(0, Math.round((wall(ms(e.expires_at), e.tz) - (DEADLINE_HOUR * H) - Math.floor(wall(t, e.tz) / (24 * H)) * 24 * H) / (24 * H)));
