// The rules, all in one place. Change a value here, run `npm run check`, then `npm run setup` to ship it.
// What an install starts with. The setup page changes these. more: the days one click adds to a deadline.
export const DEFAULTS = { company: '', lang: 'en', tz: 'UTC', days: 7, more: 7 };

// When a reminder goes out. after: hours since it was sent. opened: hours since they first opened it. before: hours to the deadline.
// only: 'unopened' = just for people who have not looked yet. gap: hours of silence needed before it.
// The link closes at 20:00, so before: 58 and 34 is 10:00, two days and one day ahead. left: only on the day it is true: after a weekend
// "one day left" would be said on the last day, so another text goes instead.
// When several are due at once (a weekend passed), only the latest goes out and the rest are dropped: never a burst.
export const REMINDERS = [
  { id: 'h4', after: 4, only: 'unopened', gap: 3 },
  { id: 'open', opened: 2, gap: 2 },
  ...[1, 2, 3, 4, 5, 6, 7, 9, 11].map(d => ({ id: `d${d}`, after: d * 24, gap: 16 })),
  { id: 'b48', before: 58, gap: 12, left: 2 },
  { id: 'b24', before: 34, gap: 12, left: 1 },
  { id: 'b4', before: 4, gap: 3 },
];
export const ASK = { hold: 24, max: 10 }; // hours without reminders after a client's question, and how many questions one link takes

// Reminders only at these hours, their time. Weekend: Friday from `fri` and Saturday in Israel, Saturday and Sunday elsewhere.
export const DAY = { from: 9, to: 20, fri: 14, israel: ['Asia/Jerusalem', 'Asia/Tel_Aviv'] };
export const DEADLINE_HOUR = 20; // the link closes at this hour, their time, on a working day

// Left open in a document: [COMPANY LEGAL NAME], or "between ____". Such a document does not go out.
export const OPEN_BLANK = /\[[A-Z][A-Z\s]{3,}\]|between _{5,}/;
// The client's link gives the signed copy this many days, then only the team can open it. They have it by email.
export const COPY_DAYS = 30;

export const SEAL_TRIES = 12;
export const LIMITS = { docs: 4, pdfBytes: 10e6, pages: 60, fields: 40 };
