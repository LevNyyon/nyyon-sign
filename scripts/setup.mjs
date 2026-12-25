#!/usr/bin/env node
// npm run setup: puts Nyyon Sign on your own Cloudflare account and opens its setup page. Safe to run again: it updates.
//   npm run setup -- [--domain sign.example.com] [--name nyyon-sign] [--account <id>] [--login]
//   --login: only opens the login page with your key. Every question has a flag, so an AI agent can run this for you.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import dns from 'node:dns/promises';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { values: o } = parseArgs({ options: { domain: { type: 'string' }, name: { type: 'string' }, account: { type: 'string' }, login: { type: 'boolean' } } });
const step = s => console.log(`\n\x1b[1m${s}\x1b[0m`), die = s => { console.error(`\n${s}`); process.exit(1); };
const ask = async q => { if (!process.stdin.isTTY) return ''; const r = createInterface({ input: process.stdin, output: process.stdout }); const a = await r.question(q); r.close(); return a.trim(); };
const json = f => JSON.parse(readFileSync(f, 'utf8')), save = (f, v) => writeFileSync(f, `${JSON.stringify(v, null, 2)}\n`, { mode: 0o600 });
const open = url => { const [c, ...a] = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', url] : ['xdg-open', url]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); };

if (+process.versions.node.split('.')[0] < 22) die('This needs Node 22 or newer: https://nodejs.org');
const bin = 'node_modules/wrangler/bin/wrangler.js';
if (!o.login || !existsSync(bin)) { console.log('Getting what it needs...'); if (spawnSync('npm install --no-audit --no-fund --loglevel=error', { shell: true, stdio: 'inherit' }).status !== 0) die('npm install did not work. The reason is above.'); }
let account = o.account;
const wrangler = (args, { show = false } = {}) => {
  const r = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false', ...(show ? {} : { CI: '1', NO_COLOR: '1' }), ...(account ? { CLOUDFLARE_ACCOUNT_ID: account } : {}) } });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`, text: r.stdout || '' };
};
// what a new Cloudflare account still has to switch on by itself, and where
const dash = path => `https://dash.cloudflare.com/${account}/${path}`;
const HELP = [
  [/enable R2|10042/i, () => ['Cloudflare needs R2 (file storage) switched on once for your account. It is free up to 10 GB.', dash('r2/overview')]],
  [/CPU limits are not supported|100328/i, () => ['Nyyon Sign needs the Workers Paid plan (5 dollars a month): making a signed PDF takes more computing time than the free plan gives.', dash('workers/plans')]],
  [/workers\.dev subdomain|10063/i, () => ['Cloudflare needs you to choose a workers.dev name once. Open Workers & Pages and pick one.', dash('workers/onboarding')]],
];
async function must(args) {
  for (;;) {
    const r = wrangler(args); if (r.ok) return r;
    const h = HELP.find(([re]) => re.test(r.out))?.[1](); if (!h) die(`Cloudflare said:\n${r.out.trim()}\n\nFix that and run npm run setup again. It goes on where it stopped.`);
    console.log(`\n${h[0]}\n${h[1]}`); if (!process.stdin.isTTY) die('Do that, then run npm run setup again.');
    open(h[1]); await ask('Press Enter when it is done. ');
  }
}

const me = () => { const r = wrangler(['whoami', '--json']); try { return JSON.parse(r.text); } catch { return {}; } };
const enter = (cfg, key, email) => {
  const at = `${cfg.vars.URL}/start#${new URLSearchParams({ key, ...(email ? { email } : {}) })}`;
  open(at); console.log(`\nYour browser opens it. If not, open this yourself. It holds your key, so do not share it:\n${at}\n`);
};
if (o.login) { if (!existsSync('deploy.json') || !existsSync('.key')) die('Nothing is installed from this folder yet. Run: npm run setup'); enter(json('deploy.json'), json('.key').KEY); process.exit(); }

step('1. Cloudflare account');
let user = me();
if (!user.loggedIn) { console.log('Your browser opens to log in to Cloudflare. No account yet? Make one there, it is free.'); wrangler(['login'], { show: true }); user = me(); if (!user.loggedIn) die('Not logged in to Cloudflare. Run npm run setup again.'); }
const old = existsSync('deploy.json') && json('deploy.json');
account ||= old?.account_id;
if (!account && user.accounts.length > 1) {
  user.accounts.forEach((a, i) => console.log(`  ${i + 1}. ${a.name}`));
  account = user.accounts[+await ask('Which account? Write its number: ') - 1]?.id || die('Choose one of the accounts: --account <id>\n' + user.accounts.map(a => `  ${a.id}  ${a.name}`).join('\n'));
}
account ||= user.accounts[0]?.id;
if (old && old.account_id !== account) die('This folder is installed on another Cloudflare account. Use a new copy of the folder for a second install.');
console.log(`Using ${user.accounts.find(a => a.id === account)?.name || account}.`);

let cfg = old;
if (!cfg) {
  step('2. Your address');
  const name = (o.name || 'nyyon-sign').toLowerCase();
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(name)) die('The name can hold small letters, digits and dashes.');
  const has = () => JSON.parse(wrangler(['d1', 'list', '--json']).text || '[]').find(d => d.name === name);
  // never write over something that is already there
  if (has()) die(`There is already a "${name}" on this account. To update it, run this in the folder it was installed from. For a second one: npm run setup -- --name another-name`);
  const domain = (o.domain ?? await ask('Clients open their documents on this address. If your domain is on this Cloudflare account, write one\nlike sign.yourcompany.com. Or press Enter for a free workers.dev address: ')).toLowerCase().replace(/^https?:\/\/|\/.*$/g, '');
  if (domain && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) die('That is not a domain name.');
  step('3. Storage');
  await must(['r2', 'bucket', 'list']); // R2 has to be on before anything is made
  await must(['d1', 'create', name]);
  const base = json('wrangler.json');
  cfg = { ...base, name, account_id: account, d1_databases: [{ ...base.d1_databases[0], database_name: name, database_id: has().uuid }], r2_buckets: [{ ...base.r2_buckets[0], bucket_name: name }], ...(domain ? { routes: [{ pattern: domain, custom_domain: true }] } : {}), vars: { URL: domain ? `https://${domain}` : '' } };
  save('deploy.json', cfg); // from here on a second run goes on
  console.log('Done.');
}
// new code may bring new settings; what belongs to this install stays
const { name, account_id, d1_databases, r2_buckets, routes, vars } = cfg;
cfg = { ...json('wrangler.json'), name, account_id, d1_databases, r2_buckets, ...(routes ? { routes } : {}), vars, limits: { cpu_ms: 30000 } };
save('deploy.json', cfg);
const bucket = r2_buckets[0].bucket_name, buckets = (await must(['r2', 'bucket', 'list'])).out;
if (!new RegExp(`name:\\s+${bucket}\\s`).test(buckets)) await must(['r2', 'bucket', 'create', bucket]);
if (!existsSync('.key')) save('.key', { KEY: randomBytes(32).toString('base64url') });

