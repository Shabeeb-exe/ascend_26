/**
 * ASCEND '26 — registration backend (Google Apps Script, bound to the registrations sheet).
 *
 * ONE-TIME SETUP (after pasting this file):
 *   1. Select the function  setupAll  in the editor toolbar and click Run. Approve the permission prompts
 *      (it needs permission to send email and to create the "on edit" trigger).
 *   2. Deploy > Manage deployments > pencil icon > Version: "New version" > Deploy.
 *      (Execute as: Me, Who has access: Anyone. The /exec URL stays the same.)
 *
 * WHAT IT DOES
 *   - one row per Reference ID (the first POST creates it, "I have paid" updates the same row)
 *   - saves Total Fee, Fee Breakdown, Payment Status and UTR; flags a UTR already used by someone else
 *   - column R "Verified by desk" is a YES/NO dropdown for the desk. Setting it emails the delegate:
 *       YES -> "Registration confirmed" with a professional branded email, banner, inline pass card,
 *              custom ASCEND '26 signature, and an attached official Delegate Pass PDF.
 *       NO  -> "Payment verification required" with payment matching details, direct WhatsApp resolution button,
 *              and custom signature.
 *     Column T records what was sent (an email is never sent twice for the same decision).
 *   - column U "Checked in (desk)" is for the event day
 *   - a "Summary" tab with live counts and money (rebuild any time with setupSummary)
 *   - the website's "Check status" box reads this sheet (Reference ID + mobile number must both match)
 *   - formula-injection protection, locking, Reference ID validation
 */

// ---------- SETTINGS (edit here) ----------
var EVENT_DATES_TEXT = 'February 1 & 2, 2027';
var SITE_URL = 'https://ascend26.vercel.app/#register';
var BANNER_IMG_URL = 'https://ascend26.vercel.app/assets/email-banner.png';
var LOGO_IMG_URL = 'https://ascend26.vercel.app/apple-touch-icon.png';

// Delegate Helpdesk WhatsApp:
// Currently set to Muhammed Shabeeb K T (+91 97440 11164).
// Future replacement: Program Co-ordinator Aswathi A K (+91 80863 82375).
var DESK_WHATSAPP_NUMBER = '919744011164';
var DESK_WHATSAPP = 'https://wa.me/' + DESK_WHATSAPP_NUMBER;
var DESK_CONTACT_NAME = 'Muhammed Shabeeb K T';
var DESK_CONTACT_DISPLAY = '+91 97440 11164';

var OFFICIAL_EMAIL = 'dcms.ascend26@gmail.com';
var FEST_EMAIL = OFFICIAL_EMAIL;  // Replies go here; mail is sent by the Google account that owns this script.
var INSTAGRAM_HANDLE = '@ascend__25';
var INSTAGRAM_URL = 'https://www.instagram.com/ascend__25/';
var VENUE_TEXT = 'DCMS, University of Calicut, Thenhipalam, Malappuram, Kerala – 673635';
var REGISTRATION_OPEN = true;        // false = reject NEW registrations here too (the website also has a switch)
var REGISTRATION_CLOSES_AT = '';     // e.g. '2027-01-10T23:59:00+05:30' ('' = no deadline)
var EVENT_TITLES = [
  'Best Manager', 'Best Management Team', 'Finance Game', 'Marketing Game', 'HR Game',
  'Business Quiz', 'IPL Auction', 'Treasure Hunt', 'Reel Making', 'E Football/PES'
];
var EVENT_FEES = {
  'Best Manager':         { fee: 500, maxTeam: 1, spot: false },
  'Best Management Team': { fee: 250, maxTeam: 4, spot: false },
  'Finance Game':         { fee: 250, maxTeam: 4, spot: false },
  'Marketing Game':       { fee: 250, maxTeam: 4, spot: false },
  'HR Game':              { fee: 250, maxTeam: 4, spot: false },
  'Business Quiz':        { fee: 250, maxTeam: 2, spot: false },
  'IPL Auction':          { fee: 250, maxTeam: 4, spot: false },
  'Treasure Hunt':        { fee: 250, maxTeam: 4, spot: false },
  'Reel Making':          { fee: 150, maxTeam: 1, spot: true },
  'E Football/PES':       { fee: 150, maxTeam: 1, spot: true }
};
var EVENT_CAPACITY = {
  'IPL Auction': 30
};
// -------------------------------------------

function getPassSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('PASS_SECRET');
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty('PASS_SECRET', secret);
  }
  return secret;
}

function signRefId_(refId) {
  var cleanRef = String(refId || '').trim().toUpperCase();
  var bytes = Utilities.computeHmacSha256Signature(cleanRef, getPassSecret_());
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = (bytes[i] + 256) % 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex.slice(0, 16);
}

function constantTimeEquals_(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function buildPassUrl_(refId) {
  var cleanRef = String(refId || '').trim().toUpperCase();
  return 'https://ascend26.vercel.app/register?pass=' + encodeURIComponent(cleanRef) + '&k=' + encodeURIComponent(signRefId_(cleanRef));
}

function countNonRejectedForEvent_(sh, eventTitle, excludeRowIdx) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var rNum = i + 2;
    if (excludeRowIdx && rNum === excludeRowIdx) continue;
    var ev = String(rows[i][8] || '').trim();
    var ver = String(rows[i][COL.VERIFIED - 1] || '').trim().toUpperCase();
    if (ev === eventTitle && ver !== 'NO') count++;
  }
  return count;
}

function computeExpectedFee_(eventTitle, accommodation, dietary) {
  var cfg = EVENT_FEES[String(eventTitle || '').trim()];
  if (!cfg) return null;
  var baseFee = cfg.fee * cfg.maxTeam;
  var isPaidAccom = /yes|paid/i.test(String(accommodation || ''));
  var accomFee = isPaidAccom ? 100 * cfg.maxTeam : 0;
  var hasSpotFood = cfg.spot && /paid lunch/i.test(String(dietary || ''));
  var foodFee = hasSpotFood ? 100 : 0;
  return baseFee + accomFee + foodFee;
}

var HEADERS = [
  'Timestamp', 'Reference ID', 'Full Name', 'Email', 'Phone', 'College', 'Program', 'Year',
  'Selected Events', 'Team Members', 'Accommodation', 'Dietary', 'Notes', 'Total Fee',
  'Fee Breakdown', 'Payment Status', 'UTR', 'Verified by desk', 'Last Updated',
  'Confirmation Email', 'Checked in (desk)'
];
var COL = { REF: 2, EMAIL_ADDR: 4, PHONE: 5, STATUS: 16, UTR: 17, VERIFIED: 18, UPDATED: 19, MAIL: 20, CHECKIN: 21 };

