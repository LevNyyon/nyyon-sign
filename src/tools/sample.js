// TOOL sample: a one page document in the company's own name, for the first try. It has no signature lines, so it also shows the page we add.
import { GATEWAYS } from '../gateways/index.js';
import { b64, esc } from '../lib/util.js';
import { words } from '../lib/words.js';
export async function sample(env) {
  const L = words(env.S.lang, env.S.company), T = L.sample;
  const [pdf] = await GATEWAYS.printer.call(env, [`<!doctype html><html lang="${env.S.lang}" dir="${L.dir}"><head><meta charset="utf-8"><style>@page{size:letter;margin:28mm 24mm}body{margin:0;font:12pt/1.7 Inter,Arial,'Liberation Sans','Noto Sans Hebrew',sans-serif;color:#0A0A0A}h1{font-size:24pt;margin:0 0 20pt}</style></head><body><h1>${esc(T.title)}</h1>${T.text.map(t => `<p>${esc(t)}</p>`).join('')}</body></html>`]);
  return { title: T.title, pdf: b64(pdf), text: [T.title, ...T.text].join('\n'), fields: [] };
}