step(old ? 'Updating' : '4. Installing');
await must(['d1', 'migrations', 'apply', 'DB', '--remote', '-c', 'deploy.json']);
const { out } = await must(['deploy', '-c', 'deploy.json', '--secrets-file', '.key']);
const url = vars.URL || out.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0] || die(`Installed, but the address was not found:\n${out}`);
if (!vars.URL) { cfg.vars = { URL: url }; save('deploy.json', cfg); }
process.stdout.write(`Waiting for ${url} `);
// asked too early, this computer would remember for half an hour that the address does not exist. So the domain's own name server is
// asked first, which remembers nothing. Some networks do not let that through: then a short wait has to do
const host = new URL(url).hostname, pause = s => new Promise(r => setTimeout(r, s * 1000));
const own = await (async () => { for (let z = host.split('.').slice(1); z.length > 1; z = z.slice(1)) { const ns = await dns.resolveNs(z.join('.')).catch(() => []); if (ns.length) { const r = new dns.Resolver({ timeout: 3000, tries: 1 }); r.setServers(await dns.resolve4(ns[0])); return r; } } })().catch(() => null);
if (!own) await pause(30);
for (let i = 0; own && i < 40; i++) { const r = await own.resolve4(host).then(() => 'there', e => e.code); if (r === 'there') break; if (r === 'ETIMEOUT' || r === 'ECONNREFUSED') { await pause(30); break; } process.stdout.write('.'); await pause(2); }
for (let i = 0; ; i++) {
  if (await fetch(`${url}/health`, { signal: AbortSignal.timeout(8000) }).then(r => r.ok, () => false)) break;
  if (i > 40) die('It is installed, but this computer does not see the address yet. A new one can take up to half an hour. Then run: npm run setup -- --login');
  process.stdout.write('.'); await new Promise(r => setTimeout(r, 3000));
}
console.log('ok');
if (old) console.log(`\nUpdated: ${url}/team\nTo log in with your key: npm run setup -- --login`);
else { step('5. The rest is in your browser: your company, your email, your signature, and a first document to yourself.'); enter(cfg, json('.key').KEY, user.email); }
