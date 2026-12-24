// MODULE setup: /team/setup. The first five minutes, and the settings afterwards. The owner sees all of it, a teammate only their signature.
import { GATEWAYS } from '../gateways/index.js';
import { isGoogle } from '../gateways/mailer.js';
import { who } from '../tools/login.js';
import { save } from '../tools/settings.js';
import { sample } from '../tools/sample.js';
import { create } from '../tools/envelope.js';
import { getEnvelope, traceOf } from '../tools/record.js';
import { act } from '../workflows/desk.js';
import { cut, esc, go, isEmail, isPng, isTz, lock, need, now } from '../lib/util.js';
import { pad, page, top, zones } from '../lib/ui.js';
import { LANGS, words } from '../lib/words.js';

export const ready = async (env, me) => !!(env.S.company && env.S.mail_pass && await env.DB.prepare('SELECT 1 FROM people WHERE email = ?').bind(me).first());

const SAVE = {
  async company(env, b) {
    const company = cut(b.company, 150), days = Math.round(+b.days);
    need(company, 'Write the legal name of your company, or your own name.'); need(isTz(b.tz), 'Choose a time zone.'); need(LANGS.some(([k]) => k === b.lang), 'Choose a language.'); need(days >= 1 && days <= 90, 'Days to sign: 1 to 90.');
    await save(env, { company, tz: b.tz, lang: b.lang, days });
  },
  // nothing is kept until a real email went out through it
  async mail(env, b) {
    const email = cut(b.email, 200).toLowerCase(), pass = String(b.pass || '').replace(/\s/g, ''); // Google shows it in groups of four
    need(isEmail(email), 'Write your Google email address.');
    need(/^[a-z0-9]{16}$/i.test(pass), pass ? 'An app password has 16 letters. This looks like something else, maybe your normal password. Make one in step 2.' : 'Paste the app password from step 2.');
    const o = { mail_from: email, mail_pass: await lock(env.KEY, pass), mail_broken: '' };
    const r = await GATEWAYS.mailer.call({ ...env, S: { ...env.S, ...o } }, { to: env.S.owner, subject: 'Your email is connected', heading: 'Your email is connected', paras: ['Documents, reminders and signed copies now go out from this address. The answers come back to it.'], button: { label: 'Back to the setup', url: `${env.BASE_URL}/team/setup` }, foot: 'Automated message from Nyyon Sign.' });
    need(r.code !== 'EAUTH', await isGoogle(email) ? `Google did not accept this app password for ${email}. Check that you made it in that same account, or make a new one.` : `Google does not know this address and app password. ${email} does not look like a Google mailbox: use a Gmail or Google Workspace address.`);
    need(!r.error, `The test email did not go out: ${r.error}`);
    await save(env, o);
  },
  async signature(env, b, me) {
    need(cut(b.name, 9) && cut(b.title, 9) && isPng(b.signature), 'Name, title and a signature are needed.');
    await env.DB.prepare('INSERT OR REPLACE INTO people (email, name, title, signature, at) VALUES (?, ?, ?, ?, ?)').bind(me, cut(b.name, 120), cut(b.title, 120), b.signature, now()).run();
  },
  async sample(env, b, me, trace) {
    need(await ready(env, me), 'Finish the first three steps, then try it.');
    const p = await env.DB.prepare('SELECT name FROM people WHERE email = ?').bind(me).first(), d = await sample(env);
    const e = await create(env, { title: d.title, client: p.name, contact: p.name, email: me, docs: [d] });
    await act(env, e.id, 'send', me, trace); await save(env, { sample: e.id });
  },
  async team(env, b) {
    const list = [...new Set(String(b.team || '').toLowerCase().split(/[\s,;]+/).filter(Boolean))].filter(x => x !== env.S.owner);
    need(list.every(isEmail), 'One of these is not an email address.'); await save(env, { team: list.join(',') });
  },
};

const step = (id, name, done, open, note, html) => `<details class="env step" id="${id}" ${open ? 'open' : ''}><summary><i class="tickmark ${done ? 'yes' : ''}" aria-label="${done ? 'Done' : 'To do'}"></i><b>${name}</b><span class="t">${esc(note)}</span></summary><form class="in" data-step="${id}" novalidate>${html}<p class="err" role="alert"></p></form></details>`;

