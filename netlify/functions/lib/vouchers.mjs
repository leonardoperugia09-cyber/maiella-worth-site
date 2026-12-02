import crypto from 'node:crypto';

// Codes like MW-7KQ4-X9PD: no 0/O/1/I, so they can be read out at the till.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newVoucherCode() {
  const bytes = crypto.randomBytes(8);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return 'MW-' + chars.slice(0, 4) + '-' + chars.slice(4, 8);
}
export const normaliseCode = (s) => {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = c.startsWith('MW') ? c.slice(2) : c;
  return body.length === 8 ? 'MW-' + body.slice(0, 4) + '-' + body.slice(4) : null;
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gbp = (n) => '£' + Number(n).toFixed(2);

// Email through Resend (https://resend.com). Without a key the email is logged, not sent.
export async function sendEmail(to, subject, html) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.warn('Email not configured; would send to', to, subject);
    return false;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html })
  });
  if (!res.ok) console.error('Email failed', res.status, await res.text());
  return res.ok;
}

export function voucherEmail(vouchers, shop, site) {
  const cards = vouchers.map((v) => `
    <table role="presentation" width="100%" style="border:2px solid #2a1b12;margin:0 0 24px;border-collapse:collapse;background:#f6efe3">
      <tr><td style="padding:28px 28px 8px;font:600 14px Georgia,serif;color:#5b5f2e;letter-spacing:.06em">MAIELLA WORTH · GIFT VOUCHER</td></tr>
      <tr><td style="padding:0 28px;font:400 56px Georgia,serif;color:#2a1b12">${gbp(v.value)}</td></tr>
      ${v.recipient ? `<tr><td style="padding:8px 28px 0;font:16px Arial,sans-serif;color:#2a1b12">For ${esc(v.recipient)}</td></tr>` : ''}
      ${v.message ? `<tr><td style="padding:8px 28px 0;font:italic 16px Georgia,serif;color:#2a1b12">“${esc(v.message)}”</td></tr>` : ''}
      <tr><td style="padding:24px 28px 8px;font:13px Arial,sans-serif;color:#5a4636">Voucher code</td></tr>
      <tr><td style="padding:0 28px 28px;font:700 30px 'Courier New',monospace;letter-spacing:.12em;color:#9d3f1c">${esc(v.code)}</td></tr>
    </table>`).join('');
  return `<div style="max-width:560px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;color:#2a1b12">
    <p style="font:20px Georgia,serif">Grazie! Here is your gift voucher.</p>
    ${cards}
    <p style="font-size:15px;line-height:1.5">Show the code at the till at ${esc(site.address)}. ${esc(shop.vouchers.terms)}</p>
    <p style="font-size:15px">Maiella Worth · ${esc(site.phone)}</p></div>`;
}

export function orderEmail(session, items, vouchers) {
  const c = session.customer_details || {};
  const ship = session.collected_information?.shipping_details || session.shipping_details || {};
  const a = ship.address || {};
  const rows = items.map((i) => `<tr><td>${esc(i.quantity)} × ${esc(i.description)}</td><td style="text-align:right">${gbp(i.amount_total / 100)}</td></tr>`).join('');
  return `<h2>New paid order</h2>
    <p>${esc(c.name)} · ${esc(c.email)} · ${esc(c.phone)}</p>
    ${a.line1 ? `<p>Deliver to: ${esc(ship.name)}, ${esc(a.line1)} ${esc(a.line2 || '')}, ${esc(a.city)} ${esc(a.postal_code)} (zone: ${esc(session.metadata?.zone)})</p>` : '<p>No delivery (vouchers only).</p>'}
    <table cellpadding="6">${rows}<tr><td><b>Total paid</b></td><td style="text-align:right"><b>${gbp(session.amount_total / 100)}</b></td></tr></table>
    ${vouchers.length ? `<p>Vouchers issued: ${vouchers.map((v) => esc(v.code) + ' (' + gbp(v.value) + ')').join(', ')}</p>` : ''}
    ${session.metadata?.note ? `<p>Note: ${esc(session.metadata.note)}</p>` : ''}
    <p>Stripe session ${esc(session.id)}</p>`;
}
