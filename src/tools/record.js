// TOOL record: one line in what happened to an envelope. Read back on the certificate, so it is only ever added to.
import { now } from '../lib/util.js';
export const traceOf = req => ({ ip: req.headers.get('cf-connecting-ip') || '', country: req.cf?.country || '', agent: (req.headers.get('user-agent') || '').slice(0, 300) });
export const record = (env, id, kind, { ip = null, country = null, agent = null } = {}, detail = '', at = now()) =>
  env.DB.prepare('INSERT INTO events (envelope_id, at, kind, ip, country, agent, detail) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, at, kind, ip, country, agent, String(detail || '').slice(0, 1000)).run();
export const getEnvelope = (env, id) => env.DB.prepare('SELECT * FROM envelopes WHERE id = ?').bind(String(id || '')).first();