function clean_(v, max) {
  var s = String(v == null ? '' : v).slice(0, max || 500);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName('Sheet1') || ss.getSheets()[0];
}

function registrationClosed_() {
  if (!REGISTRATION_OPEN) return true;
  return !!REGISTRATION_CLOSES_AT && new Date().getTime() > new Date(REGISTRATION_CLOSES_AT).getTime();
}

// =============== website -> sheet ===============
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (!/^ASC26-[0-9A-Z]{7}$/.test(d.refId || '')) return out_({ result: 'error', message: 'bad ref' });

    var sh = getSheet_();
    var head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    if (head.join('|') !== HEADERS.join('|')) {
      sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      applyFormatting_(sh);
    }

    var last = sh.getLastRow();
    var refs = last > 1 ? sh.getRange(2, COL.REF, last - 1, 1).getValues() : [];
    var utrs = last > 1 ? sh.getRange(2, COL.UTR, last - 1, 1).getValues() : [];

    var rowIdx = -1;
    for (var i = 0; i < refs.length; i++) if (refs[i][0] === d.refId) { rowIdx = i + 2; break; }

    // New registrations are refused after the deadline; people already registered can still update/pay.
    if (rowIdx === -1 && registrationClosed_()) return out_({ result: 'closed' });

    var eventTitle = String(d.events || '').trim();
    var cap = EVENT_CAPACITY[eventTitle];
    if (rowIdx === -1 && cap) {
      var activeCount = countNonRejectedForEvent_(sh, eventTitle, -1);
      if (activeCount >= cap) {
        return out_({
          result: 'full',
          event: eventTitle,
          message: eventTitle + ' entries are full (' + cap + ' teams max).'
        });
      }
    }

    var utr = String(d.utr || '').replace(/\D/g, '').slice(0, 12);
    var status = clean_(d.paymentStatus, 80);
    if (utr) {
      for (var j = 0; j < utrs.length; j++) {
        if (String(utrs[j][0]) === utr && (j + 2) !== rowIdx) { status = 'DUPLICATE UTR — check manually'; break; }
      }
    }

    var submittedFee = Number(d.totalFee) || 0;
    var expectedFee = computeExpectedFee_(eventTitle, d.accommodation, d.dietary);
    var notesText = String(d.notes || '');
    if (expectedFee !== null && submittedFee !== expectedFee) {
      notesText = 'FEE MISMATCH (submitted ₹' + submittedFee + ', expected ₹' + expectedFee + ')' + (notesText ? ' | ' + notesText : '');
    }

    var now = new Date();
    var values = [
      now, d.refId, clean_(d.name, 120), clean_(d.email, 160), String(d.phone || '').replace(/\D/g, '').slice(0, 12),
      clean_(d.college, 200), clean_(d.program, 60), clean_(d.year, 40), clean_(d.events, 300),
      clean_(d.teamMembers, 1500), clean_(d.accommodation, 80), clean_(d.dietary, 150), clean_(notesText, 500),
      submittedFee, clean_(d.feeBreakdown, 500), status, utr
    ];

    if (rowIdx === -1) {
      sh.appendRow(values.concat(['', now, '', '']));      // R verified, S updated, T mail, U check-in
      var r = sh.getLastRow();
      sh.getRange(r, COL.PHONE).setNumberFormat('@').setValue(values[4]);
      sh.getRange(r, 14).setNumberFormat('0');
      sh.getRange(r, COL.UTR).setNumberFormat('@').setValue(utr);
    } else {
      var existingRow = sh.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
      values[0] = existingRow[0] || now;
      if (!d.name && existingRow[2]) values[2] = existingRow[2];
      if (!d.email && existingRow[3]) values[3] = existingRow[3];
      if (!d.phone && existingRow[4]) values[4] = existingRow[4];
      if (!d.college && existingRow[5]) values[5] = existingRow[5];
      if (!d.program && existingRow[6]) values[6] = existingRow[6];
      if (!d.year && existingRow[7]) values[7] = existingRow[7];
      if (!d.events && existingRow[8]) values[8] = existingRow[8];
      if (!d.teamMembers && existingRow[9]) values[9] = existingRow[9];
      if (!d.accommodation && existingRow[10]) values[10] = existingRow[10];
      if (!d.dietary && existingRow[11]) values[11] = existingRow[11];
      if (!d.notes && existingRow[12]) values[12] = existingRow[12];
      if (!d.totalFee && existingRow[13]) values[13] = existingRow[13];
      if (!d.feeBreakdown && existingRow[14]) values[14] = existingRow[14];

      var alreadyVerified = String(sh.getRange(rowIdx, COL.VERIFIED).getValue()).toUpperCase() === 'YES';
      if (alreadyVerified) values[COL.STATUS - 1] = sh.getRange(rowIdx, COL.STATUS).getValue();
      sh.getRange(rowIdx, 1, 1, values.length).setValues([values]);   // never touches R–U
      sh.getRange(rowIdx, COL.PHONE).setNumberFormat('@').setValue(values[4]);
      sh.getRange(rowIdx, 14).setNumberFormat('0');
      sh.getRange(rowIdx, COL.UTR).setNumberFormat('@').setValue(utr);
      sh.getRange(rowIdx, COL.UPDATED).setValue(now);
    }
    return out_({ result: 'success' });
  } catch (err) {
    return out_({ result: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// =============== sheet -> website (status check) ===============
/**
 * GET ...?action=status&ref=ASC26-XXXXXXX&phone=9876543210
 *   Verified = YES -> "confirmed" | NO -> "rejected" | blank + paid -> "pending" | blank + not paid -> "unpaid"
 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'status') {
    var cleanPhone = p.phone ? String(p.phone).replace(/\D/g, '').slice(-10) : '';
    var cleanKey = p.k ? String(p.k).trim().toLowerCase() : '';
    return out_(status_(String(p.ref || '').toUpperCase().trim(), cleanPhone, cleanKey));
  }
  if (p.action === 'capacity') {
    var sh = getSheet_();
    var iplCount = countNonRejectedForEvent_(sh, 'IPL Auction', -1);
    var iplCap = EVENT_CAPACITY['IPL Auction'] || 30;
    return out_({
      capacity: {
        'ipl-auction': {
          title: 'IPL Auction',
          maxTeams: iplCap,
          count: iplCount,
          full: iplCount >= iplCap
        }
      }
    });
  }
  return out_({ result: 'ASCEND 26 endpoint is running' });
}

function status_(ref, phone, key) {
  if (!/^ASC26-[0-9A-Z]{7}$/.test(ref)) return { found: false };
  var keyValid = !!(key && constantTimeEquals_(key, signRefId_(ref)));
  var phoneProvided = /^[6-9]\d{9}$/.test(phone || '');
  if (!keyValid && !phoneProvided) return { found: false };

  var sh = getSheet_();
  var last = sh.getLastRow();
  if (last < 2) return { found: false };
  var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    var refMatches = String(r[1] || '').trim().toUpperCase() === ref;
    var rowPhone = String(r[4] || '').replace(/\D/g, '').slice(-10);
    var phoneMatches = phoneProvided && rowPhone === phone;
    if (refMatches && (keyValid || phoneMatches)) {
      var v = String(r[COL.VERIFIED - 1]).trim().toUpperCase();
      var paid = String(r[COL.STATUS - 1]).indexOf('Paid') === 0 || String(r[COL.STATUS - 1]).indexOf('DUPLICATE') === 0;
      return {
        found: true,
        state: v === 'YES' ? 'confirmed' : v === 'NO' ? 'rejected' : paid ? 'pending' : 'unpaid',
        refId: r[1], name: r[2], email: r[COL.EMAIL_ADDR - 1], college: r[5], program: r[6], year: r[7], events: r[8], team: r[9],
        accommodation: r[10], dietary: r[11], total: r[13], breakdown: r[14],
        utr: r[COL.UTR - 1],
        passKey: signRefId_(r[1])
      };
    }
  }
  return { found: false };
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// =============== desk: confirmation emails ===============
/** Installable "on edit" trigger (created by setupAll). Fires when the desk edits the Verified column. */
function onDeskEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getSheetId() !== getSheet_().getSheetId()) return;
  if (COL.VERIFIED < e.range.getColumn() || COL.VERIFIED > e.range.getLastColumn()) return;
  var r1 = Math.max(e.range.getRow(), 2), r2 = e.range.getLastRow();
  for (var r = r1; r <= r2; r++) sendDeskEmail_(sh, r);
}

function esc_(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Extracts unique team members ({ name, email }) from formatted team text, excluding the lead email */
function extractTeamMembers_(teamStr, leadEmail) {
  if (!teamStr) return [];
  var result = [];
  var seen = {};
  if (leadEmail) seen[String(leadEmail).trim().toLowerCase()] = true;

  var parts = String(teamStr).split(/\s*[;\n\r]+\s*/);
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (!p) continue;
    var emailMatch = p.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (!emailMatch) continue;
    var em = String(emailMatch[0]).trim().toLowerCase();
    if (seen[em]) continue;
    seen[em] = true;
    var namePart = p.replace(/^M\d+\s*[:.-]\s*/i, '').replace(/\s*\([^)]*\)\s*/g, '').trim();
    if (namePart.indexOf('@') !== -1) namePart = '';
    result.push({ name: namePart, email: em });
  }
  return result;
}

