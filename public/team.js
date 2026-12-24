// a slow click must not send twice
for (const a of document.querySelectorAll('form[action="/team/act"]')) a.addEventListener('submit', e => { if (a.dataset.sent) e.preventDefault(); a.dataset.sent = 1; a.querySelector('button').style.opacity = .4; });

const n = document.querySelector('[data-new]'), e2 = n.querySelector('.err'), say = n.querySelector('[data-found]'); let found;
const b64 = async f => { const u = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
n.elements.file.addEventListener('change', async () => {
  const f = n.elements.file.files[0]; found = null; say.textContent = ''; e2.textContent = ''; if (!f) return;
  say.textContent = 'Reading...';
  try {
    const [{ openPdf }, { findFields, pagesOf }] = await Promise.all([import('./pdf.js'), import('./fields.js')]);
    found = findFields(await pagesOf(await openPdf({ data: await f.arrayBuffer() })), window.DATA.company);
    const pages = [...new Set(found.fields.filter(x => /signature/.test(x.f)).map(x => x.page + 1))];
    say.textContent = pages.length ? `Signature lines found on page ${pages.join(', ')}.` : 'No signature lines in this PDF. An acceptance page is added at the end.';
    if (!n.elements.title.value) n.elements.title.value = f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');
    if (/[\u0590-\u05FF]{3}/.test(found.text)) n.elements.lang.value = 'he';
  } catch (x) { console.error(x); say.textContent = ''; e2.textContent = 'This PDF could not be read.'; }
});
n.addEventListener('submit', async ev => {
  ev.preventDefault(); e2.textContent = '';
  const v = Object.fromEntries(['client', 'contact', 'email', 'title', 'lang', 'tz', 'days'].map(k => [k, n.elements[k].value.trim()])), btn = n.querySelector('.btn');
  if (!found || !v.client || !v.contact || !v.email || !v.title) { e2.textContent = 'The PDF, the client, who signs, their email and a document name are needed.'; return; }
  btn.disabled = true;
  const r = await fetch('/team/new', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, docs: [{ pdf: await b64(n.elements.file.files[0]), ...found }] }) }).catch(() => null), j = await r?.json().catch(() => null);
  if (r?.ok) return location.assign(j.go);
  btn.disabled = false; e2.textContent = j?.msg || 'That did not work. Try again.';
});
const seen = () => { if (location.hash === '#new') n.closest('details').open = true; }; seen(); addEventListener('hashchange', seen);
