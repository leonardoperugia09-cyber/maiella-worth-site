// POST /api/stripe-webhook
// The only place orders are fulfilled. Handles checkout.session.completed and
// checkout.session.async_payment_succeeded, and acts only when payment_status is 'paid'.
// Issues unique gift voucher codes, emails them to the buyer and notifies the restaurant.
import Stripe from 'stripe';
import { getStore } from '@netlify/blobs';
import shop from '../../content/shop.json' with { type: 'json' };
import site from '../../content/site.json' with { type: 'json' };
import { newVoucherCode, sendEmail, voucherEmail, orderEmail } from './lib/vouchers.mjs';

export default async (req) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-11-18.endive' });
  const raw = await req.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) return new Response('ignored');
  const session = event.data.object;
  if (session.payment_status !== 'paid') return new Response('awaiting payment');

  // Stripe can deliver the same event more than once: handle each session only once.
  const orders = getStore('orders');
  const first = await orders.setJSON(session.id, { status: 'processing', at: new Date().toISOString() }, { onlyIfNew: true });
  if (!first.modified) return new Response('already handled');

  try {
    return await fulfil(stripe, orders, session);
  } catch (e) {
    // Remove the marker so Stripe's automatic retry can process the order again.
    console.error('Fulfilment failed', session.id, e);
    await orders.delete(session.id);
    return new Response('retry', { status: 500 });
  }
};

async function fulfil(stripe, orders, session) {
  const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ['data.price.product'] });
  const customer = session.customer_details || {};
  const store = getStore('vouchers');
  let wanted = [];
  try { wanted = JSON.parse(session.metadata?.vouchers || '[]'); } catch { wanted = []; }
  const issued = [];

  for (const item of items.data) {
    if (item.price?.product?.metadata?.kind !== 'voucher') continue;
    const value = item.price.unit_amount / 100;
    for (let i = 0; i < item.quantity; i++) {
      const detail = wanted.find((w) => w.v === value && !w.used) || {};
      detail.used = true;
      let code, res;
      do {
        code = newVoucherCode();
        res = await store.setJSON(code, {
          code, value, status: 'active', session: session.id,
          buyer: customer.email || '', recipient: detail.r || '', message: detail.m || '',
          issuedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + shop.vouchers.validityMonths * 30.44 * 864e5).toISOString()
        }, { onlyIfNew: true });
      } while (!res.modified);
      issued.push({ code, value, recipient: detail.r || '', message: detail.m || '' });
    }
  }

  if (issued.length && customer.email) await sendEmail(customer.email, 'Your Maiella Worth gift voucher', voucherEmail(issued, shop, site));
  await sendEmail(process.env.ORDERS_EMAIL || site.email, 'New online order ' + session.id.slice(-8), orderEmail(session, items.data, issued));
  await orders.setJSON(session.id, { status: 'fulfilled', vouchers: issued.map((v) => v.code), email: customer.email || '', total: session.amount_total / 100, zone: session.metadata?.zone, at: new Date().toISOString() });
  return new Response('ok');
}

export const config = { path: '/api/stripe-webhook' };
