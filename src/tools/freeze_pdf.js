// TOOL freeze_pdf: an uploaded PDF, checked and kept as it is. Without places to sign it gets an acceptance page at the end first.
import { PDFDocument } from 'pdf-lib';
import { GATEWAYS } from '../gateways/index.js';
import { LIMITS } from '../lib/knowledge.js';
import { esc, need, sha } from '../lib/util.js';
import { say, words } from '../lib/words.js';

const NAMES = /^(?:(?:provider|client)_(?:signature|name|title|date)|effective_date)$/;
// the page's own layout in points on a letter page, so its fields are known
const ROWS = [['signature', 0, 30], ['name', 46, 16], ['title', 78, 16], ['date', 110, 16]], COL = { a: 60, b: 326, w: 226, top: 250 };
function acceptance({ lang, client }, company) {
  const L = words(lang), A = L.accept, rtl = L.dir === 'rtl', W = 612, H = 792, side = { provider: rtl ? COL.b : COL.a, client: rtl ? COL.a : COL.b };
  const col = (who, name) => `<div class="c" style="left:${side[who]}pt"><b>${esc(name)}</b>${ROWS.map(([k, y, h]) => `<i style="top:${y + h + 24}pt"></i><span style="top:${y + h + 26}pt">${k === 'signature' ? A.signature : k === 'date' ? A.date : L[k]}</span>`).join('')}</div>`;
  return { page: { width: W, height: H, html: `<!doctype html><html lang="${lang}" dir="${L.dir}"><head><meta charset="utf-8"><style>@page{margin:0}body{margin:0;width:${W}pt;height:${H - 2}pt;position:relative;font:11pt/1.5 Inter,Arial,'Liberation Sans','Noto Sans Hebrew',sans-serif;color:#0A0A0A}h1{position:absolute;inset:80pt 60pt auto;margin:0;font-size:22pt}p{position:absolute;inset:122pt 60pt auto;margin:0;color:#3F3F46}.c{position:absolute;top:${COL.top - 24}pt;width:${COL.w}pt}.c b{position:absolute;top:0;inset-inline:0}.c i{position:absolute;inset-inline:0;border-top:.75pt solid #0A0A0A}.c span{position:absolute;inset-inline:0;font-size:8.5pt;color:#78716C}</style></head><body><h1>${A.title}</h1><p>${esc(say(A.text, { client }))}</p>${col('provider', company)}${col('client', client)}</body></html>` },
    fields: Object.entries(side).flatMap(([who, x]) => ROWS.map(([k, y, h]) => ({ f: `${who}_${k}`, x: x + 2, y: H - (COL.top + y + h) + 2, w: COL.w - 4, h: h - 2, ...(rtl && { r: 1 }) }))) };
}

export async function freezePdf(env, key, textKey, d, about) {
  let bytes, pdf; try { bytes = Uint8Array.from(atob(d.pdf), c => c.charCodeAt(0)); } catch { bytes = new Uint8Array(); }
  need(bytes.length > 500 && bytes.length < LIMITS.pdfBytes && String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-', 'That is not a PDF, or it is larger than 10 MB.');
  try { pdf = await PDFDocument.load(bytes); } catch { need(false, 'This PDF is locked or damaged.'); }
  need(pdf.getPageCount() <= LIMITS.pages, `A PDF can have up to ${LIMITS.pages} pages.`);
  need(typeof d.text === 'string', 'The words of the PDF are missing.'); // checked for blanks nobody filled in before it goes out
  let fields = (Array.isArray(d.fields) ? d.fields : []).slice(0, LIMITS.fields).map(f => ({ f: String(f.f), page: +f.page, x: +f.x, y: +f.y, w: +f.w, h: +f.h }));
  need(fields.every(f => NAMES.test(f.f) && pdf.getPages()[f.page] && [f.x, f.y, f.w, f.h].every(Number.isFinite) && f.w > 5 && f.h > 5), 'A signature field is not valid.');
  if (!['provider_signature', 'client_signature'].every(k => fields.some(f => f.f === k))) {
    const a = acceptance(about, env.S.company), [page] = await GATEWAYS.printer.call(env, [a.page]), src = await PDFDocument.load(page), at = pdf.getPageCount();
    pdf.addPage((await pdf.copyPages(src, [0]))[0]);
    fields = [...fields.filter(f => f.f === 'effective_date'), ...a.fields.map(f => ({ ...f, page: at }))];
    bytes = await pdf.save();
  }
  await GATEWAYS.files.put(env, key, bytes); await GATEWAYS.files.put(env, textKey, d.text);
  return { sha: await sha(bytes), pages: pdf.getPages().map(p => [p.getWidth(), p.getHeight()]), fields };
}
