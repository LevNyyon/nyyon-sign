import { pad } from './pad.js';
const tz = document.querySelector('[data-step=company] [name=tz]'), here = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (tz && !window.DATA.tz && [...tz.options].some(o => o.value === here)) tz.value = here;
const box = document.querySelector('[data-step=signature]'), sig = pad(box.querySelector('[data-pad]'), box.elements.name);
for (const f of document.querySelectorAll('[data-step]')) f.addEventListener('submit', async e => {
  e.preventDefault(); const err = f.querySelector('.err'), btn = f.querySelector('.btn'), was = btn.textContent, step = f.dataset.step; err.textContent = '';
  btn.disabled = true; btn.textContent = { mail: 'Sending the test email...', sample: 'Preparing and sending...' }[step] || 'Saving...';
  const r = await fetch('/team/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(f)), step, ...(step === 'signature' && { signature: await sig.value() }) }) }).catch(() => null), j = await r?.json().catch(() => null);
  if (r?.ok) return location.replace('/team/setup');
  err.textContent = j?.msg || 'That did not work. Try again.'; btn.disabled = false; btn.textContent = was;
});
