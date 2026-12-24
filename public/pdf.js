// Shows a PDF as pages with the fields on top. Ours are filled, the client's fill in while they type.
import * as P from '/vendor/pdf.min.mjs';
P.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
export const openPdf = src => P.getDocument({ ...src, isEvalSupported: false, verbosity: 0 }).promise;

export async function show(box, url, { fields, pages }, { values, here, go, move }) {
  const holders = [...box.children], spots = [];
  fields.forEach((f, i) => {
    const [w, h] = pages[f.page], el = document.createElement(move || !/client_signature/.test(f.f) ? 'span' : 'button'), kind = f.f.split('_')[1];
    el.className = `f ${f.f.startsWith('client_') ? 'cl' : ''} ${kind === 'signature' ? 'sig' : ''} ${f.r ? 'r' : ''}`; el.dataset.f = f.f; if (el.type) { el.type = 'button'; el.onclick = go; }
    const put = () => Object.assign(el.style, { left: `${f.x / w * 100}%`, top: `${(h - f.y - f.h) / h * 100}%`, width: `${f.w / w * 100}%`, height: `${f.h / h * 100}%`, fontSize: `${(f.f === 'effective_date' ? 7.5 : 10) / w * 100}cqw` });
    put(); holders[f.page].append(el); spots.push(el);
    if (move) { el.classList.add('drag'); el.onpointerdown = d => { d.preventDefault(); el.setPointerCapture(d.pointerId); const r = holders[f.page].getBoundingClientRect(), k = w / r.width, x = f.x, y = f.y; el.onpointermove = m => { f.x = x + (m.clientX - d.clientX) * k; f.y = y - (m.clientY - d.clientY) * k; put(); }; el.onpointerup = () => { el.onpointermove = el.onpointerup = null; move(i, f.x, f.y); }; }; }
  });
  const fill = v => { for (const el of spots) { const k = el.dataset.f, x = v[k]; el.classList.toggle('full', !!x); el.replaceChildren(); if (x && /_signature$/.test(k)) { const im = new Image(); im.src = x; im.alt = ''; el.append(im); } else el.textContent = x || (move ? k.replace('_', ' ') : k === 'client_signature' ? here : ''); } };
  fill(values);
  const doc = await openPdf({ url });
  const draw = async n => {
    const p = await doc.getPage(n + 1), v1 = p.getViewport({ scale: 1 }), px = Math.min(2200, holders[n].clientWidth * Math.min(3, devicePixelRatio || 1)), c = document.createElement('canvas'), v = p.getViewport({ scale: px / v1.width });
    c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v, intent: 'print' }).promise; holders[n].querySelector('canvas')?.remove(); holders[n].prepend(c);
  };
  // intent print: drawn in one go, also in a tab that is still in the background
  // draw what is near the screen, so a long PDF stays light on a phone
  const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); draw(holders.indexOf(e.target)).catch(x => console.error(x)); } }), { rootMargin: '1200px' });
  holders.slice(2).forEach(h => eye.observe(h));
  for (const n of [0, 1]) if (holders[n]) await draw(n); // the first pages right away
  return fill;
}
