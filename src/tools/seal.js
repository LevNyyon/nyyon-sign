// TOOL seal: a signed envelope to one PDF. Signatures go into the frozen documents, the certificate goes last, every page is numbered.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { GATEWAYS } from '../gateways/index.js';
import { docKey, pdfKey } from '../gateways/files.js';
import { esc, now, sha } from '../lib/util.js';
import { say, stampOf, words } from '../lib/words.js';

const img = s => `<img src="${s}" alt="" style="height:52px;max-width:240px;object-fit:contain;vertical-align:bottom">`;
// the values for the blanks: ours from the moment it is sent, the client's once they signed
export function fields(e) {
  const p = JSON.parse(e.provider), c = JSON.parse(e.signer || 'null'), t = x => esc(x), day = (at, month = 'long') => esc(new Date(at).toLocaleDateString('en-GB', { timeZone: e.tz, day: 'numeric', month, year: 'numeric' }));
  return { provider_signature: img(p.signature), provider_name: t(p.name), provider_title: t(p.title), provider_date: day(p.at), ...(c && {
    client_signature: img(c.signature), client_name: t(c.name), client_title: t(c.title), client_date: day(c.at), effective_date: day(c.at, 'short') }) };
}
// a see-through sheet with the values for one page of a PDF
function sheet([width, height], fields, values) {
  const cell = f => { const v = values[f.f], sig = /_signature$/.test(f.f); return v ? `<div style="left:${f.x}pt;top:${height - f.y - f.h}pt;width:${f.w}pt;height:${f.h}pt" class="${sig ? 's' : f.f === 'effective_date' ? 'd' : ''}${f.r ? ' r' : ''}">${v}</div>` : ''; };
  return { width, height, html: `<!doctype html><html><head><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0;background:transparent}body{width:${width}pt;height:${height - 2}pt;position:relative;overflow:hidden;font:10pt/1 Inter,Arial,'Liberation Sans','Noto Sans Hebrew',sans-serif;color:#0A0A0A}div{position:absolute;display:flex;align-items:flex-end;white-space:nowrap}.d{font-size:7.5pt}.r{justify-content:flex-end}.s img{height:100%!important;max-width:100%!important;object-fit:contain;object-position:left bottom}</style></head><body>${fields.map(cell).join('')}</body></html>` };
}

export function certificate(env, e, events) {
  const co = env.S.company, L = words(e.lang, co), C = L.cert, docs = JSON.parse(e.docs), p = JSON.parse(e.provider), c = JSON.parse(e.signer);
  const party = (x, who) => `<div class="party"><div class="sig">${img(x.signature)}</div><b>${esc(x.name)}</b><div>${esc(x.title)}${x.title.includes(who) ? '' : ` ${C.for} ${esc(who)}`}</div><dl><dt>${C.email}</dt><dd>${esc(x.email)}</dd><dt>${C.time}</dt><dd>${esc(stampOf(x.at, e))}</dd>${x.ip ? `<dt>${C.ip}</dt><dd><bdi>${esc(x.ip)}</bdi>${x.country ? ` (${esc(x.country)})` : ''}</dd>` : ''}<dt>${C.device}</dt><dd class="small"><bdi>${esc(x.agent)}</bdi></dd></dl></div>`;
  return `<!doctype html><html lang="${e.lang}" dir="${L.dir}"><head><meta charset="utf-8"><style>@page{size:A4;margin:18mm 16mm 20mm}*{box-sizing:border-box}body{margin:0;font:12px/1.5 Inter,Arial,'Liberation Sans','Noto Sans Hebrew',sans-serif;color:#0A0A0A}
h1{font-size:24px;margin:0 0 4px}h2{font-size:14px;margin:26px 0 8px;padding-bottom:6px;border-bottom:1px solid #0A0A0A}.id{color:#78716C}.doc{padding:8px 0;border-bottom:1px solid #E7E5E4;break-inside:avoid}code{font:10px/1.5 'DejaVu Sans Mono','Liberation Mono',monospace;color:#57534E;word-break:break-all}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:20px}.party{border:1px solid #E7E5E4;border-radius:8px;padding:16px;break-inside:avoid}.sig{height:62px;margin-bottom:8px;border-bottom:1px solid #E7E5E4}dl{margin:10px 0 0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px}dt{color:#78716C}dd{margin:0;overflow-wrap:anywhere}.small{font-size:9.5px}
table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #E7E5E4;vertical-align:top}td:last-child{text-align:end;color:#57534E}tr{break-inside:avoid}.note{margin-top:20px;color:#78716C;font-size:11px}</style></head><body>
<h1>${C.title}</h1><div class="id">${L.id} <bdi>${e.id}</bdi></div>
<h2>${C.docs}</h2>${docs.map(d => `<div class="doc"><b>${esc(d.title || e.title)}</b><br><code dir="ltr">${d.sha}</code></div>`).join('')}
<h2>${C.parties}</h2><div class="parties">${party(p, co)}${party(c, e.client)}</div>
<h2>${C.log}</h2><table>${events.filter(x => C.kinds[x.kind]).map(x => `<tr><td>${esc(say(C.kinds[x.kind], { email: e.email }))}</td><td>${esc(stampOf(x.at, e))}${x.ip ? ` &nbsp; <bdi>${esc(x.ip)}</bdi>` : ''}</td></tr>`).join('')}</table>
<p class="note">${say(C.note, { url: `<bdi>${esc(env.BASE_URL.replace(/^https?:\/\//, ''))}/verify</bdi>` })}</p></body></html>`;
}

export async function seal(env, e) {
  const docs = JSON.parse(e.docs), values = fields(e), pages = [], bases = [];
  const { results: events } = await env.DB.prepare('SELECT * FROM events WHERE envelope_id = ? ORDER BY at, n').bind(e.id).all();
  for (const [n, d] of docs.entries()) {
    const base = await GATEWAYS.files.bytes(env, docKey(e.id, n));
    if (await sha(base) !== d.sha) throw new Error(`document ${n} is not the one that was signed`);
    const on = [...new Set(d.fields.map(f => f.page))];
    bases.push({ base, on }); pages.push(...on.map(p => sheet(d.pages[p], d.fields.filter(f => f.page === p), values)));
  }
  const parts = await GATEWAYS.printer.call(env, [...pages, certificate(env, e, events)]);
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.Helvetica);
  const add = async src => { const list = await pdf.copyPages(src, src.getPageIndices()); list.forEach(p => pdf.addPage(p)); return list; };
  for (const b of bases) {
    const list = await add(await PDFDocument.load(b.base));
    for (const p of b.on) { const [over] = await pdf.embedPdf(parts.shift(), [0]); list[p].drawPage(over, { x: 0, y: 0, width: list[p].getWidth(), height: list[p].getHeight() }); }
  }
  await add(await PDFDocument.load(parts.shift())); // the last one is the certificate
  pdf.getPages().forEach((p, i, all) => p.drawText(`Nyyon Sign   ${e.id}   ${i + 1} / ${all.length}`, { x: 40, y: 16, size: 7.5, font, color: rgb(.47, .44, .42) }));
  pdf.setTitle(`${e.title} (signed)`); pdf.setProducer('Nyyon Sign'); pdf.setCreator('Nyyon Sign');
  const bytes = await pdf.save();
  await GATEWAYS.files.put(env, pdfKey(e.id), bytes);
  await env.DB.prepare('UPDATE envelopes SET sealed_at = ?, pdf_sha = ? WHERE id = ?').bind(now(), await sha(bytes), e.id).run();
  return bytes;
}
