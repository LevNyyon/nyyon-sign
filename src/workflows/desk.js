// WORKFLOW desk: what the team can do with an envelope, from the team page or the command line.
import { close, extend, open, undoOpen } from '../tools/envelope.js';
import { notify } from '../tools/notify.js';
import { Refused } from '../lib/util.js';
import { getEnvelope } from '../tools/record.js';
import { DEFAULTS } from '../lib/knowledge.js';
export async function act(env, id, what, by, trace) {
  const was = await getEnvelope(env, id);
  if (!was) throw new Refused('No such envelope.');
  if (what === 'send') {
    const s = await open(env, was, by, trace), r = await notify(env, s, 'request');
    if (r.error) { await undoOpen(env, s); throw new Refused(`The email did not go out: ${r.error}`); }
  } else if (what === 'remind' || what === 'extend') {
    const e = what === 'extend' ? await extend(env, was, DEFAULTS.more, trace) : was;
    if (e.status !== 'sent') throw new Refused('Only a sent one can be reminded.');
    const r = await notify(env, e, `manual:${new Date().toISOString().slice(0, 16)}`);
    if (r.error || r.skipped) throw new Refused(r.error ? `The email did not go out: ${r.error}` : 'A reminder went out this minute.');
  } else if (what === 'cancel') { const c = await close(env, was, 'canceled', trace); if (c?.sent_at) await notify(env, c, 'canceled'); }
  else throw new Refused('Unknown action.');
  return getEnvelope(env, id);
}
