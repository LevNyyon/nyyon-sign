// GATEWAY printer: Cloudflare Browser Rendering. HTML pages in, one PDF for each out.
import puppeteer from '@cloudflare/puppeteer';
export default {
  slug: 'printer', service: 'Cloudflare Browser Rendering',
  async call(env, pages) {
    const browser = await puppeteer.launch(env.BROWSER);
    try {
      return await Promise.all(pages.map(async x => {
        // a page is html (A4), or { html, width, height } in points: a see-through sheet to lay over a PDF page
        const { html, width, height } = typeof x === 'string' ? { html: x } : x;
        const p = await browser.newPage();
        await p.setContent(html, { waitUntil: /https:\/\/fonts/.test(html) ? 'networkidle0' : 'load', timeout: 30000 });
        const out = new Uint8Array(await p.pdf(width ? { width: `${width / 72}in`, height: `${height / 72}in`, printBackground: true, omitBackground: true, pageRanges: '1' } : { format: 'A4', printBackground: true, preferCSSPageSize: true }));
        await p.close();
        return out;
      }));
    } finally { await browser.close(); }
  },
};
