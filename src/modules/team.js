// MODULE team: /team, for the owner and the teammates. Every envelope, opened in place: where it stands, what comes next, what to do.
import { page, top, zones } from '../lib/ui.js';
import { esc, go } from '../lib/util.js';
import { GATEWAYS } from '../gateways/index.js';
import { forecast } from '../lib/schedule.js';
import { LANGS, stampOf, words } from '../lib/words.js';
import { traceOf } from '../tools/record.js';
import { act } from '../workflows/desk.js';
import { DEFAULTS } from '../lib/knowledge.js';
import { create } from '../tools/envelope.js';
import { linkOf } from '../tools/notify.js';
import { link, redeem, session, who } from '../tools/login.js';
import { ready } from './setup.js';

const login = sent => page({ title: 'Nyyon Sign', cls: 'solo', body: `${top()}<main class="center"><h1>${sent ? 'Check your inbox' : 'Team login'}</h1>${sent ? '<p>If that address has access, a link is on its way. It works once, for 30 minutes.</p><p class="small">No email? <a href="/start">Log in with the install key</a>.</p>'
  : '<p>We email you a link to log in.</p><form method="post" action="/team/login"><label>Email<input type="email" name="email" required autocomplete="email"></label><button class="btn wide">Email me a link</button></form><p class="small">No email? <a href="/start">Log in with the install key</a>.</p>'}</main>` });

const NAMES = { draft: 'Draft', sent: 'Sent', opened: 'Opened', signed: 'Signed', declined: 'Declined', expired: 'Expired', canceled: 'Canceled' };
const LOG = { created: 'Prepared', provider: 'Signed by us', sent: 'Sent', opened: 'Opened by the client', reminder: 'Reminder', agreed: 'Agreed to sign electronically', client: 'Signed by the client', asked: 'Client asked', quiet: 'Client stopped the reminders', declined: 'Declined', expired: 'Expired', canceled: 'Canceled', extended: 'Deadline extended', 'mail.done': 'Signed copy sent', 'mail.failed': 'Email failed', 'seal.failed': 'Signed PDF failed, trying again' };
const STEP = k => { const id = k.split('@')[0], M = words('en').mail; return id[0] === 'd' ? `Day ${id.slice(1)}` : id === 'h4' ? 'If still unopened' : id === 'open' ? 'Opened, not signed' : M[id]?.h || id; };
const row = (e, log, sent, one, tz) => {
  const st = e.status === 'sent' && e.opened_at ? 'opened' : e.status, at = t => esc(stampOf(t, { lang: 'en', tz }).replace(/:\d\d (?=GMT|[A-Z]).*$/, '')), up = forecast(e, new Set(sent.map(x => x.step)), Math.max(0, ...sent.filter(x => x.at && x.channel === 'email').map(x => Date.parse(x.at))), Date.now());
  const btn = (what, label, cls = 'ghost') => `<form method="post" action="/team/act"><input type="hidden" name="id" value="${e.id}"><button class="btn ${cls}" name="what" value="${what}">${label}</button></form>`;
  return `<details class="env" id="${e.id}" ${one === e.id ? 'open' : ''}><summary><b>${esc(e.client)}</b><span class="t">${esc(e.title)}</span><span class="st ${st}">${NAMES[st]}</span></summary><div class="in">
<p class="small">${[e.contact, e.email, e.id].filter(Boolean).map(esc).join(' · ')}${e.expires_at && e.status === 'sent' ? `<br>Open until ${at(e.expires_at)}` : ''}</p>
<div class="acts">${e.status === 'draft' ? `<a class="btn ghost" href="/s/${e.token}">Preview</a>${btn('send', 'Sign and send', '')}${btn('cancel', 'Delete draft')}` : ''}${e.status === 'sent' ? `${btn('remind', 'Remind now')}${btn('extend', `Add ${DEFAULTS.more} days`)}${btn('cancel', 'Withdraw')}` : ''}${e.status === 'expired' ? btn('extend', `Open again for ${DEFAULTS.more} days`, '') : ''}${e.sealed_at ? `<a class="btn" href="/s/${e.token}/signed.pdf">Download signed copy</a>` : ''}</div>
<div class="cols"><div><h3>What happened</h3><ol class="log">${log.map(x => `<li><span>${LOG[x.kind] || esc(x.kind)}${x.detail && ['reminder'].includes(x.kind) ? `: ${esc(STEP(x.detail))}` : x.detail && /failed|declined|sent|extended|asked/.test(x.kind) ? `: ${esc(x.detail)}` : ''}</span><time>${at(x.at)}</time></li>`).join('')}</ol></div>
${e.status === 'sent' ? `<div><h3>${e.quiet_at ? 'Reminders are off' : 'Reminders ahead'}</h3>${e.quiet_at ? `<p class="small">The client stopped them. Add ${DEFAULTS.more} days turns them back on.</p>` : `<ol class="log">${up.map(r => `<li><span>${esc(STEP(r.key))}</span><time>${at(r.at)}</time></li>`).join('')}</ol><p class="small">9:00 to 20:00 their time, never on weekends. They stop once it is signed.</p>`}</div>` : ''}</div></div></details>`;
};

