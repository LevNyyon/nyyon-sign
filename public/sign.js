import { pad } from './pad.js';
const D = window.DATA, here = location.pathname, form = document.querySelector('#sign form'), err = form.querySelector('.err'), btn = form.querySelector('.btn'), steps = document.querySelectorAll('.steps li'), sig = pad(form.querySelector('[data-pad]'), form.elements.name);
const views = [], today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
{
  const { show } = await import('./pdf.js'), toForm = () => { form.scrollIntoView({ block: 'start' }); form.elements.name.focus({ preventScroll: true }); };
  for (const [n, d] of Object.entries(D.pdfs)) show(document.querySelector(`[data-pdf="${n}"]`), `${here}/doc/${n}`, d, { values: D.values, here: D.here, go: toForm, move: D.preview && ((i, x, y) => fetch(`${here}/place`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ doc: +n, i, x, y }) })) }).then(f => { views.push(f); }, x => { console.error(x); err.textContent = D.msg.failed; });
  let t; const live = () => { clearTimeout(t); t = setTimeout(async () => { const e = form.elements, s = await sig.value(), any = e.name.value.trim(), v = { ...D.values, client_name: any, client_title: e.title.value.trim(), client_signature: s, client_date: any && today, effective_date: any && today.replace(/ ([A-Z][a-z]{2})[a-z]+ /, ' $1 ') }; views.forEach(f => f(v)); }, 200); };
  if (!D.preview) for (const n of ['input', 'pointerup', 'click']) form.addEventListener(n, live);
}
if (!D.preview) { const tell = () => fetch(`${here}/opened`, { method: 'POST' }).catch(() => {}); if (document.visibilityState === 'visible') tell(); else document.addEventListener('visibilitychange', tell, { once: true }); }
form.addEventListener('input', () => steps[1].classList.add('now'));
const jump = document.querySelector('.jump'); new IntersectionObserver(([e]) => { jump.hidden = e.isIntersecting; }).observe(form);
form.addEventListener('submit', async e => {
  e.preventDefault(); err.textContent = '';
  if (D.preview) return;
  const b = Object.fromEntries(new FormData(form)), gap = [...form.querySelectorAll('input[required]')].find(i => !i.value.trim());
  if (gap) { err.textContent = D.msg.needAll; return gap.focus(); }
  const signature = await sig.value();
  if (!signature) { err.textContent = D.msg.needSig; return; }
  if (!b.agree) { err.textContent = D.msg.needAgree; return; }
  btn.disabled = true; btn.textContent = `${D.msg.going}...`;
  try {
    const r = await fetch(`${here}/sign`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...b, agree: true, signature, how: sig.how(), sha: D.sha }) }), j = await r.json();
    if (r.ok) return location.replace(j.go);
    err.textContent = j.msg || D.msg.failed;
  } catch { err.textContent = D.msg.failed; }
  btn.disabled = false; btn.textContent = D.msg.go;
});
