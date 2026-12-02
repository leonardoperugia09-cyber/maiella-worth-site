// Ordering rules for the Maiella Worth shop.
// Shared by the browser (to guide the customer) and the checkout function
// (which re-checks every order before any payment is created).

export const GBP = (n) => '£' + (Math.round(n * 100) / 100).toFixed(2);

export function normalisePostcode(raw) {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length < 5 || s.length > 7) return null;
  const pc = s.slice(0, -3) + ' ' + s.slice(-3);
  return /^[A-Z]{1,2}[0-9][0-9A-Z]? [0-9][A-Z]{2}$/.test(pc) ? pc : null;
}

// Decide the delivery zone from a postcodes.io result.
// London = the Greater London region; anywhere else in Great Britain = 'uk'.
export function zoneFromLookup(result) {
  if (!result) return null;
  if (result.region === 'London') return 'london';
  if (['England', 'Scotland', 'Wales'].includes(result.country)) return 'uk';
  return null; // Northern Ireland, Channel Islands, Isle of Man: not delivered
}

export async function lookupPostcode(raw, fetchImpl = fetch) {
  const pc = normalisePostcode(raw);
  if (!pc) return { ok: false, error: 'Enter a full UK postcode, for example SW8 3JX.' };
  const res = await fetchImpl('https://api.postcodes.io/postcodes/' + encodeURIComponent(pc));
  if (res.status === 404) return { ok: false, error: 'We couldn’t find that postcode. Check it and try again.' };
  if (!res.ok) return { ok: false, error: 'The postcode check is unavailable right now. Try again in a minute.' };
  const data = await res.json();
  const zone = zoneFromLookup(data.result);
  if (!zone) return { ok: false, error: 'We deliver to England, Scotland and Wales only.' };
  return { ok: true, postcode: data.result.postcode, zone, district: data.result.admin_district };
}

export function arrosticiniMinimum(shop, zone) {
  const a = shop.arrosticini;
  return zone === 'uk' ? Math.max(a.minimum, a.minimumOutsideLondon) : a.minimum;
}

export function checkArrosticini(qty, shop, zone) {
  const a = shop.arrosticini;
  if (!qty) return null;
  if (!Number.isInteger(qty) || qty < 0) return 'Choose a quantity of arrosticini.';
  const min = arrosticiniMinimum(shop, zone);
  if (qty < min) {
    return zone === 'uk'
      ? `Outside London the minimum is ${min} arrosticini.`
      : `The minimum order is ${min} arrosticini.`;
  }
  if (qty % a.step !== 0) return `Arrosticini are sold in steps of ${a.step} (for example ${min}, ${min + a.step}, ${min + 2 * a.step}).`;
  return null;
}

// cart = { arrosticini: number, wines: { sku: qty }, vouchers: [{ value, recipient, message }] }
export function evaluateCart(cart, shop, zone) {
  const errors = [];
  const lines = [];
  const a = shop.arrosticini;
  const qty = Number(cart.arrosticini || 0);
  const aErr = checkArrosticini(qty, shop, zone || 'london');
  if (qty) {
    if (aErr) errors.push({ field: 'arrosticini', message: aErr });
    lines.push({ sku: a.sku, kind: 'arrosticini', name: a.name, qty, unit: a.pricePerPiece, total: qty * a.pricePerPiece });
  }
  let bottles = 0;
  for (const [sku, n] of Object.entries(cart.wines || {})) {
    const w = shop.wines.find((x) => x.sku === sku);
    const q = Number(n);
    if (!w || !Number.isInteger(q) || q <= 0) continue;
    bottles += q;
    lines.push({ sku, kind: 'wine', name: w.name, qty: q, unit: w.price, total: q * w.price });
  }
  // Wine on its own needs a case of at least wineMinimum bottles.
  // With arrosticini in the order, any number of bottles can be added.
  if (bottles > 0 && bottles < shop.wineMinimum && !qty) {
    errors.push({ field: 'wine', message: `Wine on its own is sold from ${shop.wineMinimum} bottles. You have ${bottles}: add ${shop.wineMinimum - bottles} more (you can mix wines), or add arrosticini to your order and keep any number of bottles.` });
  }
  for (const v of cart.vouchers || []) {
    const value = Number(v.value);
    if (!shop.vouchers.values.includes(value)) { errors.push({ field: 'voucher', message: 'Choose one of the voucher values.' }); continue; }
    lines.push({ sku: 'voucher-' + value, kind: 'voucher', name: `Gift voucher ${GBP(value)}`, qty: 1, unit: value, total: value, recipient: String(v.recipient || '').slice(0, 80), message: String(v.message || '').slice(0, 300) });
  }
  const needsDelivery = lines.some((l) => l.kind !== 'voucher');
  if (needsDelivery && !zone) errors.push({ field: 'postcode', message: 'Enter your delivery postcode to check delivery.' });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const delivery = needsDelivery && zone ? shop.delivery[zone].fee : 0;
  if (!lines.length) errors.push({ field: 'cart', message: 'Your basket is empty.' });
  return { ok: errors.length === 0, errors, lines, bottles, subtotal, delivery, total: subtotal + delivery, needsDelivery };
}
