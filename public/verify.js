const v = document.querySelector('.verdict');
document.querySelector('.drop input').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; v.className = 'verdict'; v.textContent = 'Checking...';
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join(''), r = await (await fetch(`/api/verify?sha=${h}`)).json();
    v.classList.add(r.ok ? 'yes' : 'no');
    v.textContent = r.ok ? `Original. Envelope ${r.id}, signed ${new Date(r.at).toLocaleString()}. Nothing was changed since.` : 'This is not an original signed copy. It was changed, or it was not signed here.';
  } catch { v.textContent = 'The check did not work. Try again.'; }
});
