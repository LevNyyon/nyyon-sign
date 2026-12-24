// Where to sign in a PDF. Pure rules, used by the team page (browser) and scripts/sign.mjs (node). Points, from the bottom left.
// company: our own name, so a block headed with it is ours.
// pages: [{ width, height, items: [{ x, y, w, s }] }]. Gives { fields, text }. No signature line found = no fields, and the
// server adds an acceptance page of its own.
const LABELS = [['signature', /^(signature|sign here|חתימה)$/i], ['name', /^((print|printed|full) )?name$|^שם( מלא)?$/i], ['title', /^(title|position|תפקיד)$/i], ['date', /^(date|תאריך)$/i]];
const OURS = /contractor|provider|consultant|supplier|הספק|נותן השירות/i, THEIRS = /company|client|customer|הלקוח|המזמין|החברה/i;
const label = s => { const t = s.replace(/[:_\s]+/g, ' ').trim(); return LABELS.find(([, r]) => r.test(t))?.[0]; };

export function findFields(pages, company = '') {
  const us = s => OURS.test(s) || (company && s.toLowerCase().includes(company.toLowerCase()));
  const fields = [];
  pages.forEach((p, page) => {
    const near = (a, b, d) => Math.abs(a.x - b.x) < d || Math.abs(a.x + a.w - b.x - b.w) < d;
    let nth = 0;
    for (const sig of p.items.filter(i => label(i.s) === 'signature')) {
      // whose block: the closest heading above it in the same column
      const head = p.items.filter(i => i.y > sig.y + 4 && i.y - sig.y < 120 && near(i, sig, 70) && (us(i.s) || THEIRS.test(i.s))).sort((a, b) => a.y - b.y)[0];
      const who = head ? (us(head.s) && !/^\s*(company|client|customer)\b/i.test(head.s) ? 'provider' : 'client') : nth ? 'client' : 'provider'; nth++;
      const mine = p.items.filter(i => label(i.s) && i.y <= sig.y + 1 && sig.y - i.y < 130 && near(i, sig, 12)).sort((a, b) => b.y - a.y), seen = new Set();
      for (const i of mine) {
        const k = label(i.s); if (seen.has(k)) break; seen.add(k); // the next block starts
        const beside = /[:_]/.test(i.s), rtl = /^\s*:/.test(i.s) || /[\u0590-\u05FF]/.test(i.s);
        // "Label: ____" has its line next to the word; a bare label sits under its line
        const b = beside ? { w: 190, y: i.y - 2, x: rtl ? i.x + i.w - 68 - 190 : i.x + 68 } : { w: 212, y: i.y + 13, x: rtl ? i.x + i.w - 212 : i.x + 2 };
        // a signature may be tall, but never over the words above its line
        const above = Math.min(...p.items.filter(o => o.y > b.y + 6 && o.x < b.x + b.w && o.x + o.w > b.x).map(o => o.y - 3 - b.y)), h = k === 'signature' ? Math.max(16, Math.min(26, above)) : 14;
        fields.push({ f: `${who}_${k}`, page, x: Math.max(8, b.x), y: b.y, w: Math.min(b.w, p.width - b.x - 8), h });
      }
    }
    for (const i of p.items) { // "made as of ______"
      const m = i.s.match(/^(.*\b(?:made|entered|dated)\b[^_]*?)(_{5,})/i);
      if (m) { const n = m[2].length, u = i.w / (i.s.length + n * .4); fields.push({ f: 'effective_date', page, x: i.x + m[1].length * u + 2, y: i.y, w: Math.max(50, n * 1.4 * u - 2), h: 9 }); } // an underscore is about 1.4 letters wide
    }
  });
  const both = ['provider_signature', 'client_signature'].every(f => fields.some(x => x.f === f));
  return { fields: both ? fields.map(f => ({ ...f, x: +f.x.toFixed(1), y: +f.y.toFixed(1), w: +f.w.toFixed(1) })) : [], text: pages.map(p => p.items.map(i => i.s).join(' ')).join('\n').replace(/[^\S\n]+/g, ' ') };
}
// a pdf.js document to the pages findFields wants
export async function pagesOf(doc) {
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), items = [];
    for (const i of (await p.getTextContent()).items) { if (!i.str?.trim()) continue; items.push({ x: i.transform[4], y: i.transform[5], w: i.width, s: i.str }); }
    out.push({ width: v.width, height: v.height, items });
  }
  return out;
}
