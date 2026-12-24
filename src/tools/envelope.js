// TOOL envelope: every change of state. Each one is a single guarded UPDATE, so two clicks at once cannot both win.
import { GATEWAYS } from '../gateways/index.js';
import { docKey } from '../gateways/files.js';
import { ASK, LIMITS, OPEN_BLANK } from '../lib/knowledge.js';
import { deadline } from '../lib/schedule.js';
import { cut, isEmail, iso, isTz, need, newId, now, rand, sha } from '../lib/util.js';
import { getEnvelope, record } from './record.js';
import { freezePdf } from './freeze_pdf.js';
import { LANGS } from '../lib/words.js';

const move = async (env, id, from, set, ...v) => (await env.DB.prepare(`UPDATE envelopes SET ${set} WHERE id = ? AND status IN (${from.map(s => `'${s}'`).join(',')})`).bind(...v, id).run()).meta.changes;

export async function create(env, b) {
  const docs = Array.isArray(b.docs) ? b.docs : [], email = cut(b.email, 200).toLowerCase();
  need(cut(b.title, 150) && cut(b.client, 150), 'title and client are needed');
  need(isEmail(email), 'one valid client email is needed');
  need(cut(b.contact, 120), 'the name of the person who signs is needed');
  need(docs.length && docs.length <= LIMITS.docs && docs.every(d => d?.pdf), `documents: 1 to ${LIMITS.docs}, each a PDF`);
  const lang = LANGS.some(([k]) => k === b.lang) ? b.lang : env.S.lang, tz = isTz(b.tz) ? b.tz : env.S.tz, days = Math.min(90, Math.max(1, Math.round(+b.days) || env.S.days)), id = newId();
  const list = [];
  for (const [n, d] of docs.entries()) list.push({ title: cut(d.title, 150), ...await freezePdf(env, docKey(id, n), docKey(id, n, 'txt'), d, { lang, client: cut(b.client, 150) }) });
  await env.DB.prepare('INSERT INTO envelopes (id, token, title, client, contact, email, lang, tz, days, docs, sha, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, rand(32), cut(b.title, 150), cut(b.client, 150), cut(b.contact, 120), email, lang, tz, days, JSON.stringify(list), list.length > 1 ? await sha(list.map(d => d.sha).join('\n')) : list[0].sha, now()).run();
  await record(env, id, 'created');
  return getEnvelope(env, id);
}

// signs for the company with this person's saved signature and opens the client's link
export async function open(env, e, by, trace) {
  need(env.S.mail_pass, 'Connect your email in the settings first.');
  for (const n of JSON.parse(e.docs).keys()) {
    const hit = (await GATEWAYS.files.text(env, docKey(e.id, n, 'txt'))).replace(/\s+/g, ' ').match(OPEN_BLANK)?.[0];
    need(!hit, `The document still says "${hit}". Fix it and upload it again.`);
  }
  const p = await env.DB.prepare('SELECT * FROM people WHERE email = ?').bind(by).first();
  need(p, 'Save your signature in the settings first.');
  const at = now(), provider = { name: p.name, title: p.title, email: p.email, signature: p.signature, at, ip: trace.ip, country: trace.country, agent: trace.agent };
  need(await move(env, e.id, ['draft'], "status = 'sent', sent_at = ?, from_at = ?, expires_at = ?, provider = ?", at, at, iso(deadline(Date.parse(at), e.days, e.tz)), JSON.stringify(provider)), 'This one was already sent.');
  await record(env, e.id, 'provider', trace, p.name, at);
  return getEnvelope(env, e.id);
}
export const undoOpen = (env, e) => env.DB.batch([env.DB.prepare("UPDATE envelopes SET status = 'draft', sent_at = NULL, from_at = NULL, expires_at = NULL, provider = NULL WHERE id = ? AND status = 'sent'").bind(e.id), env.DB.prepare('DELETE FROM notices WHERE envelope_id = ?').bind(e.id)]);

export async function sign(env, e, b, trace) {
  const at = now(), signer = { name: cut(b.name, 120), title: cut(b.title, 120), email: e.email, signature: b.signature, how: b.how === 'type' ? 'type' : 'draw', at, ...trace };
  const ok = (await env.DB.prepare("UPDATE envelopes SET status = 'signed', signed_at = ?1, closed_at = ?1, opened_at = COALESCE(opened_at, ?1), signer = ?2 WHERE id = ?3 AND status = 'sent' AND expires_at > ?1 AND sha = ?4").bind(at, JSON.stringify(signer), e.id, String(b.sha)).run()).meta.changes;
  if (!ok) return null;
  await record(env, e.id, 'agreed', trace, '', at);
  await record(env, e.id, 'client', trace, signer.name, at);
  return getEnvelope(env, e.id);
}
export async function opened(env, e, trace) {
  const first = (await env.DB.prepare("UPDATE envelopes SET opened_at = ? WHERE id = ? AND status = 'sent' AND opened_at IS NULL").bind(now(), e.id).run()).meta.changes;
  if (first) await record(env, e.id, 'opened', trace);
  return first;
}
// the team moves a field on a draft. The document itself is not touched
export async function place(env, e, n, i, x, y) {
  const docs = JSON.parse(e.docs), f = docs[n]?.fields?.[i], z = f && docs[n].pages[f.page];
  need(f && Number.isFinite(x) && Number.isFinite(y), 'No such field.');
  Object.assign(f, { x: Math.min(z[0] - f.w, Math.max(0, x)), y: Math.min(z[1] - f.h, Math.max(0, y)) });
  need(await move(env, e.id, ['draft'], 'docs = ?', JSON.stringify(docs)), 'Only a draft can be changed.');
}
export async function close(env, e, to, trace = {}, detail = '') {
  const from = to === 'canceled' ? ['draft', 'sent'] : ['sent'];
  if (!await move(env, e.id, from, 'status = ?, closed_at = ?', to, now())) return null;
  await record(env, e.id, to, trace, detail);
  return getEnvelope(env, e.id);
}
// a question or a change the client asks for. It does not close anything, the reminders hold for a day
export async function ask(env, e, text, trace) {
  const n = (await env.DB.prepare("SELECT count(*) n FROM events WHERE envelope_id = ? AND kind = 'asked'").bind(e.id).first()).n;
  if (!text || n >= ASK.max || !await move(env, e.id, ['sent'], 'asked_at = ?', now())) return false;
  await record(env, e.id, 'asked', trace, text);
  return true;
}
export async function quiet(env, e, trace) { if (await move(env, e.id, ['sent'], 'quiet_at = COALESCE(quiet_at, ?)', now()) && !e.quiet_at) { await record(env, e.id, 'quiet', trace); return true; } return false; }
export async function extend(env, e, days, trace) {
  const from = Math.max(Date.now(), Date.parse(e.expires_at));
  need(await move(env, e.id, ['sent', 'expired'], "status = 'sent', closed_at = NULL, quiet_at = NULL, from_at = ?, expires_at = ?", now(), iso(deadline(from, days, e.tz))), 'Only a sent or expired one can be extended.');
  await record(env, e.id, 'extended', trace, `${days} days`);
  return getEnvelope(env, e.id);
}
