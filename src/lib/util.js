export const now = () => new Date().toISOString();
export const iso = t => new Date(t).toISOString();
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const js = v => JSON.stringify(v).replace(/</g, '\\u003c');
export const rand = (n = 18) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' })[c]);
export const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? new TextEncoder().encode(s) : s))].map(b => b.toString(16).padStart(2, '0')).join('');
export const go = (to, headers = {}) => new Response(null, { status: 303, headers: { location: to, ...headers } });
export const isTz = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return !!tz; } catch { return false; } };
export const cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// NS-7K2M-Q4XR: no letters that look alike
export const newId = () => { const a = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', c = [...crypto.getRandomValues(new Uint8Array(8))].map(b => a[b % a.length]).join(''); return `NS-${c.slice(0, 4)}-${c.slice(4)}`; };
export const isPng = s => /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s || '') && s.length < 400000;
export class Refused extends Error {} // a reason the person can read; anything else is "Something went wrong"
export const need = (ok, msg) => { if (!ok) throw new Refused(msg); };
export const isEmail = s => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(s);
export const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// the mailbox password at rest: AES-GCM with a key made from KEY, which is not in the database
const aes = async key => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mail:${key}`)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function lock(key, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); return `${b64(iv)}.${b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), new TextEncoder().encode(text))))}`; }
export async function unlock(key, box) { const [iv, data] = box.split('.').map(un64); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aes(key), data)); }
