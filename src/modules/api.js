// MODULE api: for scripts/sign.mjs and anything else of yours that makes documents. It takes the install's key and signs as the owner.
import { create } from '../tools/envelope.js';
import { act } from '../workflows/desk.js';
import { isKey } from '../tools/login.js';
import { traceOf } from '../tools/record.js';
const pub = (env, e) => ({ id: e.id, status: e.status, title: e.title, client: e.client, email: e.email, sent_at: e.sent_at, opened_at: e.opened_at, signed_at: e.signed_at, expires_at: e.expires_at, preview: `${env.BASE_URL}/s/${e.token}` });
export default { slug: 'api', async handle(req, env, ctx, url) {
  const m = url.pathname.match(/^\/api\/envelopes(?:\/(NS-\w{4}-\w{4})\/(\w+))?$/);
  if (!m) return null;
  if (!await isKey(env, (req.headers.get('authorization') || '').replace(/^Bearer /, ''))) return Response.json({ msg: 'Wrong key.' }, { status: 401 });
  if (!m[1]) return req.method === 'POST' ? Response.json(pub(env, await create(env, await req.json()))) : Response.json((await env.DB.prepare('SELECT * FROM envelopes ORDER BY created_at DESC LIMIT 50').all()).results.map(e => pub(env, e)));
  return req.method === 'POST' ? Response.json(pub(env, await act(env, m[1], m[2], env.S.owner, traceOf(req)))) : null;
} };
