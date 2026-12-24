# Nyyon Sign

**Your own e-signature service.** Upload a PDF, your client signs it online, and it chases them until they do. Both sides get the
signed copy with a certificate. It runs on your own Cloudflare account, in your company's name, and sends from your own Google mailbox.
No AI in it and no price per document. Site: [sign.nyyon.com](https://sign.nyyon.com)

![The page your client signs on](docs/sign.jpg)

## What you get

- **Any PDF.** It finds the Signature, Name, Title and Date lines by itself. A PDF without them gets a signature page at the end.
- **It follows up.** After 4 hours, every day, two days before the end, one day, the last hours. Only between 9:00 and 20:00 on your
  client's working days, and it knows whether they opened the document. It stops when they sign.
- **Your client** reads, asks a question, signs with a finger or by typing, or declines. On a phone or a computer, without an account.
- **The signed copy** goes to both sides, with a certificate: who signed, when, from where, and the document's fingerprint. Anyone can
  check on your address whether a signed PDF was changed.
- **You** see every document in one place: sent, opened, signed, what happened and which reminders are ahead.
- English and Hebrew. Teammates sign with their own signature.

## Install

You need [Node 22 or newer](https://nodejs.org) and a [Cloudflare](https://dash.cloudflare.com/sign-up) account on the Workers Paid
plan, 5 dollars a month for the whole account. The free plan does not give enough computing time to make a signed PDF. And a Gmail or
Google Workspace address with 2-Step Verification on, to send from.

```bash
git clone https://github.com/LevNyyon/nyyon-sign
cd nyyon-sign
npm run setup
```

It logs you in to Cloudflare, asks which address you want (`sign.yourcompany.com` if your domain is on Cloudflare, or a free
`workers.dev` one), installs everything, and opens the setup page. There, about five minutes:

1. **Your company**: the name your clients see, time zone, language.
2. **Your Google email**: Gmail or Google Workspace. The page walks you through making an app password, and sends a test email with it.
3. **Your signature**: draw it or type it.
4. **Try it on yourself**: you get a sample document, and sign it like a client would.

![The setup page](docs/setup.jpg)

No git? [Download it](https://github.com/LevNyyon/nyyon-sign/archive/refs/heads/main.zip), unzip, and run `npm run setup` in that folder.

Or open the folder in Claude Code (or another coding agent) and say "set me up".

## Use

Your address with `/team` at the end: **New document**, choose the PDF, check the preview, **Sign and send**. Or from the command line:

```bash
node scripts/sign.mjs pdf offer.pdf --client "Acme Inc" --name "Ann Lee" --email ann@acme.com
```

That makes a draft and sends nothing. `list`, `send <id>`, `remind <id>`, `extend <id>` and `cancel <id>` do the rest.

## Good to know

- **Update**: `git pull`, then `npm run setup`. Your documents and settings stay.
- **Locked out**, or email stopped working: `npm run setup -- --login`.
- **Keep `deploy.json` and `.key`.** They belong to your install and are not in git. Without them you cannot update it. The key opens everything.
- **Your documents** are in your own Cloudflare storage. The bucket has no public address. A client's link opens only their document.
- **You changed your Google password?** Google then cancels app passwords. The documents page says so: make a new one and paste it in the settings.
- **Sending limits** are Google's, per mailbox and day.
- **Change** the reminder times in `src/lib/knowledge.js` and the words in `src/lib/words.js`, then `npm run check` and `npm run setup`.
  A new language is one more block in `words.js`.
- **Remove it**: delete the Worker, the D1 database and the R2 bucket, all called `nyyon-sign`, in the Cloudflare dashboard.

## Is it legally binding?

It makes a simple electronic signature with a record of who, when and how. In many countries that is enough for ordinary business
agreements. Some documents need more, for example a qualified signature in the EU, or a notary. This is software, not legal advice: ask a
lawyer about documents that matter.

## License

MIT, by [Nyyon](https://nyyon.com). `public/vendor` holds [PDF.js](https://mozilla.github.io/pdf.js/) by Mozilla, Apache 2.0.
