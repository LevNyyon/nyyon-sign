#!/usr/bin/env node
// Nyyon Sign from the command line, for you or your AI agent. It uses deploy.json and .key of this folder.
//   pdf <file.pdf> --client "Acme Inc" --name "Who signs" --email a@b.com [--title "..."] [--lang en|he] [--days 7] [--tz America/New_York]
//       finds the signature lines, or adds an acceptance page. A draft: nothing is sent.
//   list | send <id> | remind <id> | extend <id> | cancel <id>
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
const { positionals: [cmd, x], values: o } = parseArgs({ allowPositionals: true, options: Object.fromEntries(['email', 'title', 'days', 'lang', 'tz', 'client', 'name', 'company'].map(k => [k, { type: 'string' }])) });
const of = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), base = process.env.SIGN_URL || of('deploy.json').vars.URL, key = process.env.SIGN_KEY || of('.key').KEY;
const call = async (path, body) => { const r = await fetch(`${base}/api/envelopes${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), j = await r.json().catch(() => ({ msg: r.status })); if (!r.ok) { console.error(j.msg); process.exit(1); } return j; };
if (cmd === 'pdf' && x && o.email && o.name && o.client) {
  const P = await import('pdfjs-dist/legacy/build/pdf.mjs'), { findFields, pagesOf } = await import('../public/fields.js'), bytes = readFileSync(x);
  const found = findFields(await pagesOf(await P.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise), o.company), at = [...new Set(found.fields.filter(f => /signature/.test(f.f)).map(f => f.page + 1))];
  console.log(at.length ? `signature lines on page ${at.join(', ')}` : 'no signature lines: an acceptance page is added');
  console.log(await call('', { title: o.title || basename(x, '.pdf').replace(/[-_]+/g, ' '), client: o.client, contact: o.name, email: o.email, days: o.days, tz: o.tz, lang: o.lang || (/[\u0590-\u05FF]{3}/.test(found.text) ? 'he' : undefined), docs: [{ pdf: bytes.toString('base64'), ...found }] }));
} else if (cmd === 'list') console.table((await call('')).map(({ preview, ...e }) => e));
else if (['send', 'remind', 'extend', 'cancel'].includes(cmd) && x) console.log(await call(`/${x}/${cmd}`, {}));
else { console.error('usage: sign.mjs pdf <file.pdf> --client "Acme" --name "Who signs" --email a@b.com | list | send|remind|extend|cancel <id>'); process.exit(2); }