/** Extracts valid unique team member emails from the formatted team text, excluding the lead email */
function extractTeamEmails_(teamStr, leadEmail) {
  var members = extractTeamMembers_(teamStr, leadEmail);
  var emails = [];
  for (var i = 0; i < members.length; i++) emails.push(members[i].email);
  return emails;
}

function sendDeskEmail_(sh, r) {
  var row = sh.getRange(r, 1, 1, HEADERS.length).getValues()[0];
  var verdict = String(row[COL.VERIFIED - 1]).trim().toUpperCase();
  if (verdict !== 'YES' && verdict !== 'NO') return;
  var cell = sh.getRange(r, COL.MAIL);
  if (String(row[COL.MAIL - 1]).indexOf('Sent ' + verdict) === 0) return;   // never email twice for the same decision

  var to = String(row[COL.EMAIL_ADDR - 1]).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) { cell.setValue('NO VALID EMAIL — contact manually'); return; }
  if (MailApp.getRemainingDailyQuota() < 2) { cell.setValue('Quota low – send manually'); return; }

  var ref = String(row[1] || '').trim();
  var name = String(row[2] || '').trim();
  var college = String(row[5] || '').trim();
  var program = String(row[6] || '').trim();
  var year = String(row[7] || '').trim();
  var events = String(row[8] || '').trim();
  var team = String(row[9] || '').trim();
  var accommodation = String(row[10] || '').trim();
  var dietary = String(row[11] || '').trim();
  var fee = String(row[13] || '0').trim();
  var utr = String(row[COL.UTR - 1] || '').trim();
  var passLiveUrl = buildPassUrl_(ref);

  var passData = {
    ref: ref,
    name: name,
    email: to,
    college: college,
    program: program,
    year: year,
    events: events,
    team: team,
    accommodation: accommodation,
    dietary: dietary,
    fee: fee,
    utr: utr,
    portalUrl: passLiveUrl
  };

  var subject, htmlBody;
  var attachments = [];

  if (verdict === 'YES') {
    subject = "ASCEND '26 — Registration Confirmed & Official Delegate Pass (" + ref + ")";

    // Generate Pass PDF attachment
    try {
      var pdfBlob = buildPassPdfBlob_(passData);
      if (pdfBlob) {
        attachments.push(pdfBlob);
      }
    } catch (pdfErr) {
      Logger.log('PDF generation failed: ' + pdfErr);
    }

    htmlBody = buildConfirmedEmailHtml_(passData, attachments.length > 0);
  } else {
    subject = "ASCEND '26 — Payment Verification Required (" + ref + ")";
    htmlBody = buildPaymentRejectedEmailHtml_(passData);
  }

  var teamMembers = [];
  if (verdict === 'YES') {
    teamMembers = extractTeamMembers_(team, to);
  }

  try {
    MailApp.sendEmail({
      to: to,
      subject: subject,
      htmlBody: htmlBody,
      name: "ASCEND '26 Desk",
      replyTo: FEST_EMAIL,
      attachments: attachments
    });

    var tmSent = 0;
    var quotaLow = false;
    if (verdict === 'YES' && teamMembers.length > 0) {
      var tmSubject = "ASCEND '26 — You Are Registered (" + ref + ")";
      for (var t = 0; t < teamMembers.length; t++) {
        if (MailApp.getRemainingDailyQuota() < 1) {
          quotaLow = true;
          break;
        }
        var tmHtml = buildTeammateNoticeHtml_(passData, teamMembers[t].name, attachments.length > 0);
        MailApp.sendEmail({
          to: teamMembers[t].email,
          subject: tmSubject,
          htmlBody: tmHtml,
          name: "ASCEND '26 Desk",
          replyTo: FEST_EMAIL,
          attachments: attachments
        });
        tmSent++;
      }
    }

    var stamp = 'Sent ' + verdict + (attachments.length ? ' (+PDF)' : '') +
                (tmSent ? ' (+' + tmSent + ' tm)' : '') +
                (quotaLow ? ' · Quota low – send manually' : '') + ' · ' +
                Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd MMM HH:mm');
    cell.setValue(stamp);
  } catch (err) {
    cell.setValue('FAILED: ' + String(err).slice(0, 80));
  }
}

