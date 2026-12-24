-- One envelope = what one client signs: a frozen document. token is the client's private link.
CREATE TABLE envelopes (
  id TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, signed, declined, expired, canceled
  title TEXT NOT NULL, client TEXT NOT NULL, contact TEXT NOT NULL, email TEXT NOT NULL, lang TEXT NOT NULL, tz TEXT NOT NULL, days INTEGER NOT NULL, -- contact: the person who signs
  docs TEXT NOT NULL, sha TEXT NOT NULL, -- docs: [{ title, sha, pages, fields }]; sha: over all documents
  created_at TEXT NOT NULL, sent_at TEXT, from_at TEXT, expires_at TEXT, opened_at TEXT, signed_at TEXT, closed_at TEXT,
  quiet_at TEXT, asked_at TEXT, -- quiet: no more reminders; asked: their last question, reminders hold for a day; from: start of this round of reminders
  provider TEXT, signer TEXT, -- who signed, as JSON: { name, title, at, ip, ... }
  seal_at TEXT, seal_tries INTEGER NOT NULL DEFAULT 0, sealed_at TEXT, pdf_sha TEXT, mailed_at TEXT
);
CREATE INDEX envelopes_status ON envelopes (status);
CREATE INDEX envelopes_pdf ON envelopes (pdf_sha);
-- the record of what happened. Rows are only ever added.
CREATE TABLE events (n INTEGER PRIMARY KEY AUTOINCREMENT, envelope_id TEXT NOT NULL, at TEXT NOT NULL, kind TEXT NOT NULL, ip TEXT, country TEXT, agent TEXT, detail TEXT);
CREATE INDEX events_env ON events (envelope_id, n);
-- one row per message, claimed before it goes out, so two runs never send it twice
CREATE TABLE notices (envelope_id TEXT NOT NULL, step TEXT NOT NULL, channel TEXT NOT NULL, at TEXT NOT NULL, result TEXT, PRIMARY KEY (envelope_id, step, channel));
CREATE TABLE logins (hash TEXT PRIMARY KEY, kind TEXT NOT NULL, email TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE people (email TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL, signature TEXT NOT NULL, at TEXT NOT NULL); -- the team's saved signatures
CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL); -- what the setup page saves; the mailbox password is encrypted with KEY
