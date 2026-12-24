// TOOL login: who is asking, and the one-time links and sessions behind it. Only hashes are kept.
import { now, rand, sha } from '../lib/util.js';
const COOKIE = '__Host-sign', DAYS = 60;
export async function who(req, env) {
  const c = (req.headers.get('cookie') || '').match(new RegExp(`${COOKIE}=([\\w-]+)`))?.[1];
  const s = c && await env.DB.prepare("SELECT email FROM logins WHERE hash = ? AND kind = 'session' AND expires_at > ?").bind(await sha(c), now()).first();
  return s && env.S.team.includes(s.email) ? s.email : null;
}
async function keep(env, kind, email, ms) { const t = rand(32); await env.DB.prepare('INSERT INTO logins (hash, kind, email, expires_at) VALUES (?, ?, ?, ?)').bind(await sha(t), kind, email, new Date(Date.now() + ms).toISOString()).run(); return t; }
export const session = async (env, email) => ({ 'set-cookie': `${COOKIE}=${await keep(env, 'session', email, DAYS * 864e5)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}` });
// a link by email, at most five open ones for one address. null: not on the team, or too many
export async function link(env, email) {
  const n = await env.DB.prepare("SELECT count(*) n FROM logins WHERE kind = 'link' AND email = ? AND expires_at > ?").bind(email, now()).first();
  return env.S.team.includes(email) && n.n < 5 ? `${env.BASE_URL}/team/in?t=${await keep(env, 'link', email, 30 * 60000)}` : null;
}
export const redeem = async (env, t) => (await env.DB.prepare("DELETE FROM logins WHERE hash = ? AND kind = 'link' AND expires_at > ? RETURNING email").bind(await sha(String(t || '')), now()).first())?.email;
// the install's own key: the command line, and the first login
export const isKey = async (env, k) => !!env.KEY && !!k && await sha(String(k)) === await sha(env.KEY);
