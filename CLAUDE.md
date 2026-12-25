# Nyyon Sign: notes for agents

An e-signature service for one company, on its own Cloudflare account: one Worker, D1, R2, Browser Rendering for the PDFs, the owner's
Google mailbox with an app password. Pure code. **No AI in it, keep it that way.**

**If the person says "set me up"**
1. Node 22 or newer. `npm run setup` installs the rest.
2. Ask them one thing: which address. `sign.theircompany.com` if that domain is on their Cloudflare account, or a free workers.dev one.
3. `npm run setup -- --domain <domain>` (`--domain ""` for workers.dev). With several Cloudflare accounts it lists them: ask, then add
   `--account <id>`. It opens a Cloudflare login in their browser when needed. It says so when they have to switch something on (the paid
   plan, R2): that is theirs to do. Then run it again, it goes on where it stopped.
4. The setup page opens by itself. They fill it in: company, Google email with an app password, signature, sample. Never ask for their app password or their key in
   the chat, and never print `.key`.

**Sending for them**: `node scripts/sign.mjs pdf <file.pdf> --client ... --name ... --email ...` makes a draft. `send <id>` puts the owner's
saved signature on the document and emails the client: run it only when they said so for that document.

| Page | What |
|---|---|
| `/s/<token>` | The client: read, ask, sign, get the copy. `/quiet` stops the reminders |
| `/team` | Every document. Login by email link, for the owner and the teammates |
| `/team/setup` | The first five minutes, and the settings afterwards |
| `/start` | Login with the install key: the first time, and when email does not work |
| `/verify` (also `/`) | Is this PDF the original. The file stays in the visitor's browser |

**Layers**: `gateways` (mailbox, storage, printer), `tools` (one job each), `workflows` (`desk`, `chores` every 5 minutes, `finish` after a signature),
`modules` (the pages), `lib/knowledge.js` (the rules), `lib/words.js` (every word a client reads).

**How it works**
- A document is frozen as a draft: PDF in R2, SHA-256 in the database. A signature is tied to that fingerprint. A change means a new document.
- `public/fields.js` finds the signature lines by rules. None found: `freeze_pdf.js` adds a page. On a draft's preview a field can be dragged.
- `events` is the record on the certificate: only add to it. `notices` is claimed before a message goes out, so nothing goes twice.
- "Opened" is counted by the page's own script, so mail scanners do not count.
- The signed PDF is made while the client's page waits for `/state`, not after the answer to `/sign`: Cloudflare cuts work off 30 seconds
  after an answer. If the client leaves early, the timer does it. A failure is tried again, 12 times, then the owner gets an email.
- Email is Google only, `smtp.gmail.com`. Google cancels app passwords when the account's password changes: `notify.js` sees the refusal and
  the team page asks for a new one (`mail_broken`). `SMTP_HOST` in `.dev.vars` points it at a test server, port 465, for local work.
- The mailbox password is encrypted with `KEY`. `KEY` is the Worker's one secret, its copy is `.key`.
- `wrangler.json` is the template. `deploy.json` is this install, written by `scripts/setup.mjs`, never in git.
- The installer waits until the domain's own name server knows the new address before it opens it. Do not simplify that away: a computer that
  asks too early remembers "not found" for half an hour.

**Run it here**: copy `.dev.vars.example` to `.dev.vars`, `npm run dev`, open http://localhost:8828/start#key=local-key. It sends real email through
the mailbox you connect. `npm run check` before every ship: the reminder clock, the words, the field finder. Ship with `npm run setup`.
