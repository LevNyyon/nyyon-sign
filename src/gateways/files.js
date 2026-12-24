// GATEWAY files: the bucket (R2) with the frozen documents and the signed copies.
export const docKey = (id, n, ext = 'pdf') => `${id}/doc-${n}.${ext}`; // the pdf, with its words next to it in txt
export const pdfKey = id => `${id}/signed.pdf`;
export default {
  slug: 'files', service: 'Cloudflare R2',
  put: (env, key, body) => env.FILES.put(key, body),
  text: async (env, key) => { const o = await env.FILES.get(key); if (!o) throw new Error(`${key} is missing`); return o.text(); },
  bytes: async (env, key) => { const o = await env.FILES.get(key); if (!o) throw new Error(`${key} is missing`); return new Uint8Array(await o.arrayBuffer()); },
};
