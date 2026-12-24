// The host. It reads the settings, hands a request to the modules in order and runs the timer. No product logic and no AI here or anywhere else.
import start from './modules/start.js';
import sign from './modules/sign.js';
import setup from './modules/setup.js';
import team from './modules/team.js';
import api from './modules/api.js';
import front from './modules/front.js';
import { chores } from './workflows/chores.js';
import { Refused } from './lib/util.js';
import { settings } from './tools/settings.js';
import { plain } from './lib/ui.js';

const MODULES = [start, sign, setup, team, api, front];
export default {
  async fetch(req, bindings, ctx) {
    const url = new URL(req.url), from = req.headers.get('origin'), json = url.pathname.startsWith('/api/') || (req.headers.get('content-type') || '').includes('json');
    if (url.pathname === '/health') return Response.json({ ok: true });
    // another site may not post here in a visitor's name
    if (req.method !== 'GET' && from && from !== url.origin) return Response.json({ msg: 'Wrong origin.' }, { status: 403 });
    try {
      const env = { ...bindings, S: await settings(bindings) }; // S: the company, its people, language, mailbox
      env.BASE_URL = env.S.base || url.origin;
      for (const m of MODULES) { const r = await m.handle(req, env, ctx, url); if (r) return r; }
    } catch (e) {
      if (e instanceof Refused) return json ? Response.json({ msg: e.message }, { status: 400 }) : plain({ title: 'Not done', text: e.message, status: 400, html: '<a class="btn" href="/team">Back</a>' });
      console.log('request failed', url.pathname.replace(/\/s\/[\w-]+/, '/s/...'), e.stack || e.message);
      return json ? Response.json({ msg: 'Something went wrong. Try again.' }, { status: 500 }) : plain({ title: 'Something went wrong', text: 'Try again in a minute.', status: 500 });
    }
    return plain({ title: 'Nothing here', text: 'The page you asked for does not exist.', status: 404 });
  },
  async scheduled(_, bindings) { const S = await settings(bindings); if (S.base) await chores({ ...bindings, S, BASE_URL: S.base }); },
};
