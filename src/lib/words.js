// Every word a client reads. {co} is the company, the other {x} are filled in by say(). A new language: copy `en`, translate, add its `label`.
const W = {
  en: {
    label: 'English', dir: 'ltr', locale: 'en-GB',
    id: 'Envelope', doc: 'Document', of: 'of', review: 'Review', sign: 'Sign', done: 'Done',
    hello: 'Ready for your signature', intro: 'Prepared for {client} by {co}. Read it, then sign at the end. Signing takes about two minutes.',
    sample: { title: 'Sample agreement', text: ['This is a sample from {co}. It creates no obligation for anyone.', 'It shows how signing works: read the document, sign it, and both sides receive the signed copy by email with a certificate that shows who signed and when.', 'This document has no signature lines of its own, so a page for the signatures was added at the end.'] },
    until: 'Open until {date}', signedBy: 'Already signed by {name} for {co}', start: 'Go to signature',
    name: 'Full name', title: 'Your title', draw: 'Draw', type: 'Type', clear: 'Clear', signature: 'Your signature', drawHint: 'Sign here with your finger or mouse',
    agree: 'I have read the documents, I agree to them, and I agree to sign electronically. I am allowed to sign for the client named in them.',
    go: 'Sign and finish', going: 'Signing', decline: 'Decline', declineAsk: 'Decline to sign?', declineWhy: 'Reason', optional: 'Optional', declineGo: 'Decline the documents', print: 'Fingerprint', printWhy: 'This code belongs to this exact version. If one letter changes, the code changes.',
    needSig: 'Please add your signature.', needAll: 'Please fill in every field.', needAgree: 'Please tick the box to agree.', failed: 'That did not go through. Please try again.',
    okTitle: 'Signed. Thank you, {name}', okWait: 'Your signed copy is being prepared. This page updates by itself.', okText: 'A signed copy is also on its way to {email}.', get: 'Download signed copy',
    okNext: '{by} has your signature and will take it from here.', getDoc: 'Download',
    ask: 'Ask a question or request a change', askWhat: 'What would you like to know or change?', askGo: 'Send to {by}', askNote: 'You get the answer by email. This does not decline anything.', askDone: 'Your message was sent', askText: '{by} will answer you by email. You can still sign with the same link until {date}.', askTitle: 'That was not sent', askFull: 'Please reply to any of our emails instead. It reaches {by}.',
    noTitle: 'You declined these documents', noText: '{co} has been told and no more reminders will be sent.',
    lateTitle: 'This link has expired', lateText: 'Reply to any of our emails and we will open it again.', offTitle: 'These documents were withdrawn', offText: 'Nothing is needed from you.',
    quietTitle: 'Stop the reminders?', quietText: 'You can still sign with the same link until {date}.', quietGo: 'Stop reminders', quietDone: 'Reminders are off', back: 'Back to the documents',
    mail: {
      auto: 'Automated message from {co}. Reply to reach a person.', stop: 'Stop reminders', button: 'Review and sign', due: 'Sign by', left: 'Time left', days: '{n} days', day: '1 day', today: 'Closes today', status: 'Status', st: { sent: 'Waiting for you', opened: 'Opened, not signed', done: 'Completed', expired: 'Expired', canceled: 'Withdrawn' }, stages: ['Sent', 'Opened', 'Signed', 'Completed'],
      request: { s: 'Please sign: {title}', h: 'Your documents are ready to sign', p: ['Hi {name},', '{by} from {co} sent you {title}. You can read it, ask a question and sign it online, on a phone or a computer. No account and no printing.'] },
      h4: { s: 'Waiting for your signature: {title}', h: 'Your documents have not been opened yet', p: ['A quick heads up in case the first email got buried. Reading and signing takes about two minutes.'] },
      open: { s: 'Finish signing: {title}', h: 'One step left', p: ['You opened the documents and the signature is still missing. Everything is where you left it.'] },
      newSet: [ // not opened
        { s: 'Reminder: {title} is waiting for you', h: 'Waiting for your review', p: ['The documents are ready and have not been opened yet.'] },
        { s: 'Action needed: review {title}', h: 'Please review your documents', p: ['The documents have not been opened yet. Reading and signing takes about two minutes.'] },
        { s: 'Still unopened: {title}', h: 'Did this reach you?', p: ['The documents are still unopened. If someone else should sign, reply with their email and we will send it to them.'] },
      ],
      seenSet: [ // opened, not signed
        { s: 'Reminder: {title} needs your signature', h: 'Your signature is still missing', p: ['You have already opened the documents. Only the signature is left.'] },
        { s: 'Action needed: sign {title}', h: 'Ready when you are', p: ['Everything is prepared on our side. Only your signature is missing.'] },
        { s: 'Any questions about {title}?', h: 'Is something holding this up?', p: ['If a line in the documents needs a change, reply to this email and tell us which one. If all is well, you can sign now.'] },
      ],
      b48: { s: 'Two days left to sign: {title}', h: 'Two days left', p: ['The signing link closes on {date}.'] },
      b24: { s: 'One day left to sign: {title}', h: 'One day left', p: ['The signing link closes on {date}. After that we need to send you a new one.'] },
      b4: { s: 'Closes today: {title}', h: 'A few hours left', p: ['This is the last reminder. The signing link closes on {date}.'] },
      manual: { s: 'Reminder: please sign {title}', h: 'Your signature is needed', p: ['The documents are waiting for you.'] },
      done: { s: 'Completed: {title}', h: 'Everyone has signed', p: ['The signed copy is attached, with a certificate that shows who signed and when. Keep it for your records.'], b: 'Open signed copy' },
      expired: { s: 'Expired: {title}', h: 'The signing link has closed', p: ['The documents were not signed in time. Reply to this email if you still want to sign and we will open the link again.'] },
      canceled: { s: 'Withdrawn: {title}', h: 'These documents were withdrawn', p: ['{co} withdrew the documents. Nothing is needed from you.'] },
    },
    accept: { title: 'Acceptance', text: '{client} accepts this document and its terms. It is binding once both sides have signed.', signature: 'Signature', date: 'Date' }, signHere: 'Sign here',
    cert: { title: 'Signature certificate', docs: 'Documents', parties: 'Signed by', log: 'What happened', for: 'for', email: 'Email', time: 'Signed at', ip: 'IP address', device: 'Device', note: 'Fingerprints are SHA-256. A signed file can be checked at {url}.', kinds: { created: 'Prepared', sent: 'Sent to {email}', opened: 'Opened by the client', agreed: 'Agreed to sign electronically', provider: 'Signed for {co}', client: 'Signed by the client', reminder: 'Reminder sent' } },
  },
  he: {
    label: 'Hebrew', dir: 'rtl', locale: 'he-IL',
    id: 'מעטפה', doc: 'מסמך', of: 'מתוך', review: 'קריאה', sign: 'חתימה', done: 'סיום',
    hello: 'המסמכים מוכנים לחתימה', intro: 'הוכן עבור {client} על ידי {co}. קוראים, וחותמים בסוף. החתימה לוקחת כשתי דקות.',
    sample: { title: 'הסכם לדוגמה', text: ['זה מסמך לדוגמה של {co}. הוא לא יוצר שום התחייבות לאף צד.', 'הוא מראה איך החתימה עובדת: קוראים, חותמים, ושני הצדדים מקבלים במייל עותק חתום עם אישור שמראה מי חתם ומתי.', 'במסמך הזה אין שורות חתימה, ולכן נוסף בסופו עמוד לחתימות.'] },
    until: 'פתוח עד {date}', signedBy: 'כבר נחתם על ידי {name} בשם {co}', start: 'מעבר לחתימה',
    name: 'שם מלא', title: 'תפקיד', draw: 'ציור', type: 'הקלדה', clear: 'ניקוי', signature: 'החתימה שלך', drawHint: 'חותמים כאן עם האצבע או העכבר',
    agree: 'קראתי את המסמכים, אני מסכים/ה להם ומסכים/ה לחתום באופן אלקטרוני. יש לי סמכות לחתום בשם הלקוח המופיע בהם.',
    go: 'חתימה וסיום', going: 'חותמים', decline: 'סירוב', declineAsk: 'לסרב לחתום?', declineWhy: 'סיבה', optional: 'לא חובה', declineGo: 'סירוב למסמכים', print: 'טביעת אצבע', printWhy: 'הקוד שייך בדיוק לגרסה הזאת. אם אות אחת משתנה, הקוד משתנה.',
    needSig: 'נא להוסיף חתימה.', needAll: 'נא למלא את כל השדות.', needAgree: 'נא לסמן את תיבת ההסכמה.', failed: 'הפעולה לא הושלמה. נא לנסות שוב.',
    okTitle: 'נחתם. תודה, {name}', okWait: 'העותק החתום בהכנה. הדף מתעדכן לבד.', okText: 'עותק חתום בדרך גם אל {email}.', get: 'הורדת העותק החתום',
    okNext: 'החתימה שלך הגיעה אל {by}, והטיפול ממשיך משם.', getDoc: 'הורדה',
    ask: 'שאלה או בקשה לשינוי', askWhat: 'מה חשוב לך לדעת או לשנות?', askGo: 'שליחה אל {by}', askNote: 'התשובה תגיע במייל. זה לא סירוב.', askDone: 'ההודעה נשלחה', askText: 'התשובה מ-{by} תגיע במייל. אפשר עדיין לחתום באותו קישור עד {date}.', askTitle: 'ההודעה לא נשלחה', askFull: 'אפשר להשיב לכל אחד מהמיילים שלנו, וזה מגיע אל {by}.',
    noTitle: 'סירבת לחתום על המסמכים', noText: '{co} קיבלה על כך הודעה ולא יישלחו עוד תזכורות.',
    lateTitle: 'תוקף הקישור פג', lateText: 'אפשר להשיב לכל אחד מהמיילים שלנו ונפתח אותו מחדש.', offTitle: 'המסמכים בוטלו', offText: 'אין צורך לעשות דבר.',
    quietTitle: 'להפסיק את התזכורות?', quietText: 'אפשר עדיין לחתום באותו קישור עד {date}.', quietGo: 'הפסקת התזכורות', quietDone: 'התזכורות הופסקו', back: 'חזרה למסמכים',
    mail: {
      auto: 'הודעה אוטומטית מ-{co}. תשובה למייל הזה מגיעה לאדם.', stop: 'הפסקת תזכורות', button: 'קריאה וחתימה', due: 'לחתום עד', left: 'זמן שנותר', days: '{n} ימים', day: 'יום אחד', today: 'נסגר היום', status: 'מצב', st: { sent: 'ממתין לך', opened: 'נפתח, עוד לא נחתם', done: 'הושלם', expired: 'פג תוקף', canceled: 'בוטל' }, stages: ['נשלח', 'נפתח', 'נחתם', 'הושלם'],
      request: { s: 'לחתימה: {title}', h: 'המסמכים מוכנים לחתימה', p: ['שלום {name},', 'קיבלת מ-{by}, {co}, את {title}. אפשר לקרוא, לשאול ולחתום אונליין, מהטלפון או מהמחשב, בלי הרשמה ובלי להדפיס.'] },
      h4: { s: 'ממתין לחתימה שלך: {title}', h: 'המסמכים עוד לא נפתחו', p: ['תזכורת קצרה, למקרה שהמייל הראשון הלך לאיבוד. הקריאה והחתימה לוקחות כשתי דקות.'] },
      open: { s: 'נשאר רק לחתום: {title}', h: 'נשאר צעד אחד', p: ['המסמכים נפתחו והחתימה עדיין חסרה. הכול מחכה באותו מקום.'] },
      newSet: [
        { s: 'תזכורת: {title} ממתין לך', h: 'ממתין לקריאה שלך', p: ['המסמכים מוכנים ועוד לא נפתחו.'] },
        { s: 'נדרשת פעולה: {title}', h: 'נא לעבור על המסמכים', p: ['המסמכים עוד לא נפתחו. הקריאה והחתימה לוקחות כשתי דקות.'] },
        { s: 'עוד לא נפתח: {title}', h: 'זה הגיע אליך?', p: ['המסמכים עדיין לא נפתחו. אם מישהו אחר צריך לחתום, אפשר להשיב עם כתובת המייל שלו ונשלח אליו.'] },
      ],
      seenSet: [
        { s: 'תזכורת: חסרה חתימה על {title}', h: 'החתימה שלך עדיין חסרה', p: ['המסמכים כבר נפתחו. נשארה רק החתימה.'] },
        { s: 'נדרשת חתימה: {title}', h: 'הכול מוכן', p: ['הכול מוכן מהצד שלנו. חסרה רק החתימה שלך.'] },
        { s: 'יש שאלות לגבי {title}?', h: 'משהו מעכב?', p: ['אם צריך לשנות שורה במסמכים, אפשר להשיב למייל הזה ולכתוב איזו. אם הכול בסדר, אפשר לחתום עכשיו.'] },
      ],
      b48: { s: 'נשארו יומיים לחתימה: {title}', h: 'נשארו יומיים', p: ['קישור החתימה נסגר ב-{date}.'] },
      b24: { s: 'נשאר יום אחד לחתימה: {title}', h: 'נשאר יום אחד', p: ['קישור החתימה נסגר ב-{date}. אחרי זה נצטרך לשלוח קישור חדש.'] },
      b4: { s: 'נסגר היום: {title}', h: 'נשארו כמה שעות', p: ['זו התזכורת האחרונה. קישור החתימה נסגר ב-{date}.'] },
      manual: { s: 'תזכורת: נא לחתום על {title}', h: 'נדרשת החתימה שלך', p: ['המסמכים ממתינים לך.'] },
      done: { s: 'הושלם: {title}', h: 'כולם חתמו', p: ['העותק החתום מצורף, עם אישור שמראה מי חתם ומתי. כדאי לשמור אותו.'], b: 'פתיחת העותק החתום' },
      expired: { s: 'פג תוקף: {title}', h: 'קישור החתימה נסגר', p: ['המסמכים לא נחתמו בזמן. אם עדיין רוצים לחתום, אפשר להשיב למייל הזה ונפתח את הקישור מחדש.'] },
      canceled: { s: 'בוטל: {title}', h: 'המסמכים בוטלו', p: ['{co} ביטלה את המסמכים. אין צורך לעשות דבר.'] },
    },
    accept: { title: 'אישור והסכמה', text: 'המסמך ותנאיו מקובלים על {client}. המסמך מחייב לאחר חתימת שני הצדדים.', signature: 'חתימה', date: 'תאריך' }, signHere: 'לחתום כאן',
    cert: { title: 'אישור חתימה', docs: 'מסמכים', parties: 'חתומים', log: 'מה קרה', for: 'בשם', email: 'מייל', time: 'נחתם ב', ip: 'כתובת IP', device: 'מכשיר', note: 'טביעות האצבע הן SHA-256. אפשר לבדוק קובץ חתום בכתובת {url}.', kinds: { created: 'הוכן', sent: 'נשלח אל {email}', opened: 'נפתח על ידי הלקוח', agreed: 'הסכמה לחתימה אלקטרונית', provider: 'נחתם בשם {co}', client: 'נחתם על ידי הלקוח', reminder: 'נשלחה תזכורת' } },
  },
};
const made = {};
export const words = (lang, co) => made[`${lang} ${co}`] ||= JSON.parse(JSON.stringify(W[lang] || W.en).replaceAll('{co}', () => JSON.stringify(co || 'Nyyon Sign').slice(1, -1)));
export const LANGS = Object.entries(W).map(([k, w]) => [k, w.label]);
export const say = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
export const dateOf = (at, e) => new Date(at).toLocaleString(words(e.lang).locale, { timeZone: e.tz, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const stampOf = (at, e) => new Date(at).toLocaleString(words(e.lang).locale, { timeZone: e.tz, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });
// which text a reminder step uses: the daily ones take turns, and know whether the documents were opened
export function mailWords(e, step, co) {
  const M = words(e.lang, co).mail, id = step.split('@')[0].split(':')[0], n = id.match(/^d(\d+)$/)?.[1];
  if (!n) return M[id];
  const set = e.opened_at ? M.seenSet : M.newSet;
  return set[(n - 1) % set.length];
}
