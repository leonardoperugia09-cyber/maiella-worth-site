import { GBP, lookupPostcode, arrosticiniMinimum, checkArrosticini, evaluateCart } from './rules.mjs';
import { getCart, setCart, getPostcode, setPostcode, countItems } from './cart.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shop = JSON.parse($('#shop-data').textContent);
const a = shop.arrosticini;
let pc = getPostcode();
const zone = () => pc?.zone || null;

// ---- Postcode check ----
const pcForm = $('[data-postcode-form]'), pcOut = $('[data-postcode-result]', pcForm), pcInput = $('#pc');
const describe = () => {
  if (!pc) return;
  pcInput.value = pc.postcode;
  pcOut.className = 'pc-result ok';
  pcOut.textContent = pc.zone === 'london'
    ? `${pc.postcode} is in London: arrosticini from ${a.minimum}, delivery ${GBP(shop.delivery.london.fee)}.`
    : `${pc.postcode} is outside London: arrosticini from ${a.minimumOutsideLondon}, delivery ${GBP(shop.delivery.uk.fee)}.`;
};
describe();
pcForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  pcOut.className = 'pc-result'; pcOut.textContent = 'Checking…';
  const r = await lookupPostcode(pcInput.value).catch(() => ({ ok: false, error: 'The postcode check is unavailable right now. Try again in a minute.' }));
  if (!r.ok) { pcOut.className = 'pc-result err'; pcOut.textContent = r.error; pcInput.setAttribute('aria-invalid', 'true'); return; }
  pcInput.setAttribute('aria-invalid', 'false');
  pc = { postcode: r.postcode, zone: r.zone, district: r.district }; setPostcode(pc); describe();
  if (qty && qty < arrosticiniMinimum(shop, zone())) qty = arrosticiniMinimum(shop, zone());
  paintA();
});

// ---- Arrosticini builder ----
const box = $('[data-arrosticini]');
const out = $('[data-qty]', box), dec = $('[data-dec]', box), inc = $('[data-inc]', box);
let qty = getCart().arrosticini || arrosticiniMinimum(shop, zone());
function paintA() {
  const min = arrosticiniMinimum(shop, zone());
  out.textContent = qty;
  dec.disabled = qty - a.step < min;
  $('[data-a-total]').textContent = GBP(qty * a.pricePerPiece);
  const lines = Math.round(qty / a.step), minLines = Math.round(min / a.step);
  $('[data-skewers]').innerHTML = Array.from({ length: lines }, (_, i) => `<span class="skewer${i < minLines ? ' min' : ''}" style="animation-delay:${Math.min(i, 12) * 25}ms"></span>`).join('');
  $('[data-a-rule]').textContent = zone() === 'uk'
    ? `Outside London the minimum is ${a.minimumOutsideLondon}.`
    : zone() === 'london' ? `London minimum ${a.minimum}.` : `Minimum ${a.minimum} in London, ${a.minimumOutsideLondon} elsewhere: check your postcode above.`;
  const inCart = getCart().arrosticini;
  $('[data-a-add]').textContent = inCart ? (inCart === qty ? `${qty} arrosticini in your basket` : 'Update arrosticini in basket') : 'Add arrosticini to basket';
}
dec.onclick = () => { qty = Math.max(arrosticiniMinimum(shop, zone()), qty - a.step); paintA(); };
inc.onclick = () => { qty += a.step; paintA(); };
$('[data-a-add]').onclick = () => {
  const err = checkArrosticini(qty, shop, zone() || 'london');
  $('[data-a-error]').textContent = err || '';
  if (err) return;
  const first = !getCart().arrosticini;
  const c = getCart(); c.arrosticini = qty; setCart(c); paintA(); paintW();
  // Offer the wine straight after the arrosticini, as the owner asked.
  if (first) $('#wine').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
};
paintA();

// ---- Wines ----
const wines = getCart().wines;
const meter = $('[data-bottle-meter]');
function paintW() {
  const total = Object.values(wines).reduce((s, n) => s + n, 0);
  const withArrosticini = getCart().arrosticini > 0;
  $('[data-addon-note]').hidden = !withArrosticini;
  meter.hidden = withArrosticini;
  $$('.bm-cells span', meter).forEach((s, i) => s.classList.toggle('on', i < total));
  meter.classList.toggle('done', total >= shop.wineMinimum);
  $('[data-bottle-text]').textContent = total >= shop.wineMinimum
    ? `${total} bottles, ready to add.`
    : total ? `${total} of ${shop.wineMinimum}: add ${shop.wineMinimum - total} more, any wine, or add arrosticini to your order.` : `On its own, wine is sold from ${shop.wineMinimum} bottles, mixed as you like.`;
  $('[data-w-add]').textContent = total === 1 ? 'Add 1 bottle to basket' : total ? `Add ${total} bottles to basket` : 'Add wine to basket';
  $$('[data-wine]').forEach((li) => {
    const n = wines[li.dataset.wine] || 0;
    $('[data-qty]', li).textContent = n; $('[data-dec]', li).disabled = n === 0; li.classList.toggle('picked', n > 0);
  });
}
$$('[data-wine]').forEach((li) => {
  const sku = li.dataset.wine;
  $('[data-inc]', li).onclick = () => { wines[sku] = (wines[sku] || 0) + 1; paintW(); };
  $('[data-dec]', li).onclick = () => { wines[sku] = Math.max(0, (wines[sku] || 0) - 1); if (!wines[sku]) delete wines[sku]; paintW(); };
});
$('[data-w-add]').onclick = () => {
  const c = getCart(); c.wines = { ...wines };
  const err = evaluateCart({ arrosticini: c.arrosticini, wines: c.wines }, shop, 'london').errors.find((x) => x.field === 'wine');
  $('[data-w-error]').textContent = err ? err.message : '';
  if (err) return;
  setCart(c);
};
paintW();

// ---- Basket bar ----
const bar = $('[data-basket-bar]');
function paintBar() {
  const c = getCart(), n = countItems(c);
  bar.hidden = !n;
  if (!n) return;
  const ev = evaluateCart(c, shop, zone());
  $('[data-bar-count]').textContent = `${n} item${n === 1 ? '' : 's'} in your basket`;
  $('[data-bar-total]').textContent = GBP(ev.subtotal);
}
document.addEventListener('cart:change', () => { paintBar(); paintA(); paintW(); });
paintBar();
