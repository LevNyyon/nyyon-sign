// MODULE front: the home page and /verify. A file is checked in the visitor's own browser, only its fingerprint is sent.
import { page, top } from '../lib/ui.js';
import { esc } from '../lib/util.js';
export default { slug: 'front', async handle(req, env, ctx, url) {
  if (url.pathname === '/api/verify') {
    const s = url.searchParams.get('sha') || '', e = /^[0-9a-f]{64}$/.test(s) && await env.DB.prepare('SELECT id, signed_at FROM envelopes WHERE pdf_sha = ?').bind(s).first();
    return Response.json(e ? { ok: true, id: e.id, at: e.signed_at } : { ok: false });
  }
  if (url.pathname !== '/' && url.pathname !== '/verify') return null;
  const co = env.S.company || 'Nyyon Sign';
  return page({ title: `Signed documents | ${co}`, cls: 'solo', script: 'verify.js', body: `${top('<a class="quiet" href="/team">Team login</a>', co)}<main class="center"><h1>Check a signed document</h1><p>Choose a PDF that ${esc(co)} sent for signing here. We tell you if it is the original or if anything in it was changed. The file stays on your device.</p>
<label class="drop"><input type="file" accept="application/pdf"><span>Choose a PDF</span></label><div class="verdict" role="status"></div><p class="small">Looking for documents to sign? Use the link in the email you got.</p></main>` });
} };
