/**
 * Portfolio contact form backend (Google Apps Script, bound to a Google Sheet).
 *
 * SETUP
 *  1. Create a new Google Sheet (any name). It stays private to your account.
 *  2. In the Sheet: Extensions -> Apps Script. Delete the sample code and paste this file.
 *  3. Save, then Deploy -> New deployment -> Select type: Web app.
 *       Execute as:      Me
 *       Who has access:  Anyone
 *     Click Deploy and approve the permissions (Sheets + send email as you).
 *  4. Copy the Web app URL (ends in /exec) into CONTACT_ENDPOINT in index.html.
 *  5. Open that /exec URL in a browser. You should see:
 *       {"ok":true,"service":"portfolio-contact"}
 *
 * LATER EDITS
 *  Saving the script does NOT update the live web app. After changing code go to
 *  Deploy -> Manage deployments -> (pencil) Edit -> Version: New version -> Deploy.
 *  The /exec URL stays the same.
 *
 * Submissions land in the "Leads" tab (created automatically) and you get an email
 * for each one. No Sheet ID or secret is needed here: the script uses its bound Sheet.
 */

var NOTIFY_TO = 'nguyenhoang88502@gmail.com';
var SHEET_NAME = 'Leads';
var HEADERS = ['Received', 'Name', 'Email', 'Phone', 'Company / role', 'Message', 'Page', 'Status'];
var MAX = { name: 100, email: 120, phone: 30, org: 120, message: 2000, page: 300 };
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var PHONE_RE = /^[0-9+()\-.\s]{6,30}$/;
var PER_SENDER_SECONDS = 60;
var GLOBAL_PER_HOUR = 30;

function doGet() {
  return json_({ ok: true, service: 'portfolio-contact' });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    var body;
    try { body = JSON.parse(raw); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }
    if (!body || typeof body !== 'object') return json_({ ok: false, error: 'bad_request' });

    // Honeypot: bots fill every field. Pretend success, store nothing.
    if (String(body.website || '').trim() !== '') return json_({ ok: true });

    var d = {
      name: clean_(body.name, MAX.name),
      email: clean_(body.email, MAX.email).toLowerCase(),
      phone: clean_(body.phone, MAX.phone),
      org: clean_(body.org, MAX.org),
      message: clean_(body.message, MAX.message, true),
      page: clean_(body.page, MAX.page)
    };

    // Server-side validation (mirrors the front end, plus a phone check).
    if (!d.name || !d.message) return json_({ ok: false, error: 'invalid' });
    if (!d.email && !d.phone) return json_({ ok: false, error: 'invalid' });
    if (d.email && !EMAIL_RE.test(d.email)) return json_({ ok: false, error: 'invalid' });
    if (d.phone && !PHONE_RE.test(d.phone)) return json_({ ok: false, error: 'invalid' });

    // Rate limits: 1 per sender per 60 s, 30 per rolling hour bucket overall.
    var cache = CacheService.getScriptCache();
    var senderKey = 'sender:' + (d.email || d.phone.replace(/\D/g, ''));
    var hourKey = 'hour:' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (cache.get(senderKey)) return json_({ ok: false, error: 'slow_down' });
      var count = Number(cache.get(hourKey) || 0);
      if (count >= GLOBAL_PER_HOUR) return json_({ ok: false, error: 'slow_down' });

      var sheet = getSheet_();
      sheet.appendRow([
        new Date(),
        safe_(d.name), safe_(d.email), safe_(d.phone), safe_(d.org),
        safe_(d.message), safe_(d.page), 'New'
      ]);
      SpreadsheetApp.flush();

      cache.put(hourKey, String(count + 1), 3600);
      cache.put(senderKey, '1', PER_SENDER_SECONDS);
    } finally {
      lock.releaseLock();
    }

    notify_(d);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

/* ---------- helpers ---------- */

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Trim, cap length, strip control characters (keep newlines/tabs in the message).
function clean_(v, max, multiline) {
  var s = String(v == null ? '' : v);
  s = multiline
    ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : s.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return s.trim().slice(0, max);
}

// Prevent formula injection when values are written to the Sheet.
function safe_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function notify_(d) {
  var url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var lines = [
    'Name:    ' + d.name,
    'Company: ' + (d.org || '-'),
    'Email:   ' + (d.email || '-'),
    'Phone:   ' + (d.phone || '-'),
    'Page:    ' + (d.page || '-'),
    '',
    d.message,
    '',
    'Sheet: ' + url
  ];
  var opts = {};
  if (d.email) opts.replyTo = d.email;
  MailApp.sendEmail(NOTIFY_TO, 'Portfolio: new message from ' + d.name, lines.join('\n'), opts);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
