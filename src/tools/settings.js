// TOOL settings: what the setup page saves. One company per install.
import { DEFAULTS } from '../lib/knowledge.js';
export async function settings(env) {
  const S = { ...DEFAULTS, ...Object.fromEntries((await env.DB.prepare('SELECT k, v FROM settings').all()).results.map(r => [r.k, r.v])) };
  S.days = +S.days; S.team = [S.owner, ...(S.team || '').split(',')].filter(Boolean);
  return S;
}
export const save = (env, o) => env.DB.batch(Object.entries(o).map(([k, v]) => env.DB.prepare('INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)').bind(k, String(v))));
