// TOOL notify: one message to the client about an envelope, by email. Claimed in `notices` first, so it goes out once.
import { GATEWAYS } from '../gateways/index.js';
import { daysLeft } from '../lib/schedule.js';
import { dateOf, mailWords, say, words } from '../lib/words.js';
import { now } from '../lib/util.js';
import { record } from './record.js';
import { save } from './settings.js';

const claim = async (env, id, step, channel = 'email') => (await env.DB.prepare('INSERT OR IGNORE INTO notices (envelope_id, step, channel, at) VALUES (?, ?, ?, ?)').bind(id, step, channel, now()).run()).meta.changes;
const settle = (env, id, step, result, channel = 'email') => env.DB.prepare('UPDATE notices SET result = ? WHERE envelope_id = ? AND step = ? AND channel = ?').bind(result, id, step, channel).run();
// Google cancels an app password when the account's password changes. The team page then asks for a new one, since no email can
const mail = async (env, m) => { const r = await GATEWAYS.mailer.call(env, m), broken = r.code === 'EAUTH' ? now() : ''; if (!!broken !== !!env.S.mail_broken) await save(env, { mail_broken: broken }); return r; };
const firstOf = s => (s || '').split(' ').find(w => !/\.$/.test(w)); // Dr. Ann Lee: Ann
export const linkOf = (env, e) => `${env.BASE_URL}/s/${e.token}`;

export async function notify(env, e, step, { files = [] } = {}) {
  const co = env.S.company, L = words(e.lang, co), M = L.mail, w = mailWords(e, step, co), url = linkOf(env, e);
  const live = e.status === 'sent', n = daysLeft(e, Date.now()), left = n > 1 ? say(M.days, { n }) : n === 1 ? M.day : M.today;
  const by = JSON.parse(e.provider || '{}').name || co, v = { title: e.title, client: e.client, by, name: firstOf(e.contact) || e.client, date: dateOf(e.expires_at, e) };
  const state = live ? e.opened_at ? 'opened' : 'sent' : e.status === 'signed' ? 'done' : e.status;
  let out = { skipped: 'already sent' };
  if (await claim(env, e.id, step)) {
    out = await mail(env, {
      from: `${by}, ${co}`, to: e.email, dir: L.dir, subject: say(w.s, v), heading: w.h, paras: w.p.map(p => say(p, v)),
      stages: live || state === 'done' ? { names: M.stages, at: state === 'done' ? 4 : e.opened_at ? 2 : 1 } : null,
      facts: [[L.doc, e.title], [L.id, e.id], [M.status, M.st[state]], ...(live ? [[M.due, v.date], [M.left, left]] : [])],
      button: live ? { label: M.button, url } : state === 'done' ? { label: w.b, url } : null,
      links: live && step !== 'request' ? [{ label: M.stop, url: `${url}/quiet` }] : [], foot: M.auto, files });
    await settle(env, e.id, step, out.error || 'ok');
    await record(env, e.id, out.error ? 'mail.failed' : step === 'request' ? 'sent' : live ? 'reminder' : `mail.${step}`, {}, out.error || (step === 'request' ? e.email : step));
  }
  return out;
}

// news for the owner, plain English
export async function tellOwner(env, e, { subject, heading, paras = [], files = [], replyTo }) {
  const r = await mail(env, { from: 'Nyyon Sign', replyTo, to: env.S.owner, subject, heading, paras, facts: [['Client', e.client], ...(e.contact ? [['Signs', `${e.contact}, ${e.email}`]] : []), ['Document', e.title], ['Envelope', e.id]], button: { label: 'Open in Nyyon Sign', url: `${env.BASE_URL}/team?e=${e.id}#${e.id}` }, foot: 'Automated message from Nyyon Sign.', files });
  if (r.error) await record(env, e.id, 'mail.failed', {}, `to owner: ${r.error}`);
  return r;
}
