// The signature box: draw or type. value() gives a small PNG, black on clear, or null when it is empty.
export function pad(box, nameInput) {
  const c = box.querySelector('canvas'), typed = box.querySelector('.typed'), hint = box.querySelector('.hint'), x = c.getContext('2d'), lines = []; let how = 'draw', cur;
  const paint = () => {
    const r = c.getBoundingClientRect(), d = devicePixelRatio || 1; if (!r.width) return;
    c.width = r.width * d; c.height = r.height * d; x.scale(d, d); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 2.4; x.strokeStyle = x.fillStyle = '#0A0A0A';
    for (const l of lines) {
      x.beginPath(); x.moveTo(l[0][0], l[0][1]);
      if (l.length < 3) { x.arc(l[0][0], l[0][1], 1.2, 0, 7); x.fill(); }
      for (let i = 1; i < l.length - 1; i++) x.quadraticCurveTo(l[i][0], l[i][1], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2);
      if (l.length > 1) x.lineTo(...l.at(-1)); x.stroke();
    }
    hint.hidden = how !== 'draw' || lines.length > 0;
  };
  const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => { if (how !== 'draw') return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} lines.push(cur = [at(e)]); paint(); });
  c.addEventListener('pointermove', e => { if (cur) { for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) cur.push(at(q)); paint(); } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { cur = null; });
  const text = () => { typed.textContent = nameInput.value.trim(); };
  nameInput.addEventListener('input', text);
  for (const b of box.querySelectorAll('[data-how]')) b.onclick = () => { how = b.dataset.how; box.querySelectorAll('[data-how]').forEach(o => o.setAttribute('aria-selected', o === b)); typed.hidden = how !== 'type'; c.style.visibility = how === 'type' ? 'hidden' : ''; text(); paint(); if (how === 'type' && !nameInput.value.trim()) nameInput.focus(); };
  box.querySelector('[data-clear]').onclick = () => { lines.length = 0; paint(); };
  new ResizeObserver(paint).observe(c);
  return { how: () => how, async value() {
    const o = document.createElement('canvas'), g = o.getContext('2d');
    if (how === 'type') {
      const s = nameInput.value.trim(); if (!s) return null;
      const f = "500 72px Caveat, 'Gveret Levin', cursive"; await document.fonts.load(f, s).catch(() => {});
      g.font = f; o.width = Math.min(1200, Math.ceil(g.measureText(s).width) + 40); o.height = 120; g.font = f; g.fillStyle = '#0A0A0A'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(s, o.width / 2, 62, o.width - 20);
      return o.toDataURL('image/png');
    }
    const pts = lines.flat(); if (pts.length < 6) return null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), l = Math.min(...xs) - 6, t = Math.min(...ys) - 6, w = Math.max(...xs) + 6 - l, h = Math.max(...ys) + 6 - t, d = devicePixelRatio || 1, k = Math.min(2, 900 / w);
    o.width = w * k; o.height = h * k; g.drawImage(c, l * d, t * d, w * d, h * d, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  } };
}
