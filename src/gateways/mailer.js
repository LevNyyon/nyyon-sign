// GATEWAY mailer: the company's own Google mailbox, over SMTP with an app password. The card: where the envelope stands, the facts, one button.
import nodemailer from 'nodemailer';
import tls from 'node:tls';
import { Buffer } from 'node:buffer';
import { resolveMx } from 'node:dns/promises';
import { esc, unlock } from '../lib/util.js';

// We open the socket ourselves, by name: a Worker checks the certificate against the name the socket was opened with, and nodemailer opens by IP.
const socket = host => new Promise((ok, no) => { const s = tls.connect({ host, port: 465, servername: host }, () => ok(s)); s.once('error', no); });
async function transport(env) {
  const host = env.SMTP_HOST || 'smtp.gmail.com', pass = await unlock(env.KEY, env.S.mail_pass); // SMTP_HOST: only for a test server
  return nodemailer.createTransport({ host, port: 465, secure: true, secured: true, connection: await socket(host), auth: { user: env.S.mail_from, pass }, greetingTimeout: 10000, socketTimeout: 30000 });
}
// Gmail, or a company domain whose mail Google receives. A company with a mail filter in front of Google looks like it is not, so this only explains a refusal
export const isGoogle = async email => { const d = email.split('@')[1]; return /^(gmail|googlemail)\.com$/.test(d) || (await resolveMx(d).catch(() => [])).some(m => /google(mail)?\.com$/i.test(m.exchange)); };
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif", MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace";

export default {
  slug: 'mailer', service: 'Gmail SMTP',
  // stages: { names, at }: at = how many are done; facts: [[label, value]]; button, links: { label, url }; files: [{ name, bytes }]
  async call(env, { from, replyTo, to, subject, heading, paras = [], stages, facts = [], button, links = [], foot = '', dir = 'ltr', files = [] }) {
    const side = dir === 'rtl' ? 'right' : 'left', other = dir === 'rtl' ? 'left' : 'right';
    const html = `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#FAFAF9"><div dir="${dir}" style="background:#FAFAF9;padding:32px 16px;text-align:${side}"><div style="max-width:540px;margin:0 auto">
<div style="font:600 15px/1.2 ${FONT};color:#0A0A0A;margin:0 4px 16px">${esc(env.S.company || 'Nyyon Sign')}</div>
<div style="background:#FFFFFF;border:1px solid #E7E5E4;border-radius:10px;padding:28px">
${stages ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 26px;table-layout:fixed"><tr>${stages.names.map((n, i) => `<td style="padding-${other}:${i < stages.names.length - 1 ? 6 : 0}px"><div style="height:4px;font-size:0;background:${i < stages.at ? '#0A0A0A' : '#E7E5E4'}">&nbsp;</div><div style="font:500 12px/1.3 ${FONT};color:${i < stages.at ? '#0A0A0A' : '#78716C'};padding-top:8px">${esc(n)}</div></td>`).join('')}</tr></table>` : ''}
<h1 style="margin:0 0 14px;font:600 22px/1.3 ${FONT};color:#0A0A0A">${esc(heading)}</h1>
${paras.map(t => `<p style="margin:0 0 14px;font:15px/1.6 ${FONT};color:#3F3F46">${esc(t).replace(/\n/g, '<br>')}</p>`).join('')}
${facts.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;border-top:1px solid #E7E5E4">${facts.map(([k, v]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #E7E5E4;font:13px/1.4 ${FONT};color:#78716C">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #E7E5E4;font:500 13px/1.4 ${/^NS-/.test(v) ? MONO : FONT};color:#0A0A0A;text-align:${other}">${esc(v)}</td></tr>`).join('')}</table>` : ''}
${button ? `<a href="${esc(button.url)}" style="display:block;text-align:center;background:#0A0A0A;border-radius:6px;padding:15px 24px;font:600 15px/1 ${FONT};color:#FFFFFF;text-decoration:none">${esc(button.label)}</a>` : ''}
</div><div style="padding:18px 4px 0;font:12px/1.7 ${FONT};color:#78716C">${esc(foot)}${links.length ? `<br>${links.map(l => `<a href="${esc(l.url)}" style="color:#78716C">${esc(l.label)}</a>`).join(' &nbsp; ')}` : ''}</div></div></div></body></html>`;
    const text = [heading, ...paras, facts.map(f => f.join(': ')).join('\n'), ...[button, ...links].filter(Boolean).map(l => `${l.label}: ${l.url}`), foot].filter(Boolean).join('\n\n');
    try {
      await (await transport(env)).sendMail({ from: { name: from || env.S.company || 'Nyyon Sign', address: env.S.mail_from }, to, subject, html, text, ...(replyTo ? { replyTo } : {}), attachments: files.map(f => ({ content: Buffer.from(f.bytes), filename: f.name, contentType: 'application/pdf' })) });
      return { ok: true };
    } catch (e) { return { error: e.message.split('\n')[0], code: e.code }; }
  },
};
