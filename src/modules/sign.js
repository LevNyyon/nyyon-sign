// MODULE sign: /s/<token>, the client's page. Read, sign, get the copy. A draft opens only for the team, as a preview.
import { GATEWAYS } from '../gateways/index.js';
import { docKey, pdfKey } from '../gateways/files.js';
import { ask, close, opened, place, quiet, sign } from '../tools/envelope.js';
import { tellOwner } from '../tools/notify.js';
import { fields } from '../tools/seal.js';
import { getEnvelope, traceOf } from '../tools/record.js';
import { finish } from '../workflows/finish.js';
import { who } from '../tools/login.js';
import { cut, esc, go, isPng } from '../lib/util.js';
import { pad, page, plain, top } from '../lib/ui.js';
import { dateOf, say, words } from '../lib/words.js';
import { COPY_DAYS } from '../lib/knowledge.js';

function view(e, preview, co) {
  const L = words(e.lang, co), docs = JSON.parse(e.docs), p = e.provider && JSON.parse(e.provider), v = { client: e.client, email: e.email, date: e.expires_at ? dateOf(e.expires_at, e) : '', name: p?.name, by: p?.name || co };
  const field = (n, label, auto, val = '') => `<label>${label}<input name="${n}" value="${esc(val)}" maxlength="200" required autocomplete="${auto}"></label>`;
  return page({ title: `${e.title} | ${co}`, lang: e.lang, dir: L.dir, cls: 'signing', script: 'sign.js', data: { sha: e.sha, preview, here: L.signHere, values: p ? (({ provider_signature, provider_name, provider_title, provider_date }) => ({ provider_signature: p.signature, provider_name, provider_title, provider_date }))(fields(e)) : {}, pdfs: docs.map(d => ({ pages: d.pages, fields: d.fields })), msg: { needSig: L.needSig, needAll: L.needAll, needAgree: L.needAgree, failed: L.failed, going: L.going, go: L.go } }, body: `${top(`<span class="micro"><bdi>${e.id}</bdi></span>`, co)}
${preview ? '<p class="preview">Preview. The client sees this page after you press Send. You can drag a signature field if it sits in the wrong place.</p>' : ''}
<main class="work"><section class="docs"><div class="intro"><h1>${esc(e.title)}</h1><p>${esc(say(L.intro, v))}</p></div>
${docs.map((d, n) => `<article><header><b>${esc(d.title || L.doc)}</b>${docs.length > 1 ? `<span class="micro">${n + 1} ${L.of} ${docs.length}</span>` : ''}<a class="quiet" href="/s/${e.token}/doc/${n}" download="${esc(d.title || e.title)}.pdf">${L.getDoc}</a></header><div class="pdf" dir="ltr" data-pdf="${n}">${d.pages.map(([w, h]) => `<div class="pg" style="aspect-ratio:${w}/${h}"></div>`).join('')}</div></article>`).join('')}</section>
<aside id="sign"><ol class="steps"><li class="on">${L.review}</li><li>${L.sign}</li><li>${L.done}</li></ol>
<form novalidate>${p ? `<p class="ok">${esc(say(L.signedBy, v))}</p>` : ''}
${field('name', L.name, 'name', e.contact)}${field('title', L.title, 'organization-title')}
<div class="lab">${L.signature}</div>${pad(L)}
<label class="tick"><input type="checkbox" name="agree"><span>${L.agree}</span></label><p class="err" role="alert"></p>
<button class="btn wide" ${preview ? 'disabled' : ''}>${L.go}</button></form>
${e.expires_at ? `<p class="small">${esc(say(L.until, v))}</p>` : ''}
${preview ? '' : `<details class="ask"><summary>${L.ask}</summary><form method="post" action="/s/${e.token}/ask"><label>${L.askWhat}<textarea name="text" rows="3" maxlength="1000" required></textarea></label><button class="btn ghost wide">${esc(say(L.askGo, v))}</button><p class="small">${esc(say(L.askNote, v))}</p></form></details><details class="small"><summary>${L.decline}</summary><form method="post" action="/s/${e.token}/decline"><label><span>${L.declineWhy} <span class="opt">${L.optional}</span></span><textarea name="why" rows="2" maxlength="600"></textarea></label><button class="btn ghost wide">${L.declineGo}</button></form></details>`}
<details class="small"><summary>${L.print}</summary><code dir="ltr">${e.sha}</code><p>${L.printWhy}</p></details></aside></main>
<a class="btn jump" href="#sign">${L.start}</a>` });
}
function after(e, co) {
  const L = words(e.lang, co), base = { lang: e.lang, dir: L.dir, co }, say2 = (title, text) => plain({ ...base, title, text });
  if (e.status === 'declined') return say2(L.noTitle, L.noText);
  if (e.status === 'canceled') return say2(L.offTitle, L.offText);
  if (e.status !== 'signed') return say2(L.lateTitle, L.lateText);
  const s = JSON.parse(e.signer);
  return page({ ...base, title: `${e.title} | ${co}`, cls: 'solo', script: e.sealed_at ? null : 'wait.js', body: `${top('', co)}<main class="center"><ol class="steps"><li class="on">${L.review}</li><li class="on">${L.sign}</li><li class="${e.sealed_at ? 'on' : 'now'}">${L.done}</li></ol><h1>${esc(say(L.okTitle, { name: s.name }))}</h1>
<p>${esc(e.sealed_at ? say(L.okText, { email: `\u2066${e.email}\u2069` }) : L.okWait)}</p>${e.sealed_at ? Date.now() - Date.parse(e.signed_at) < COPY_DAYS * 864e5 ? `<a class="btn wide" href="/s/${e.token}/signed.pdf">${L.get}</a>` : '' : '<div class="run"><i></i></div>'}<p>${esc(say(L.okNext, { by: JSON.parse(e.provider).name }))}</p><p class="micro"><bdi>${e.id}</bdi></p></main>` });
}

