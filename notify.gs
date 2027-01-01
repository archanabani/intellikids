/* ═══════════════════════════════════════════════════════════════════════
   INTELLIKIDS — ENQUIRY ALERTS
   Emails you the moment someone submits any form on the website.
   Runs free in your own Google account, so no outside company sees the data.

   SETUP (about 5 minutes)
   1. Sign in to Google as admin@intellikidsacademy.in
   2. Open https://script.google.com → New project
   3. Delete what is there, paste this whole file, press Save
   4. In the function list at the top choose  sendTestAlert  → Run
      → Review permissions → Allow. Check that the test email arrives at
      EVERY address in EMAIL_TO below. Look in spam too.
   5. Deploy → New deployment → gear icon → Web app
        Execute as:      Me
        Who has access:  Anyone
      → Deploy → copy the "Web app URL" (ends in /exec)
   6. Open intellikids.js, paste that URL into ALERT_URL, upload the site.

   If you edit this file later: Deploy → Manage deployments → pencil →
   Version: New version → Deploy. The URL stays the same.
   ═══════════════════════════════════════════════════════════════════════ */

const EMAIL_TO = ['hello@intellikidsacademy.com'];   // add more, separated by commas
const ALSO_EMAIL_THIS_ACCOUNT = true;                // the Google account running this script
const MAX_ALERTS_PER_HOUR = 60;                      // stops a spam bot filling your inbox

/* OPTIONAL — automatic WhatsApp alerts through Meta's official Cloud API.
   Leave it alone and everything else still works. To switch it on:
   a. Create a WhatsApp app at https://developers.facebook.com and add a
      sending number. It must not be the number that receives the alerts.
   b. Get this UTILITY template approved, name "new_enquiry", language English:
        New website enquiry: {{1}}. Country: {{2}}. Interested in: {{3}}. Full details are in your email.
   c. Here: Project Settings (gear) → Script Properties, add
        WA_TOKEN      your permanent access token
        WA_PHONE_ID   the sending number's "Phone number ID"
   d. Run sendTestAlert again, then publish a new version.
   No child or parent name is put in the WhatsApp alert, on purpose. */
const WHATSAPP_TO = ['918796502497'];
const WHATSAPP_TEMPLATE = 'new_enquiry';
const WHATSAPP_LANGUAGE = 'en';
const META_API_VERSION = 'v24.0';

const FORMS = {
  'demo':         'Free demo booking',
  'usa':          'Free class booking (US page)',
  'little-stars': 'Little Stars booking (ages 3-8)',
  'enquiry':      'Contact form enquiry',
  'teacher':      'Teacher application',
  'review':       'Parent review (waiting for your approval)'
};
const LABELS = {
  parentName: 'Parent', name: 'Name', studentName: 'Student', childName: 'Child', childAge: 'Age', firstName: 'First name', lastName: 'Last name',
  phone: 'Phone / WhatsApp', email: 'Email', grade: 'Grade', country: 'Country', timeZone: 'Time zone', subjects: 'Subjects', subject: 'Subject',
  topic: 'Topic', type: 'Session type', preferredTime: 'Preferred time', interests: 'Interests', message: 'Message',
  quote: 'Review', parent: 'Shown as', parentFull: 'Full name', city: 'City', teacher: 'Teacher'
};
const SKIP = ['source', 'formType', 'consentText', 'approved', 'consent', 'status'];

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '';
    if (!raw || raw.length > 30000) return reply_(false);
    const body = JSON.parse(raw);
    if (!Object.prototype.hasOwnProperty.call(FORMS, body.form) || !body.data || typeof body.data !== 'object') return reply_(false);
    if (!underLimit_()) return reply_(false);
    sendEmail_(body.form, body.data);
    try { sendWhatsApp_(body.form, body.data); } catch (err) { console.error('WhatsApp alert failed: ' + err); }
    return reply_(true);
  } catch (err) {
    console.error(err);
    return reply_(false);
  }
}

function doGet() { return ContentService.createTextOutput('Intellikids alerts are running.'); }

function sendTestAlert() {
  const sample = { parentName: 'Test Parent', studentName: 'Test Student', phone: '+971 50 123 4567', email: 'test@example.com',
                   grade: 'Grade 5', country: 'UAE', subjects: 'Maths', preferredTime: 'Evening (4 PM – 8 PM)', message: 'This is a test alert.' };
  sendEmail_('demo', sample);
  sendWhatsApp_('demo', sample);
}

