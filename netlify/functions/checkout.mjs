// POST /api/checkout
// Re-checks the basket against the shop rules with server-side prices,
// verifies the delivery postcode, then creates a Stripe Checkout Session.
// Nothing is marked paid here: fulfilment happens only in the webhook.
import Stripe from 'stripe';
import shop from '../../content/shop.json' with { type: 'json' };
import { evaluateCart, lookupPostcode } from '../../js/rules.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const letters = () => Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return json(503, { error: 'Online payments are not connected yet.' });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Invalid request.' }); }
  const cart = body.cart || {};
  const customer = body.customer || {};

  // The delivery zone is decided here from the postcode, never taken from the browser.
  let zone = null, postcode = null;
  const hasPhysical = Number(cart.arrosticini) > 0 || Object.values(cart.wines || {}).some((n) => Number(n) > 0);
  if (hasPhysical) {
    const pc = await lookupPostcode(customer.postcode);
    if (!pc.ok) return json(400, { error: pc.error, field: 'postcode' });
    zone = pc.zone; postcode = pc.postcode;
  }
  const order = evaluateCart(cart, shop, zone);
  if (!order.ok) return json(400, { error: order.errors[0].message, errors: order.errors });

  const name = String(customer.name || '').trim().slice(0, 100);
  const email = String(customer.email || '').trim().slice(0, 200);
  const phone = String(customer.phone || '').trim().slice(0, 30);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Enter your name and a valid email.', field: 'contact' });
  if (order.needsDelivery && (!customer.line1 || !customer.city)) return json(400, { error: 'Enter your delivery address.', field: 'address' });

  const stripe = new Stripe(key, { apiVersion: '2026-11-18.endive' });
  const site = process.env.URL || new URL(req.url).origin;

  const stripeCustomer = await stripe.customers.create({
    name, email, phone: phone || undefined,
    ...(order.needsDelivery ? { shipping: { name, phone: phone || undefined, address: {
      line1: String(customer.line1).slice(0, 200), line2: String(customer.line2 || '').slice(0, 200) || undefined,
      city: String(customer.city).slice(0, 100), postal_code: postcode, country: 'GB' } } } : {})
  });

  const line_items = order.lines.map((l) => ({
    quantity: l.qty,
    price_data: { currency: 'gbp', unit_amount: Math.round(l.unit * 100), product_data: { name: l.name, metadata: { sku: l.sku, kind: l.kind } } }
  }));
  const vouchers = order.lines.filter((l) => l.kind === 'voucher').map((l) => ({ v: l.unit, r: l.recipient, m: l.message }));

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer: stripeCustomer.id,
    line_items,
    ...(order.needsDelivery ? { shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: shop.delivery[zone].label, fixed_amount: { amount: Math.round(order.delivery * 100), currency: 'gbp' } } }] } : {}),
    phone_number_collection: { enabled: !phone },
    success_url: site + '/order-complete.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: site + '/cart.html',
    integration_identifier: 'maiella-shop-' + letters(),
    metadata: { zone: zone || 'none', postcode: postcode || '', vouchers: JSON.stringify(vouchers).slice(0, 500), note: String(body.note || '').slice(0, 450) }
  });
  return json(200, { url: session.url });
};

export const config = { path: '/api/checkout' };