export default { slug: 'sign', async handle(req, env, ctx, url) {
  const m = url.pathname.match(/^\/s\/([\w-]{43})(?:\/(.+))?$/);
  if (!m) return null;
  const e = await env.DB.prepare('SELECT * FROM envelopes WHERE token = ?').bind(m[1]).first(), act = m[2] || '', preview = e?.status === 'draft', post = req.method === 'POST', here = `/s/${m[1]}`;
  if (!e || (preview && !await who(req, env))) return null;
  const co = env.S.company, L = words(e.lang, co), over = e.status === 'sent' && Date.parse(e.expires_at) <= Date.now(), live = e.status === 'sent' && !over, trace = traceOf(req);
  if (!act && !post) return live || preview ? view(e, preview, co) : after(over ? { ...e, status: 'expired' } : e, co);
  const doc = act.match(/^doc\/(\d)$/);
  const d = doc && JSON.parse(e.docs)[doc[1]];
  if (doc && !post) {
    if (!(live || preview) || !d) return null;
    return new Response(await GATEWAYS.files.bytes(env, docKey(e.id, doc[1])), { headers: { 'content-type': 'application/pdf', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  }
  if (act === 'place' && post && preview) { const b = await req.json().catch(() => ({})); await place(env, e, +b.doc, +b.i, +b.x, +b.y); return Response.json({ ok: true }); }
  if (act === 'state') {
    // the waiting page asks, and the PDF is made while it waits: work left behind after an answer is cut off after 30 seconds
    if (e.status === 'signed' && !e.sealed_at) { const job = finish(env, e.id); ctx.waitUntil(job); await job; }
    return Response.json({ ready: !!(e.sealed_at || (await getEnvelope(env, e.id)).sealed_at) });
  }
  if (act === 'signed.pdf' && e.sealed_at && (Date.now() - Date.parse(e.signed_at) < COPY_DAYS * 864e5 || await who(req, env))) return new Response(await GATEWAYS.files.bytes(env, pdfKey(e.id)), { headers: { 'content-type': 'application/pdf', 'cache-control': 'private, no-store', 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${e.title} (signed).pdf`)}` } });
  if (act === 'quiet' && live) {
    const done = post || e.quiet_at;
    // a mail scanner opens links too, so only the button stops the reminders
    if (post && await quiet(env, e, trace)) ctx.waitUntil(tellOwner(env, e, { subject: `Reminders stopped: ${e.title}`, heading: 'The client stopped the reminders', paras: ['The link still works until the deadline. A personal message may do more now.'] }));
    return plain({ co, lang: e.lang, dir: L.dir, title: done ? L.quietDone : L.quietTitle, text: say(L.quietText, { date: dateOf(e.expires_at, e) }), html: `${done ? '' : `<form method="post"><button class="btn wide">${L.quietGo}</button></form>`}<a class="quiet" href="${here}">${L.back}</a>` });
  }
  if (!post || !live) return post ? (act === 'sign' ? Response.json({ go: here }) : go(here)) : null;
  // sent by the page itself once it is on screen: a mail scanner that only fetches the link does not count as a reader
  if (act === 'opened') { if (await opened(env, e, trace)) ctx.waitUntil(tellOwner(env, e, { subject: `Opened: ${e.title}`, heading: `${e.client} opened the documents`, paras: ['They are reading now. If they do not sign, the reminders continue by themselves.'] })); return Response.json({ ok: true }); }
  if (act === 'ask') {
    const text = cut((await req.formData()).get('text'), 1000), ok = await ask(env, e, text, trace), by = JSON.parse(e.provider).name;
    if (ok) ctx.waitUntil(tellOwner(env, e, { subject: `Question: ${e.title}`, heading: `${e.contact || e.client} asks`, paras: [text, `Reply to this email to answer ${e.email}. Reminders are on hold for a day. The link closes on ${dateOf(e.expires_at, { ...e, lang: 'en' })}.`], replyTo: e.email }));
    return plain({ co, lang: e.lang, dir: L.dir, title: ok ? L.askDone : L.askTitle, text: say(ok ? L.askText : L.askFull, { by, date: dateOf(e.expires_at, e) }), html: `<a class="btn wide" href="${here}">${L.back}</a>` });
  }
  if (act === 'decline') { const why = cut((await req.formData()).get('why'), 600); if (await close(env, e, 'declined', trace, why)) ctx.waitUntil(tellOwner(env, e, { subject: `Declined: ${e.title}`, heading: `${e.client} declined`, paras: [why ? `Reason: ${why}` : 'No reason given.', 'All reminders stopped.'] })); return go(here); }
  if (act === 'sign') {
    const b = await req.json().catch(() => ({})), bad = !cut(b.name, 9) || !cut(b.title, 9) ? L.needAll : !isPng(b.signature) ? L.needSig : b.agree !== true ? L.needAgree : null;
    if (bad) return Response.json({ msg: bad }, { status: 400 });
    await sign(env, e, b, trace); // the signed PDF is made when the next page asks for it (state), or by the timer
    return Response.json({ go: here });
  }
  return null;
} };
