// The page around everything. Styles are in public/sign.css. A client sees the company's name, the team sees Nyyon Sign.
import { esc, js } from './util.js';
const MARK = 'M33,0 L64,0 L64,66 L33,50 L33,0 Z M0,4 L31,20 L31,70 L0,70 L0,4 Z';
export const LOGO = `<svg class="mark" viewBox="0 0 64 70" aria-hidden="true"><path fill="currentColor" d="${MARK}"/></svg>`;
const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0A0A0A"/><path d="M8 20c3-9 6-11 7-9s-4 9-1 9 4-5 6-5 0 4 4 3" fill="none" stroke="#FAFAF9" stroke-width="2.2" stroke-linecap="round"/></svg>')}`;
export const page = ({ title, body, cls = '', data, script, status = 200, lang = 'en', dir = 'ltr' }) => new Response(`<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="robots" content="noindex"><link rel="icon" href="${FAVICON}"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Caveat:wght@500&family=Gveret+Levin&display=swap" rel="stylesheet"><link rel="stylesheet" href="/sign.css"></head>
<body class="${cls}">${body}${data ? `<script>window.DATA=${js(data)}</script>` : ''}${script ? `<script type="module" src="/${script}"></script>` : ''}</body></html>`,
{ status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; worker-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'" } });
export const top = (right = '', co) => `<header class="top"><a class="brand" href="${co ? '/' : '/team'}">${co ? '' : LOGO}<span>${esc(co || 'Nyyon Sign')}</span></a>${right}</header>`;
export const plain = ({ title, text = '', html = '', status = 200, lang, dir, co }) => page({ title, status, lang, dir, cls: 'solo', body: `${top('', co)}<main class="center"><h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}${html}</main>` });
// the signature box, for the client and for the team page
export const pad = L => `<div class="pad" data-pad><div class="tabs" role="tablist"><button type="button" role="tab" data-how="draw" aria-selected="true">${L.draw}</button><button type="button" role="tab" data-how="type" aria-selected="false">${L.type}</button><button type="button" class="clear" data-clear>${L.clear}</button></div>
<div class="sheet"><canvas aria-label="${L.signature}"></canvas><span class="hint">${L.drawHint}</span><output class="typed" hidden></output></div></div>`;
const ZONES = ['UTC', ...Intl.supportedValuesOf('timeZone').filter(z => z !== 'UTC')];
export const zones = tz => [...(ZONES.includes(tz) ? [] : [tz]), ...ZONES].map(z => `<option ${z === tz ? 'selected' : ''}>${esc(z)}</option>`).join('');