function sendEmail_(form, d) {
  const who = d.studentName || d.childName || d.name || [d.firstName, d.lastName].filter(Boolean).join(' ') || d.parent || 'New enquiry';
  const extra = [d.grade || d.childAge, d.subjects || d.subject, d.country].filter(Boolean).join(', ');
  const subject = line_('🔔 ' + FORMS[form] + ': ' + who + (extra ? ' (' + extra + ')' : '')).slice(0, 200);

  const keys = Object.keys(LABELS).filter(k => k in d).concat(Object.keys(d).filter(k => !(k in LABELS) && SKIP.indexOf(k) < 0));
  const rows = keys.filter(k => String(d[k]).trim() && !(k === 'subject' && d.subjects)).slice(0, 40)
    .map(k => [LABELS[k] || k, String(d[k]).slice(0, 3000)]);

  const phone = String(d.phone || '').trim();
  const digits = phone.replace(/\D/g, '').replace(/^00/, '');
  const hasCode = /^(\+|00)/.test(phone) && digits.length >= 8;
  const button = hasCode
    ? '<p><a href="https://wa.me/' + digits + '" style="display:inline-block;background:#128C7E;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">Reply on WhatsApp</a></p>'
    : phone ? '<p style="color:#a15c00">The phone number has no country code. Check the country below before calling.</p>' : '';

  const html = '<div style="font-family:Arial,sans-serif;max-width:620px"><h2 style="margin:0 0 12px">' + esc_(FORMS[form]) + '</h2>' + button +
    '<table style="border-collapse:collapse;width:100%">' +
    rows.map(r => '<tr><td style="padding:8px 12px 8px 0;color:#666;vertical-align:top;border-bottom:1px solid #eee;white-space:nowrap">' + esc_(r[0]) +
      '</td><td style="padding:8px 0;border-bottom:1px solid #eee">' + esc_(r[1]).replace(/\n/g, '<br>') + '</td></tr>').join('') +
    '</table><p style="color:#888;font-size:12px">Press Reply to write to this person directly.</p></div>';

  const mail = { to: recipients_().join(','), subject: subject, htmlBody: html, name: 'Intellikids Website',
                 body: FORMS[form] + '\n\n' + rows.map(r => r[0] + ': ' + r[1]).join('\n') };
  const from = String(d.email || '').trim();
  if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(from)) mail.replyTo = from;
  MailApp.sendEmail(mail);
}

function recipients_() {
  const list = EMAIL_TO.slice();
  if (ALSO_EMAIL_THIS_ACCOUNT) { const me = Session.getEffectiveUser().getEmail(); if (me && list.indexOf(me) < 0) list.push(me); }
  return list;
}

function sendWhatsApp_(form, d) {
  const p = PropertiesService.getScriptProperties();
  const token = p.getProperty('WA_TOKEN'), phoneId = p.getProperty('WA_PHONE_ID');
  if (!token || !phoneId) return;
  const values = [FORMS[form], d.country || d.city || 'not given', d.subjects || d.subject || d.interests || 'not given'];
  WHATSAPP_TO.forEach(function (to) {
    const res = UrlFetchApp.fetch('https://graph.facebook.com/' + META_API_VERSION + '/' + phoneId + '/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + token },
      payload: JSON.stringify({ messaging_product: 'whatsapp', to: to, type: 'template',
        template: { name: WHATSAPP_TEMPLATE, language: { code: WHATSAPP_LANGUAGE },
          components: [{ type: 'body', parameters: values.map(v => ({ type: 'text', text: line_(v).slice(0, 200) })) }] } })
    });
    if (res.getResponseCode() >= 300) console.error('WhatsApp alert failed: ' + res.getContentText());
  });
}

function underLimit_() {
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache(), key = 'n' + Math.floor(Date.now() / 3600000), n = Number(cache.get(key) || 0);
    if (n >= MAX_ALERTS_PER_HOUR) return false;
    cache.put(key, String(n + 1), 3700);
    return true;
  } finally { lock.releaseLock(); }
}
function line_(s) { return String(s).replace(/\s+/g, ' ').trim(); }
function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function reply_(ok) { return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON); }