/** Formats raw team sheet string into clean member names without exposing phone/email */
function formatTeamNames_(teamStr) {
  if (!teamStr) return '';
  var parts = String(teamStr).split(/\s*[;\n\r]+\s*/);
  var names = [];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (!p) continue;
    p = p.replace(/^M\d+\s*[:.-]\s*/i, '');
    p = p.replace(/\s*\([^)]*\)\s*/g, '').trim();
    if (p) names.push(p);
  }
  return names.join(', ');
}

/** Shortens raw accommodation form labels for delegate-facing emails/PDF */
function formatAccommodation_(acc) {
  var s = String(acc || '').trim();
  if (!s) return '';
  if (/^no\b/i.test(s)) return 'Own arrangement';
  return s;
}

function buildTeammateNoticeHtml_(d, memberName, hasPdf) {
  var greeting = memberName ? 'Hi <strong>' + esc_(memberName) + '</strong>, your' : 'Your';
  return (
    '<!DOCTYPE html>' +
    '<html>' +
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>' +
    '<body style="margin:0; padding:0; background-color:#FAF7F2; font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color:#141311;">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAF7F2; padding:24px 12px;">' +
        '<tr>' +
          '<td align="center">' +
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px; background-color:#FFFFFF; border:1px solid #DDD6C8; border-radius:6px; overflow:hidden;">' +
              '<tr>' +
                '<td style="padding:20px 24px 14px 24px; border-bottom:1px solid #DDD6C8;">' +
                  '<div style="font-size:11px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; color:#8A6208;">ASCEND \'26 &middot; DCMS, University of Calicut</div>' +
                '</td>' +
              '</tr>' +
              '<tr>' +
                '<td style="padding:24px;">' +
                  '<div style="font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#065F46; margin-bottom:8px;">Registration Confirmed</div>' +
                  '<h2 style="margin:0 0 12px 0; font-size:20px; font-weight:700; color:#141311; line-height:1.3;">You are registered for ASCEND \'26</h2>' +
                  '<p style="margin:0 0 18px 0; font-size:14px; line-height:1.6; color:#332F2A;">' + greeting + ' team from <strong>' + esc_(d.college) + '</strong> is confirmed for <strong>' + esc_(d.events) + '</strong>.' + (hasPdf ? ' Your team\'s delegate pass PDF is attached.' : '') + '</p>' +
                  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #DDD6C8; border-radius:4px; margin-bottom:18px;">' +
                    '<tr>' +
                      '<td style="padding:12px 16px; border-bottom:1px solid #DDD6C8;">' +
                        '<div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.9px; color:#524E46; font-weight:700;">Reference ID</div>' +
                        '<div style="font-size:20px; font-weight:700; color:#8A6208; letter-spacing:1.2px; margin-top:3px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">' + esc_(d.ref) + '</div>' +
                      '</td>' +
                    '</tr>' +
                    '<tr>' +
                      '<td style="padding:4px 16px 8px 16px;">' +
                        '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:13px; color:#141311; border-collapse:collapse;">' +
                          '<tr><td style="padding:8px 12px 8px 0; color:#524E46; width:36%; border-bottom:1px solid #EDE8DE; vertical-align:top;">Lead delegate</td><td style="padding:8px 0; font-weight:600; border-bottom:1px solid #EDE8DE;">' + esc_(d.name) + '</td></tr>' +
                          '<tr><td style="padding:8px 12px 8px 0; color:#524E46; border-bottom:1px solid #EDE8DE; vertical-align:top;">Dates</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(EVENT_DATES_TEXT) + '</td></tr>' +
                          '<tr><td style="padding:8px 12px 8px 0; color:#524E46; vertical-align:top;">Venue</td><td style="padding:8px 0;">' + esc_(VENUE_TEXT) + '</td></tr>' +
                        '</table>' +
                      '</td>' +
                    '</tr>' +
                  '</table>' +
                  '<p style="margin:0; font-size:13px; line-height:1.55; color:#524E46;">Bring a valid college ID card to the registration desk on arrival.</p>' +
                  buildEmailSignatureHtml_() +
                '</td>' +
              '</tr>' +
            '</table>' +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</body>' +
    '</html>'
  );
}

/** Minimal editorial ASCEND '26 sign-off (no boxed logo, no emojis) */
function buildEmailSignatureHtml_() {
  return (
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px; padding-top:18px; border-top:1px solid #DDD6C8; font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif;">' +
      '<tr>' +
        '<td style="vertical-align:top;">' +
          '<div style="font-size:14px; font-weight:700; color:#141311;">ASCEND \'26 Desk</div>' +
          '<div style="font-size:12.5px; color:#524E46; margin-top:2px;">Department of Commerce and Management Studies</div>' +
          '<div style="font-size:12.5px; color:#524E46;">University of Calicut, Thenhipalam, Malappuram, Kerala – 673635</div>' +
          '<div style="margin-top:10px; font-size:12px; line-height:1.8; color:#524E46;">' +
            '<a href="' + DESK_WHATSAPP + '" style="color:#141311; text-decoration:underline;">WhatsApp ' + DESK_CONTACT_DISPLAY + '</a> (' + esc_(DESK_CONTACT_NAME) + ')' +
            ' &nbsp;&middot;&nbsp; ' +
            '<a href="mailto:' + OFFICIAL_EMAIL + '" style="color:#141311; text-decoration:underline;">' + OFFICIAL_EMAIL + '</a><br/>' +
            '<a href="https://ascend26.vercel.app/" style="color:#141311; text-decoration:underline;">ascend26.vercel.app</a>' +
            ' &nbsp;&middot;&nbsp; ' +
            '<a href="' + INSTAGRAM_URL + '" style="color:#141311; text-decoration:underline;">' + esc_(INSTAGRAM_HANDLE) + '</a>' +
          '</div>' +
          '<div style="margin-top:12px; font-size:11.5px; color:#736D63; line-height:1.5;">' +
            'Bring your valid college ID card to the registration desk.' +
          '</div>' +
        '</td>' +
      '</tr>' +
    '</table>'
  );
}

