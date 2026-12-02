// POST /api/voucher  { action: 'check' | 'redeem', code, pin }
// Used by staff at the till (staff/vouchers.html). Protected by STAFF_PIN.
// Redeeming uses a conditional write, so the same code can never be used twice,
// even if two tills try at the same moment.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { normaliseCode } from './lib/vouchers.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  if (!process.env.STAFF_PIN) return json(503, { error: 'Voucher checking is not set up yet.' });
  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Invalid request.' }); }
  if (!same(body.pin || '', process.env.STAFF_PIN)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return json(401, { error: 'Wrong staff PIN.' });
  }
  const code = normaliseCode(body.code);
  if (!code) return json(400, { error: 'Enter a code like MW-7KQ4-X9PD.' });

  const store = getStore({ name: 'vouchers', consistency: 'strong' });
  const found = await store.getWithMetadata(code, { type: 'json' });
  if (!found) return json(404, { error: 'No voucher with this code.' });
  const v = found.data;
  const expired = v.expiresAt && new Date(v.expiresAt) < new Date();
  const view = { code: v.code, value: v.value, status: expired && v.status === 'active' ? 'expired' : v.status, recipient: v.recipient, issuedAt: v.issuedAt, expiresAt: v.expiresAt, redeemedAt: v.redeemedAt };

  if (body.action === 'check') return json(200, view);
  if (body.action !== 'redeem') return json(400, { error: 'Unknown action.' });
  if (v.status !== 'active') return json(409, { ...view, error: 'This voucher was already used on ' + new Date(v.redeemedAt).toLocaleString('en-GB') + '.' });
  if (expired) return json(409, { ...view, error: 'This voucher has expired.' });

  const redeemed = { ...v, status: 'redeemed', redeemedAt: new Date().toISOString(), redeemedBy: String(body.staff || '').slice(0, 40) };
  const res = await store.setJSON(code, redeemed, { onlyIfMatch: found.etag });
  if (!res.modified) return json(409, { error: 'This voucher was just used at another till. Check it again.' });
  return json(200, { ...view, status: 'redeemed', redeemedAt: redeemed.redeemedAt });
};

export const config = { path: '/api/voucher' };
