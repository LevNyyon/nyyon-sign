// MODULE start: /start, the first login after an install, and the way back in when email does not work. It takes the install's key,
// which `npm run setup` puts in the link after the #, so it never reaches a server log.
import { isKey, session } from '../tools/login.js';
import { save } from '../tools/settings.js';
import { go, isEmail, need } from '../lib/util.js';
import { page, top } from '../lib/ui.js';
export default { slug: 'start', async handle(req, env, ctx, url) {
  if (url.pathname === '/' && !env.S.owner) return go('/start');
  if (url.pathname !== '/start') return null;
  if (req.method !== 'POST') return page({ title: 'Nyyon Sign', cls: 'solo', script: 'start.js', body: `${top()}<main class="center"><h1>${env.S.owner ? 'Log in with your key' : 'Welcome to your own Nyyon Sign'}</h1><p>${env.S.owner ? 'For when the login email does not reach you.' : 'It is installed. Next you connect your email, save your signature and send yourself a first document. That takes about five minutes.'}</p>
<form method="post"><label>Your email<input name="email" type="email" required autocomplete="email"></label><label data-key>Install key<input name="key" type="password" required autocomplete="off"></label><p class="small" data-key>The key is in the file .key in your install folder.</p><button class="btn wide">${env.S.owner ? 'Log in' : 'Start'}</button></form></main>` });
  const f = await req.formData(), email = String(f.get('email') || '').trim().toLowerCase();
  need(await isKey(env, f.get('key')), 'That is not the key of this install. Look in the file .key in your install folder.');
  need(isEmail(email), 'Write your email address.');
  need(!env.S.owner || env.S.team.includes(email), 'That address is not on the team of this install.');
  await save(env, { base: url.origin, ...(env.S.owner ? {} : { owner: email }) }); // links in emails use the address you logged in on
  return go(env.S.owner ? '/team' : '/team/setup', await session(env, email));
} };