export default { slug: 'setup', async handle(req, env, ctx, url) {
  if (url.pathname !== '/team/setup') return null;
  const me = await who(req, env), S = env.S, owner = me === S.owner;
  if (!me) return go('/team');
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({})), f = Object.hasOwn(SAVE, b.step) && (owner || ['signature', 'sample'].includes(b.step)) && SAVE[b.step];
    need(f, 'Unknown step.'); await f(env, b, me, traceOf(req));
    return Response.json({ ok: true });
  }
  const p = await env.DB.prepare('SELECT * FROM people WHERE email = ?').bind(me).first(), e = S.sample && await getEnvelope(env, S.sample);
  const done = { company: !!S.company, mail: !!S.mail_pass && !S.mail_broken, signature: !!p, sample: e?.status === 'signed' }, all = done.company && done.mail && done.signature;
  const next = Object.keys(done).find(k => !done[k]), is = k => k === next && (owner || k === 'signature');
  return page({ title: 'Set up Nyyon Sign', cls: 'team', script: 'setup.js', data: { tz: S.company ? S.tz : null }, body: `${top('<a class="quiet" href="/team">Documents</a>')}<main><h1>${all ? 'Settings' : 'Set up'}</h1>
${all ? `<div class="ready"><p>${done.sample ? 'Everything is ready.' : 'You can send documents now. Try it on yourself first.'}</p><a class="btn" href="/team#new">Send a document</a></div>` : '<p class="small">Three steps, then you send yourself a first document.</p>'}
${owner ? step('company', 'Your company', done.company, is('company'), S.company || 'The name your clients see', `<label>Legal name of your company, or your own name<input name="company" value="${esc(S.company)}" maxlength="150" autocomplete="organization"></label>
<div class="two"><label>Your time zone<select name="tz">${zones(S.tz)}</select></label><label>Language your clients read<select name="lang">${LANGS.map(([k, n]) => `<option value="${k}" ${k === S.lang ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Days to sign<input name="days" type="number" min="1" max="90" value="${S.days}"></label></div><p class="small">Every document can have its own language, time zone and days.</p><button class="btn">Save</button>`)
+ step('mail', 'Your Google email', done.mail, is('mail'), S.mail_broken ? 'Google stopped accepting the app password. Make a new one' : S.mail_from || 'Documents and reminders go out from your own mailbox', `<ol class="guide">
<li><label>Your Google address<input name="email" type="email" value="${esc(S.mail_from || S.owner)}" autocomplete="email"></label><p class="small">Gmail, or your work address if your company is on Google Workspace.</p></li>
<li><b>Make an app password</b><p class="small">Google gives you a separate password just for Nyyon Sign. 2-Step Verification has to be on: <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noopener">check it here</a>.</p><a class="btn ghost" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">Open Google app passwords</a><p class="small">Check at the top right that you are in the account from step 1. Write <b>Nyyon Sign</b> as the name, press Create, and copy the 16 letters.</p>
<details class="more"><summary>Google says it is not available</summary><p class="small">Either 2-Step Verification is off, or it uses only security keys, or Advanced Protection is on. On a work account your Google Workspace admin may have switched app passwords off.</p></details></li>
<li><label>Paste it here<input name="pass" class="code" placeholder="abcd efgh ijkl mnop" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60"></label><p class="small">It is stored encrypted. You can cancel it on the same Google page at any time. Google cancels it by itself when you change your Google password: then make a new one and paste it here.</p></li></ol><button class="btn">Send a test email and save</button>`) : ''}
${step('signature', 'Your signature', done.signature, is('signature'), p ? `${p.name}, ${p.title}` : 'It goes on every document you send', `${p ? `<img class="sigimg" src="${p.signature}" alt="Your signature">` : ''}<label>Full name<input name="name" value="${esc(p?.name)}" maxlength="120" autocomplete="name"></label><label>Title<input name="title" value="${esc(p?.title)}" maxlength="120" autocomplete="organization-title" placeholder="Founder"></label>${pad(words('en'))}<button class="btn">Save signature</button>`)}
${step('sample', 'Try it on yourself', done.sample, all && is('sample'), done.sample ? 'Signed. This is what your clients go through' : e?.status === 'sent' ? `Sent to ${e.email}. Open that email and sign` : 'A sample document, sent to your own inbox', e?.status === 'sent' ? '<p>We sent you the sample. Open the email, read the document and sign it like a client would. Then come back here.</p><button class="btn ghost">Send another one</button>' : done.sample ? `<p>You signed the sample and both copies went out. The signed copy is on your <a href="/team?e=${e.id}#${e.id}">documents page</a>.</p><button class="btn ghost">Send another one</button>` : '<p>You get the email a client gets, open the document, sign it and receive the signed copy with its certificate.</p><button class="btn">Send me the sample</button>')}
${owner ? step('team', 'Teammates', S.team.length > 1, false, S.team.length > 1 ? S.team.slice(1).join(', ') : 'Optional', `<label>Their email addresses<textarea name="team" rows="3" placeholder="ann@example.com, ben@example.com">${esc(S.team.slice(1).join('\n'))}</textarea></label><p class="small">They log in on ${esc(env.BASE_URL.replace(/^https?:\/\//, ''))}/team with their email, see every document and sign with their own signature.</p><button class="btn">Save</button>`) : ''}</main>` });
} };
