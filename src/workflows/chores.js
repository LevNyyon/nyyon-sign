// WORKFLOW chores, every 5 minutes: close what ran out, send the reminder that is due, finish what was signed.
import { notify, tellOwner } from '../tools/notify.js';
import { close } from '../tools/envelope.js';
import { finish } from './finish.js';
import { due } from '../lib/schedule.js';
import { SEAL_TRIES } from '../lib/knowledge.js';
import { iso, now } from '../lib/util.js';

export async function chores(env, t = Date.now()) {
  const each = async (sql, args, f) => { for (const e of (await env.DB.prepare(sql).bind(...args).all()).results) try { await f(e); } catch (x) { console.log('chore failed', e.id, x.stack || x.message); } };
  await each("SELECT * FROM envelopes WHERE status = 'sent' AND expires_at <= ?", [iso(t)], async e => {
    const c = await close(env, e, 'expired'); if (!c) return;
    await notify(env, c, `expired@${c.expires_at.slice(0, 10)}`);
    await tellOwner(env, c, { subject: `Expired: ${c.title}`, heading: 'Not signed in time', paras: [c.opened_at ? 'They opened it but did not sign.' : 'They never opened it.', 'Extend opens the same link again and restarts the reminders.'] });
  });
  await each("SELECT * FROM envelopes WHERE status = 'sent' AND quiet_at IS NULL", [], async e => {
    const { results: n } = await env.DB.prepare("SELECT step, at FROM notices WHERE envelope_id = ? AND channel = 'email'").bind(e.id).all();
    const d = due(e, new Set(n.map(x => x.step)), Math.max(0, ...n.filter(x => x.at).map(x => Date.parse(x.at))), t);
    if (!d) return;
    if (d.drop.length) await env.DB.batch(d.drop.map(k => env.DB.prepare("INSERT OR IGNORE INTO notices (envelope_id, step, channel, at, result) VALUES (?, ?, 'email', '', 'dropped')").bind(e.id, k)));
    await notify(env, e, d.send.key);
  });
  await each("SELECT * FROM envelopes WHERE status = 'signed' AND mailed_at IS NULL AND seal_tries < ? AND signed_at < ?", [SEAL_TRIES, iso(t - 60000)], e => finish(env, e.id));
  await env.DB.prepare('DELETE FROM logins WHERE expires_at < ?').bind(now()).run();
}
