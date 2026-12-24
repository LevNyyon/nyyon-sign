// WORKFLOW finish: after a signature. Make the PDF, send both copies. Runs while the client's page waits, and from the timer until it worked.
import { GATEWAYS } from '../gateways/index.js';
import { pdfKey } from '../gateways/files.js';
import { seal } from '../tools/seal.js';
import { notify, tellOwner } from '../tools/notify.js';
import { getEnvelope, record } from '../tools/record.js';
import { SEAL_TRIES } from '../lib/knowledge.js';
import { iso, now } from '../lib/util.js';

export async function finish(env, id) {
  // one run at a time: a claim older than 90 seconds is a run that died
  const mine = (await env.DB.prepare("UPDATE envelopes SET seal_at = ?1, seal_tries = seal_tries + 1 WHERE id = ?2 AND status = 'signed' AND mailed_at IS NULL AND seal_tries < ?3 AND (seal_at IS NULL OR seal_at < ?4)").bind(now(), id, SEAL_TRIES, iso(Date.now() - 90000)).run()).meta.changes;
  if (!mine) return;
  let e = await getEnvelope(env, id);
  try {
    const bytes = e.sealed_at ? await GATEWAYS.files.bytes(env, pdfKey(id)) : await seal(env, e);
    e = await getEnvelope(env, id);
    const files = [{ name: `${e.title.replace(/[\\/:*?"<>|]/g, ' ')} (signed).pdf`, bytes }], who = JSON.parse(e.signer);
    const r = await notify(env, e, 'done', { files });
    if (r.error) { await env.DB.prepare("DELETE FROM notices WHERE envelope_id = ? AND step = 'done'").bind(id).run(); throw new Error(`the copy did not go out: ${r.error}`); }
    await tellOwner(env, e, { subject: `Signed: ${e.title}`, heading: `${who.name} signed`, paras: ['The signed copy is attached. The client got the same one.'], files });
    await env.DB.prepare('UPDATE envelopes SET mailed_at = ? WHERE id = ?').bind(now(), id).run();
  } catch (x) {
    console.log('finish failed', id, x.stack || x.message);
    await record(env, id, 'seal.failed', {}, x.message);
    if (e.seal_tries === SEAL_TRIES) await tellOwner(env, e, { subject: `Needs a look: signed copy of ${e.title}`, heading: 'The client has no signed copy yet', paras: ['The signature itself is saved. Making the PDF or sending it failed every time.', x.message] });
    else await env.DB.prepare('UPDATE envelopes SET seal_at = ? WHERE id = ?').bind(iso(Date.now() - 60000), id).run();
  }
}