const newBox = S => `<details class="env" id="new"><summary><b>New document</b><span class="t">Upload the PDF. The signature fields are added for you.</span></summary><form class="in" data-new novalidate><label>PDF<input type="file" name="file" accept="application/pdf"></label><p class="small" data-found></p>
<div class="two"><label>Client, person or company<input name="client" maxlength="150"></label><label>Who signs<input name="contact" maxlength="120"></label><label>Their email<input name="email" type="email"></label><label>Document name<input name="title" maxlength="150"></label>
<label>Language of the emails and page<select name="lang">${LANGS.map(([k, n]) => `<option value="${k}" ${k === S.lang ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Client's time zone<select name="tz">${zones(S.tz)}</select></label><label>Days to sign<input name="days" type="number" min="1" max="90" value="${S.days}"></label></div>
<p class="err" role="alert"></p><button class="btn">Make a draft and preview it</button><p class="small">Nothing is sent yet.</p></form></details>`;

export default { slug: 'team', async handle(req, env, ctx, url) {
  const p = url.pathname, post = req.method === 'POST';
  if (p !== '/team' && !p.startsWith('/team/')) return null;
  if (p === '/team/login' && post) {
    const email = String((await req.formData()).get('email') || '').trim().toLowerCase(), to = await link(env, email);
    if (to) await GATEWAYS.mailer.call(env, { to: email, subject: 'Your link to Nyyon Sign', heading: 'Log in to Nyyon Sign', paras: ['This link works once, for 30 minutes.'], button: { label: 'Log in', url: to }, foot: 'Automated message from Nyyon Sign.' });
    return login(true);
  }
  if (p === '/team/in') {
    // a mail scanner opens links too, so opening shows a button and only the button uses the link up
    if (!post) return page({ title: 'Log in', cls: 'solo', body: `${top()}<main class="center"><h1>Log in to Nyyon Sign</h1><form method="post" action="/team/in"><input type="hidden" name="t" value="${esc(url.searchParams.get('t'))}"><button class="btn wide">Log in</button></form></main>` });
    const email = await redeem(env, (await req.formData()).get('t'));
    return email ? go('/team', await session(env, email)) : login();
  }
  const me = await who(req, env);
  if (!me) return login();
  if (p === '/team/act' && post) { const f = await req.formData(), id = String(f.get('id')); await act(env, id, String(f.get('what')), me, traceOf(req)); return go(`/team?e=${id}#${id}`); }
  if (p === '/team/new' && post) { const e = await create(env, await req.json()); return Response.json({ go: linkOf(env, e) }); }
  if (p !== '/team') return null;
  if (!await ready(env, me)) return go('/team/setup');
  // ponytail: the newest 100; add paging when there are more
  const { results: list } = await env.DB.prepare('SELECT * FROM envelopes ORDER BY created_at DESC LIMIT 100').all(), ids = JSON.stringify(list.map(e => e.id));
  const all = async sql => (await env.DB.prepare(sql).bind(ids).all()).results;
  const events = await all('SELECT * FROM events WHERE envelope_id IN (SELECT value FROM json_each(?)) ORDER BY at, n'), notices = await all('SELECT envelope_id, step, channel, at FROM notices WHERE envelope_id IN (SELECT value FROM json_each(?))');
  const one = url.searchParams.get('e');
  const block = (title, st) => { const l = list.filter(e => st.includes(e.status)); return l.length ? `<h2>${title}</h2>${l.map(e => row(e, events.filter(x => x.envelope_id === e.id), notices.filter(x => x.envelope_id === e.id), one, env.S.tz)).join('')}` : ''; };
  return page({ title: 'Nyyon Sign', cls: 'team', script: 'team.js', data: { company: env.S.company }, body: `${top('<a class="quiet" href="/team/setup">Settings</a>')}<main><h1>Documents</h1>
${env.S.mail_broken ? '<p class="warn" role="alert">Emails are not going out. Google stopped accepting the app password, usually because the Google password was changed. <a href="/team/setup">Paste a new one</a></p>' : ''}${newBox(env.S)}
${block('Drafts', ['draft'])}${block('Waiting for a signature', ['sent'])}${block('Signed', ['signed'])}${block('Closed', ['expired', 'declined', 'canceled'])}${list.length ? '' : '<p class="small">Nothing here yet.</p>'}</main>` });
} };
