/**
 * Email sending. Configure ONE of these in .env.local / Vercel:
 *   Gmail (easiest, free ~500/day):  GMAIL_USER + GMAIL_APP_PASSWORD
 *   Resend (needs your own domain):  RESEND_API_KEY + MAIL_FROM
 * With neither set, emails are printed in the terminal instead (handy for testing).
 */
import { SITE_NAME } from '@/lib/defaults';

export function mailMode() {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return 'gmail';
  return 'console';
}

export const isEmail = (e) => typeof e === 'string' && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

let transporter;

export async function sendMail({ to, subject, html, text }) {
  const mode = mailMode();
  try {
    if (mode === 'resend') {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: process.env.MAIL_FROM || `${SITE_NAME} <onboarding@resend.dev>`, to, subject, html, text }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
      return { sent: true };
    }
    if (mode === 'gmail') {
      if (!transporter) {
        const nodemailer = (await import('nodemailer')).default;
        transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.GMAIL_USER.trim(), pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') },
        });
      }
      await transporter.sendMail({ from: `${SITE_NAME} <${process.env.GMAIL_USER.trim()}>`, to, subject, html, text });
      return { sent: true };
    }
    console.log(`\n📧 [email not configured — printing instead]\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return { sent: false, reason: 'not-configured' };
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return { sent: false, reason: e.message };
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#f6f1e9;font-family:Georgia,serif;color:#2b2420">
<div style="max-width:520px;margin:0 auto;padding:28px 18px">
<p style="text-align:center;font-size:26px;color:#8a6a3b;margin:0 0 18px">${SITE_NAME}</p>
<div style="background:#fff;border-radius:16px;padding:26px 24px;border:1px solid #eee2cf">
<h1 style="font-size:22px;margin:0 0 14px;font-weight:600">${title}</h1>
${bodyHtml}
</div>
<p style="text-align:center;font-size:12px;color:#9a8c7c;margin-top:18px;font-family:Arial,sans-serif">You get this because you created an invitation on ${SITE_NAME}.</p>
</div></body></html>`;
}

const button = (href, label) =>
  `<p style="margin:22px 0 8px"><a href="${esc(href)}" style="background:#2b2420;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-size:14px">${esc(label)}</a></p>`;

export function welcomeEmail({ names, publicUrl, editUrl }) {
  return {
    subject: `Your invitation for ${names} is ready 💌`,
    text: `Your invitation for ${names} is ready.\n\nShare with guests: ${publicUrl}\nYour private edit link (keep it safe): ${editUrl}\n\nRSVPs will be emailed to this address.`,
    html: layout(`Your invitation is ready 💌`, `
<p style="font-size:16px;line-height:1.6">The invitation for <b>${esc(names)}</b> has been created.</p>
<p style="font-family:Arial,sans-serif;font-size:13px;color:#8a7a66;margin:18px 0 4px">LINK TO SHARE WITH GUESTS</p>
<p style="margin:0"><a href="${esc(publicUrl)}" style="color:#8a6a3b">${esc(publicUrl)}</a></p>
${button(editUrl, 'Edit my invitation')}
<p style="font-family:Arial,sans-serif;font-size:12px;color:#9a8c7c">🔒 The edit button is your private login — don't forward this email. New RSVPs will arrive at this address.</p>`),
  };
}

export function rsvpEmail({ names, rsvp, totals, askGuests, editUrl }) {
  const status = rsvp.attending ? (askGuests ? `✅ Attending · ${rsvp.guests} guest${rsvp.guests === 1 ? '' : 's'}` : '✅ Attending') : '❌ Declined';
  const rows = [
    ['Name', rsvp.name],
    ['Response', status],
    rsvp.phone && ['Phone', rsvp.phone],
    rsvp.message && ['Message', `“${rsvp.message}”`],
  ].filter(Boolean);
  return {
    subject: `New RSVP: ${rsvp.name} — ${rsvp.attending ? (askGuests ? `${rsvp.guests} attending` : 'attending') : 'declined'}`,
    text: `New RSVP for ${names}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nTotals: ${totals.responses} responses, ${totals.attending} attending${askGuests ? `, ${totals.guests} guests` : ''}, ${totals.declined} declined.\n\nSee all responses: ${editUrl}`,
    html: layout(`New RSVP for ${esc(names)}`, `
<table style="width:100%;border-collapse:collapse;font-size:15px">
${rows.map(([k, v]) => `<tr><td style="padding:8px 0;color:#8a7a66;font-family:Arial,sans-serif;font-size:13px;width:100px;vertical-align:top">${esc(k)}</td><td style="padding:8px 0">${esc(v)}</td></tr>`).join('')}
</table>
<div style="margin-top:18px;background:#fbf6ec;border-radius:12px;padding:14px;font-family:Arial,sans-serif;font-size:13px;text-align:center">
<b style="font-size:18px">${totals.attending}</b> attending${askGuests ? ` · <b style="font-size:18px">${totals.guests}</b> guests` : ''} · ${totals.declined} declined · ${totals.responses} responses
</div>
${button(editUrl, 'See all responses')}`),
  };
}

export function recoverEmail({ items }) {
  const list = items.map((i) => `<li style="margin:10px 0"><b>${esc(i.names)}</b><br><a href="${esc(i.editUrl)}" style="color:#8a6a3b;font-family:Arial,sans-serif;font-size:13px">Edit</a> · <a href="${esc(i.publicUrl)}" style="color:#8a6a3b;font-family:Arial,sans-serif;font-size:13px">View</a></li>`).join('');
  return {
    subject: `Your ${SITE_NAME} invitations`,
    text: `Here are your invitations:\n\n${items.map((i) => `${i.names}\n  Edit: ${i.editUrl}\n  View: ${i.publicUrl}`).join('\n\n')}`,
    html: layout('Your invitations', `<p style="font-size:15px">Use these links to edit or view your invitations:</p><ul style="padding-left:18px">${list}</ul>
<p style="font-family:Arial,sans-serif;font-size:12px;color:#9a8c7c">🔒 Edit links are private — don't forward this email.</p>`),
  };
}

export function deleteWarningEmail({ names, deleteDate, keepUrl, publicUrl }) {
  return {
    subject: `Your invitation for ${names} will be removed on ${deleteDate}`,
    text: `Your invitation for ${names} (${publicUrl}) is set to be deleted automatically on ${deleteDate}, together with its photos, RSVPs and wishes.\n\nWant to keep it? Open your editor and switch on "Keep online forever": ${keepUrl}\n\nTip: download your guest list from the Responses tab before then.`,
    html: layout('Your invitation will be removed soon', `
<p style="font-size:16px;line-height:1.6">The invitation for <b>${esc(names)}</b> will be <b>deleted automatically on ${esc(deleteDate)}</b> — including its photos, RSVPs and wishes.</p>
<p style="font-size:15px;line-height:1.6">Want to keep it as a memory? Open your editor and switch on <b>“Keep online forever”</b>.</p>
${button(keepUrl, 'Keep my invitation')}
<p style="font-family:Arial,sans-serif;font-size:12px;color:#9a8c7c">Tip: download your guest list from the Responses tab before it's removed.</p>`),
  };
}