/** Minimal Editorial Registration Confirmed HTML Email */
function buildConfirmedEmailHtml_(d, hasPdf) {
  var waHelpUrl = 'https://wa.me/' + DESK_WHATSAPP_NUMBER + '?text=' + encodeURIComponent("Hello ASCEND '26 Desk, I have a query regarding my confirmed pass. Reference ID: " + d.ref);
  var cleanTeam = formatTeamNames_(d.team);
  var cleanAcc = formatAccommodation_(d.accommodation);

  return (
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
      '<meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>ASCEND \'26 Registration Confirmed</title>' +
    '</head>' +
    '<body style="margin:0; padding:0; background-color:#FAF7F2; font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color:#141311;">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAF7F2; padding:24px 12px;">' +
        '<tr>' +
          '<td align="center">' +
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#FFFFFF; border:1px solid #DDD6C8; border-radius:6px; overflow:hidden;">' +
              '<!-- Top Banner Image -->' +
              '<tr>' +
                '<td style="padding:0; border-bottom:1px solid #DDD6C8; text-align:center;">' +
                  '<a href="https://ascend26.vercel.app/" target="_blank" style="display:block; text-decoration:none;">' +
                    '<img src="' + BANNER_IMG_URL + '" alt="ASCEND \'26 — DCMS, University of Calicut" width="600" border="0" style="width:100%; max-width:600px; height:auto; display:block; outline:none; border:none;" />' +
                  '</a>' +
                '</td>' +
              '</tr>' +
              '<!-- Content Body -->' +
              '<tr>' +
                '<td style="padding:28px 26px 24px 26px;">' +
                  '<div style="font-size:11px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase; color:#065F46; margin-bottom:8px;">' +
                    'Registration Confirmed' +
                  '</div>' +
                  '<h1 style="margin:0 0 12px 0; font-size:22px; font-weight:700; color:#141311; line-height:1.25;">' +
                    'You\'re confirmed for ASCEND \'26' +
                  '</h1>' +
                  '<p style="margin:0 0 22px 0; font-size:14px; line-height:1.6; color:#332F2A;">' +
                    'Hi <strong>' + esc_(d.name) + '</strong>' + (cleanTeam ? ' &amp; team' : '') + ', we\'ve verified your payment. Your delegate pass is below' + (hasPdf ? ' and attached as a printable PDF' : '') + '.' +
                  '</p>' +

                  '<!-- Delegate Pass Summary -->' +
                  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #DDD6C8; border-radius:4px; margin-bottom:22px;">' +
                    '<tr>' +
                      '<td style="padding:14px 18px; border-bottom:1px solid #DDD6C8;">' +
                        '<div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.9px; color:#524E46; font-weight:700;">Delegate Pass &middot; Confirmed</div>' +
                        '<div style="font-size:22px; font-weight:700; color:#8A6208; letter-spacing:1.2px; margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">' + esc_(d.ref) + '</div>' +
                      '</td>' +
                    '</tr>' +
                    '<tr>' +
                      '<td style="padding:6px 18px 10px 18px;">' +
                        '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:13px; color:#141311; border-collapse:collapse;">' +
                          '<tr><td style="padding:8px 0; color:#524E46; width:36%; border-bottom:1px solid #EDE8DE;">Lead delegate</td><td style="padding:8px 0; font-weight:600; border-bottom:1px solid #EDE8DE;">' + esc_(d.name) + '</td></tr>' +
                          '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Institution</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(d.college) + '</td></tr>' +
                          (d.program ? '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Program</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(d.program) + (d.year ? ' (' + esc_(d.year) + ')' : '') + '</td></tr>' : '') +
                          '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Event(s)</td><td style="padding:8px 0; font-weight:600; border-bottom:1px solid #EDE8DE;">' + esc_(d.events) + '</td></tr>' +
                          (cleanTeam ? '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Teammates</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(cleanTeam) + '</td></tr>' : '') +
                          '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Fee paid</td><td style="padding:8px 0; font-weight:600; color:#065F46; border-bottom:1px solid #EDE8DE;">₹' + esc_(d.fee) + ' (verified)</td></tr>' +
                          (d.utr ? '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">UTR</td><td style="padding:8px 0; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; border-bottom:1px solid #EDE8DE;">' + esc_(d.utr) + '</td></tr>' : '') +
                          (cleanAcc ? '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Accommodation</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(cleanAcc) + '</td></tr>' : '') +
                          '<tr><td style="padding:8px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Dates</td><td style="padding:8px 0; border-bottom:1px solid #EDE8DE;">' + esc_(EVENT_DATES_TEXT) + '</td></tr>' +
                          '<tr><td style="padding:8px 0; color:#524E46;">Venue</td><td style="padding:8px 0;">' + esc_(VENUE_TEXT) + '</td></tr>' +
                        '</table>' +
                      '</td>' +
                    '</tr>' +
                  '</table>' +

                  '<p style="margin:0 0 22px 0; font-size:13.5px; line-height:1.6; color:#332F2A;">' +
                    'Please carry your college ID card along with this pass (printed or digital) to the registration desk on arrival. Reporting timings and room details will be posted on <a href="https://ascend26.vercel.app/" style="color:#141311; text-decoration:underline;">ascend26.vercel.app</a>.' +
                  '</p>' +

                  '<!-- Primary Action + Quiet Secondary Link -->' +
                  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:6px;">' +
                    '<tr>' +
                      '<td style="padding-right:16px;">' +
                        '<a href="' + (d.portalUrl || SITE_URL) + '" target="_blank" style="display:inline-block; padding:12px 22px; background-color:#8A6208; color:#FFFFFF; font-size:13.5px; font-weight:600; text-decoration:none; border-radius:4px;">View live pass</a>' +
                      '</td>' +
                      '<td>' +
                        '<a href="' + waHelpUrl + '" target="_blank" style="display:inline-block; padding:10px 0; font-size:13.5px; font-weight:500; color:#141311; text-decoration:underline;">WhatsApp helpdesk</a>' +
                      '</td>' +
                    '</tr>' +
                  '</table>' +

                  buildEmailSignatureHtml_() +
                '</td>' +
              '</tr>' +
            '</table>' +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</body>' +
    '</html>'
  );
}

/** Minimal Editorial Payment Verification Notice HTML Email */
function buildPaymentRejectedEmailHtml_(d) {
  var rejectWaText = "Hello ASCEND '26 Desk, my payment could not be verified for Reference ID: " + d.ref + " (Amount: ₹" + d.fee + "). Here is my payment screenshot and transaction details:";
  var rejectWaUrl = 'https://wa.me/' + DESK_WHATSAPP_NUMBER + '?text=' + encodeURIComponent(rejectWaText);

  return (
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
      '<meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>ASCEND \'26 Payment Verification Notice</title>' +
    '</head>' +
    '<body style="margin:0; padding:0; background-color:#FAF7F2; font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color:#141311;">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAF7F2; padding:24px 12px;">' +
        '<tr>' +
          '<td align="center">' +
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#FFFFFF; border:1px solid #DDD6C8; border-radius:6px; overflow:hidden;">' +
              '<!-- Top Banner Image -->' +
              '<tr>' +
                '<td style="padding:0; border-bottom:1px solid #DDD6C8; text-align:center;">' +
                  '<a href="https://ascend26.vercel.app/" target="_blank" style="display:block; text-decoration:none;">' +
                    '<img src="' + BANNER_IMG_URL + '" alt="ASCEND \'26 — DCMS, University of Calicut" width="600" border="0" style="width:100%; max-width:600px; height:auto; display:block; outline:none; border:none;" />' +
                  '</a>' +
                '</td>' +
              '</tr>' +
              '<!-- Content Body -->' +
              '<tr>' +
                '<td style="padding:28px 26px 24px 26px;">' +
                  '<div style="font-size:11px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase; color:#991B1B; margin-bottom:8px;">' +
                    'Payment Verification Required' +
                  '</div>' +
                  '<h1 style="margin:0 0 12px 0; font-size:22px; font-weight:700; color:#141311; line-height:1.25;">' +
                    'We couldn\'t match your payment' +
                  '</h1>' +
                  '<p style="margin:0 0 20px 0; font-size:14px; line-height:1.6; color:#332F2A;">' +
                    'Hi <strong>' + esc_(d.name) + '</strong>, our desk couldn\'t confirm a completed UPI payment for the registration below:' +
                  '</p>' +

                  '<!-- Reference Summary -->' +
                  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #DDD6C8; border-bottom:1px solid #DDD6C8; margin-bottom:20px; font-size:13px; color:#141311;">' +
                    '<tr><td style="padding:9px 0; color:#524E46; width:36%; border-bottom:1px solid #EDE8DE;">Reference ID</td><td style="padding:9px 0; font-weight:700; color:#8A6208; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; border-bottom:1px solid #EDE8DE;">' + esc_(d.ref) + '</td></tr>' +
                    '<tr><td style="padding:9px 0; color:#524E46; border-bottom:1px solid #EDE8DE;">Event(s)</td><td style="padding:9px 0; font-weight:600; border-bottom:1px solid #EDE8DE;">' + esc_(d.events) + '</td></tr>' +
                    '<tr><td style="padding:9px 0; color:#524E46;' + (d.utr ? ' border-bottom:1px solid #EDE8DE;' : '') + '">Registration fee</td><td style="padding:9px 0; font-weight:600; color:#991B1B;' + (d.utr ? ' border-bottom:1px solid #EDE8DE;' : '') + '">₹' + esc_(d.fee) + '</td></tr>' +
                    (d.utr ? '<tr><td style="padding:9px 0; color:#524E46;">Submitted UTR</td><td style="padding:9px 0; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">' + esc_(d.utr) + '</td></tr>' : '') +
                  '</table>' +

                  '<div style="font-size:13.5px; font-weight:700; color:#141311; margin-bottom:8px;">How to fix this</div>' +
                  '<ul style="margin:0 0 22px 0; padding-left:18px; font-size:13.5px; line-height:1.6; color:#332F2A;">' +
                    '<li style="margin-bottom:6px;"><strong>Already paid?</strong> Send your payment screenshot and 12-digit UTR to our desk on WhatsApp so we can verify it manually.</li>' +
                    '<li><strong>Not paid yet?</strong> Open your registration link on the portal, complete the UPI payment, and submit your UTR.</li>' +
                  '</ul>' +

                  '<!-- Primary Action + Quiet Secondary Link -->' +
                  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:6px;">' +
                    '<tr>' +
                      '<td style="padding-right:16px;">' +
                        '<a href="' + (d.portalUrl || SITE_URL) + '" target="_blank" style="display:inline-block; padding:12px 22px; background-color:#8A6208; color:#FFFFFF; font-size:13.5px; font-weight:600; text-decoration:none; border-radius:4px;">Check or pay on portal</a>' +
                      '</td>' +
                      '<td>' +
                        '<a href="' + rejectWaUrl + '" target="_blank" style="display:inline-block; padding:10px 0; font-size:13.5px; font-weight:500; color:#141311; text-decoration:underline;">Send screenshot on WhatsApp</a>' +
                      '</td>' +
                    '</tr>' +
                  '</table>' +

                  buildEmailSignatureHtml_() +
                '</td>' +
              '</tr>' +
            '</table>' +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</body>' +
    '</html>'
  );
}

/** Generates PDF blob for confirmed delegate pass */
function buildPassPdfBlob_(d) {
  try {
    var html = buildPassPdfHtml_(d);
    var blob = Utilities.newBlob(html, 'text/html', 'ASCEND26_Delegate_Pass_' + d.ref + '.html');
    return blob.getAs('application/pdf').setName('ASCEND26_Delegate_Pass_' + d.ref + '.pdf');
  } catch (err) {
    Logger.log('Error creating PDF blob: ' + err);
    return null;
  }
}

/** Official Printable A4 Delegate Pass HTML (for PDF engine) */
function buildPassPdfHtml_(d) {
  var passLiveUrl = buildPassUrl_(d.ref);
  var qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=' + encodeURIComponent(passLiveUrl);
  var cleanTeam = formatTeamNames_(d.team);
  var cleanAcc = formatAccommodation_(d.accommodation);

  return (
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
      '<meta charset="utf-8">' +
      '<title>ASCEND \'26 Delegate Pass - ' + esc_(d.ref) + '</title>' +
      '<style>' +
        '@page { size: A4 portrait; margin: 12mm 14mm; }' +
        'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color:#141311; background:#ffffff; margin:0; padding:0; font-size:12px; line-height:1.45; }' +
        '.pass-container { border: 1.5px solid #8A6208; border-radius: 6px; padding: 24px 26px; background: #ffffff; }' +
        '.top-header { width: 100%; border-bottom: 1.5px solid #DDD6C8; padding-bottom: 14px; margin-bottom: 16px; }' +
        '.dept-title { font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #524E46; letter-spacing: 0.9px; }' +
        '.main-title { font-size: 26px; font-weight: 800; color: #141311; letter-spacing: 1px; margin: 3px 0 0 0; line-height: 1.1; }' +
        '.sub-title { font-size: 11px; font-weight: 600; color: #8A6208; text-transform: uppercase; letter-spacing: 0.8px; margin-top: 3px; }' +
        '.badge-verified { display: inline-block; border: 1.5px solid #065F46; color: #065F46; font-size: 10.5px; font-weight: 700; padding: 5px 11px; border-radius: 4px; letter-spacing: 0.8px; text-transform: uppercase; white-space: nowrap; }' +
        '.pass-grid { width: 100%; border-collapse: collapse; margin-bottom: 16px; }' +
        '.pass-grid td { padding: 7px 6px; vertical-align: top; font-size: 11.5px; border-bottom: 1px solid #EDE8DE; }' +
        '.col-label { width: 28%; font-weight: 700; color: #524E46; text-transform: uppercase; font-size: 9.5px; letter-spacing: 0.5px; }' +
        '.col-value { font-weight: 600; color: #141311; }' +
        '.ref-box { border: 1px solid #DDD6C8; background: #FAF7F2; border-radius: 4px; padding: 12px 16px; }' +
        '.ref-num { font-size: 22px; font-weight: 800; color: #8A6208; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 1.5px; margin-top: 2px; }' +
        '.instructions-box { border-top: 1px solid #DDD6C8; padding-top: 12px; font-size: 10.5px; color: #332F2A; line-height: 1.55; margin-top: 14px; }' +
        '.instructions-box h4 { margin: 0 0 6px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #141311; }' +
        '.instructions-box ol { margin: 0; padding-left: 16px; }' +
        '.instructions-box li { margin-bottom: 3px; }' +
        '.footer-sign { width: 100%; border-top: 1px solid #DDD6C8; margin-top: 18px; padding-top: 10px; font-size: 10px; color: #524E46; }' +
      '</style>' +
    '</head>' +
    '<body>' +
      '<div class="pass-container">' +
        '<table class="top-header" cellpadding="0" cellspacing="0" border="0">' +
          '<tr>' +
            '<td style="width:46px; vertical-align:middle; padding-right:12px;">' +
              '<img src="' + LOGO_IMG_URL + '" width="42" height="42" style="width:42px; height:42px; border-radius:6px; display:block;" alt="ASCEND \'26" />' +
            '</td>' +
            '<td style="vertical-align:middle;">' +
              '<div class="dept-title">Department of Commerce and Management Studies &middot; University of Calicut</div>' +
              '<div class="main-title">ASCEND \'26</div>' +
              '<div class="sub-title">27th National Level Management Fest</div>' +
            '</td>' +
            '<td align="right" valign="middle" style="white-space:nowrap;">' +
              '<div class="badge-verified">CONFIRMED PASS</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +

        '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;">' +
          '<tr>' +
            '<td valign="middle" style="width:74%;">' +
              '<div class="ref-box">' +
                '<div style="font-size:9.5px; text-transform:uppercase; letter-spacing:0.9px; color:#524E46; font-weight:700;">Reference ID</div>' +
                '<div class="ref-num">' + esc_(d.ref) + '</div>' +
              '</div>' +
            '</td>' +
            '<td align="right" valign="middle" style="padding-left:14px;">' +
              '<img src="' + qrCodeUrl + '" width="92" height="92" style="border:1px solid #DDD6C8; border-radius:4px; padding:3px; background:#fff; display:block;" alt="QR Code" />' +
              '<div style="font-size:8.5px; color:#524E46; text-align:center; margin-top:3px;">Scan to verify</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +

        '<table class="pass-grid" cellpadding="0" cellspacing="0">' +
          '<tr><td class="col-label">Lead Delegate</td><td class="col-value" style="font-size:13px; font-weight:700;">' + esc_(d.name) + '</td></tr>' +
          '<tr><td class="col-label">Institution</td><td class="col-value">' + esc_(d.college) + '</td></tr>' +
          (d.program ? '<tr><td class="col-label">Program &amp; Year</td><td class="col-value">' + esc_(d.program) + (d.year ? ' (' + esc_(d.year) + ')' : '') + '</td></tr>' : '') +
          '<tr><td class="col-label">Email</td><td class="col-value">' + esc_(d.email) + '</td></tr>' +
          '<tr><td class="col-label">Event(s)</td><td class="col-value" style="color:#8A6208; font-weight:700;">' + esc_(d.events) + '</td></tr>' +
          (cleanTeam ? '<tr><td class="col-label">Teammates</td><td class="col-value">' + esc_(cleanTeam) + '</td></tr>' : '') +
          '<tr><td class="col-label">Registration Fee</td><td class="col-value" style="color:#065F46; font-weight:700;">₹' + esc_(d.fee) + ' (verified)</td></tr>' +
          (d.utr ? '<tr><td class="col-label">UPI UTR</td><td class="col-value" style="font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">' + esc_(d.utr) + '</td></tr>' : '') +
          (cleanAcc ? '<tr><td class="col-label">Accommodation</td><td class="col-value">' + esc_(cleanAcc) + '</td></tr>' : '') +
          '<tr><td class="col-label">Dates</td><td class="col-value">' + esc_(EVENT_DATES_TEXT) + '</td></tr>' +
          '<tr><td class="col-label">Venue</td><td class="col-value">' + esc_(VENUE_TEXT) + '</td></tr>' +
        '</table>' +

        '<div class="instructions-box">' +
          '<h4>Reporting Guidelines</h4>' +
          '<ol>' +
            '<li><strong>ID check:</strong> Bring this pass (printed or digital) along with your valid college ID card to the registration desk.</li>' +
            '<li><strong>Schedule:</strong> Event timings and room allocations will be posted at <a href="https://ascend26.vercel.app/" style="color:#141311; font-weight:600;">ascend26.vercel.app</a>.</li>' +
            '<li><strong>Dress code:</strong> Formal / business attire is required for management competitions.</li>' +
            '<li><strong>Food &amp; stay:</strong> Lunch is included for main events (excluding Reel Making and E-Football/PES). Day 2 campus stay is complimentary for outstation qualifiers; paid stay is ₹100/person.</li>' +
            '<li><strong>Helpdesk:</strong> WhatsApp <strong>' + esc_(DESK_CONTACT_DISPLAY) + '</strong> (' + esc_(DESK_CONTACT_NAME) + ') for any questions.</li>' +
          '</ol>' +
        '</div>' +

        '<table class="footer-sign" cellpadding="0" cellspacing="0" border="0">' +
          '<tr>' +
            '<td valign="bottom" style="width:60%;">' +
              '<div><strong>Status:</strong> Verified by registration desk</div>' +
              '<div style="margin-top:2px; font-size:9px;">Department of Commerce and Management Studies, University of Calicut</div>' +
            '</td>' +
            '<td align="right" valign="bottom" style="width:40%;">' +
              '<div style="font-weight:700; color:#141311;">ASCEND \'26 Desk</div>' +
              '<div style="font-size:9.5px; color:#8A6208;">dcms.ascend26@gmail.com</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +
      '</div>' +
    '</body>' +
    '</html>'
  );
}

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onDeskEdit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onDeskEdit').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onEdit().create();
}

// =============== formatting, dropdowns, summary ===============
function applyFormatting_(sh) {
  sh.setFrozenRows(1);
  var yesNo = SpreadsheetApp.newDataValidation().requireValueInList(['YES', 'NO'], true).setAllowInvalid(false).build();
  var yesOnly = SpreadsheetApp.newDataValidation().requireValueInList(['YES'], true).setAllowInvalid(false).build();
  sh.getRange(2, COL.VERIFIED, 2000, 1).setDataValidation(yesNo);
  sh.getRange(2, COL.CHECKIN, 2000, 1).setDataValidation(yesOnly);
  sh.getRange(2, 14, 2000, 1).setNumberFormat('0');

  var pay = sh.getRange(2, COL.STATUS, 2000, 1);
  var ver = sh.getRange(2, COL.VERIFIED, 2000, 1);
  var chk = sh.getRange(2, COL.CHECKIN, 2000, 1);
  var rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextContains('DUPLICATE').setBackground('#f4c7c3').setRanges([pay]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith('Paid').setBackground('#fff2cc').setRanges([pay]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('YES').setBackground('#b7e1cd').setRanges([ver, chk]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('NO').setBackground('#f4c7c3').setRanges([ver]).build()
  ];
  sh.setConditionalFormatRules(rules);
}

function setupSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = getSheet_();
  var n = "'" + data.getName() + "'!";
  var rng = function (col) { return n + col + '2:' + col + '2000'; };
  var sum = ss.getSheetByName('Summary') || ss.insertSheet('Summary');
  sum.clear();

  sum.getRange(1, 1).setValue("ASCEND '26 — registration summary (live)").setFontWeight('bold').setFontSize(14);
  var metrics = [
    ['Total registrations', '=COUNTA(' + rng('B') + ')'],
    ['Verified by desk (YES)', '=COUNTIF(' + rng('R') + ',"YES")'],
    ['Paid by delegate — awaiting verification', '=COUNTIFS(' + rng('P') + ',"Paid*",' + rng('R') + ',"")'],
    ['Payment rejected (NO)', '=COUNTIF(' + rng('R') + ',"NO")'],
    ['Registered but not paid yet', '=COUNTIF(' + rng('P') + ',"Unpaid")'],
    ['Duplicate UTR — review', '=COUNTIF(' + rng('P') + ',"DUPLICATE*")'],
    ['Money verified (₹)', '=SUMIFS(' + rng('N') + ',' + rng('R') + ',"YES")'],
    ['Money awaiting verification (₹)', '=SUMIFS(' + rng('N') + ',' + rng('P') + ',"Paid*",' + rng('R') + ',"")'],
    ['Checked in at the desk', '=COUNTIF(' + rng('U') + ',"YES")'],
    ['Campus accommodation requests', '=COUNTIF(' + rng('K') + ',"Yes*")']
  ];
  for (var i = 0; i < metrics.length; i++) {
    sum.getRange(3 + i, 1).setValue(metrics[i][0]);
    sum.getRange(3 + i, 2).setFormula(metrics[i][1]);
  }

  var top = 3 + metrics.length + 2;
  sum.getRange(top, 1, 1, 5).setValues([['Event', 'Registrations', 'Verified', 'Awaiting verification', 'Checked in']]).setFontWeight('bold');
  for (var k = 0; k < EVENT_TITLES.length; k++) {
    var row = top + 1 + k;
    var m = '"*"&A' + row + '&"*"';
    sum.getRange(row, 1).setValue(EVENT_TITLES[k]);
    sum.getRange(row, 2).setFormula('=COUNTIF(' + rng('I') + ',' + m + ')');
    sum.getRange(row, 3).setFormula('=COUNTIFS(' + rng('I') + ',' + m + ',' + rng('R') + ',"YES")');
    sum.getRange(row, 4).setFormula('=COUNTIFS(' + rng('I') + ',' + m + ',' + rng('P') + ',"Paid*",' + rng('R') + ',"")');
    sum.getRange(row, 5).setFormula('=COUNTIFS(' + rng('I') + ',' + m + ',' + rng('U') + ',"YES")');
  }
  sum.setColumnWidth(1, 330);
  sum.setColumnWidths(2, 4, 150);
}

/** Run ONCE from the editor (and again if you ever change the settings above). */
function setupAll() {
  var sh = getSheet_();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  applyFormatting_(sh);
  setupSummary();
  installTriggers();
}

function setup() { setupAll(); }   // old name still works
