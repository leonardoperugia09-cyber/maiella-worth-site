import { GBP, lookupPostcode, arrosticiniMinimum, evaluateCart } from './rules.mjs';
import { getCart, setCart, getPostcode, setPostcode } from './cart.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shop = JSON.parse($('#shop-data').textContent);
const a = shop.arrosticini;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const form = $('[data-checkout]'), errBox = $('[data-checkout-error]'), pcOut = $('[data-postcode-result]', form);
let pc = getPostcode();
if (pc) form.postcode.value = pc.postcode;

function render() {
  const c = getCart();
  const ev = evaluateCart(c, shop, pc?.zone || null);
  const list = $('[data-cart-lines]');
  if (!ev.lines.length) {
    list.innerHTML = `<p class="empty">Your basket is empty. <a href="shop.html">Visit the shop</a> or <a href="vouchers.html">buy a gift voucher</a>.</p>`;
    form.hidden = true; return;
  }
  form.hidden = false;
  let vi = 0;
  list.innerHTML = ev.lines.map((l) => {
    if (l.kind === 'arrosticini') return line(a.image, l, `${l.qty} skewers × ${GBP(l.unit)}`, `<div class="stepper" ><button type="button" data-a="-1" aria-label="${a.step} fewer">−</button><output>${l.qty}</output><button type="button" data-a="1" aria-label="${a.step} more">+</button></div>`, 'data-rm-a');
    if (l.kind === 'wine') { const w = shop.wines.find((x) => x.sku === l.sku); return line(w.image, l, `${w.style} · ${GBP(l.unit)} a bottle`, `<div class="stepper"><button type="button" data-w="${esc(l.sku)}" data-d="-1" aria-label="One bottle less">−</button><output>${l.qty}</output><button type="button" data-w="${esc(l.sku)}" data-d="1" aria-label="One bottle more">+</button></div>`, `data-rm-w="${esc(l.sku)}"`); }
    const i = vi++;
    return line('images/table-glasses.webp', l, [l.recipient && `For ${esc(l.recipient)}`, 'Sent by email'].filter(Boolean).join(' · '), '', `data-rm-v="${i}"`);
  }).join('');
  $('[data-delivery-fields]').hidden = !ev.needsDelivery;
  $$('[data-delivery-fields] [required]').forEach((el) => { el.required = ev.needsDelivery; });

  const rows = [['Subtotal', GBP(ev.subtotal)]];
  if (ev.needsDelivery) rows.push([pc ? shop.delivery[pc.zone].label : 'Delivery', pc ? GBP(ev.delivery) : 'Enter postcode']);
  $('[data-totals]').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + `<dt class="grand">Total</dt><dd class="grand">${GBP(ev.total)}</dd>`;
  const problems = ev.errors.filter((e) => e.field !== 'postcode');
  errBox.innerHTML = problems.map((e) => `<p>${esc(e.message)}</p>`).join('');
  $('[data-pay]').disabled = problems.length > 0;
}

function line(img, l, meta, control, rm) {
  return `<div class="cl"><img src="${esc(img)}" alt=""><div><p class="cl-name">${esc(l.name)}</p><p class="cl-meta">${meta}</p>${control}</div>
  <div class="cl-right"><span class="cl-total">${GBP(l.total)}</span><button type="button" class="linkish" ${rm}>Remove</button></div></div>`;
}

$('[data-cart-lines]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const c = getCart();
  if (b.dataset.a) c.arrosticini = Math.max(arrosticiniMinimum(shop, pc?.zone), c.arrosticini + Number(b.dataset.a) * a.step);
  if (b.dataset.w) { c.wines[b.dataset.w] = Math.max(0, (c.wines[b.dataset.w] || 0) + Number(b.dataset.d)); if (!c.wines[b.dataset.w]) delete c.wines[b.dataset.w]; }
  if (b.hasAttribute('data-rm-a')) c.arrosticini = 0;
  if (b.dataset.rmW) delete c.wines[b.dataset.rmW];
  if (b.dataset.rmV) c.vouchers.splice(Number(b.dataset.rmV), 1);
  setCart(c); render();
});

async function checkPostcode() {
  const v = form.postcode.value.trim();
  if (!v) return null;
  pcOut.className = 'pc-result'; pcOut.textContent = 'Checking postcode…';
  const r = await lookupPostcode(v).catch(() => ({ ok: false, error: 'The postcode check is unavailable right now.' }));
  if (!r.ok) { pc = null; pcOut.className = 'pc-result err'; pcOut.textContent = r.error; form.postcode.setAttribute('aria-invalid', 'true'); render(); return null; }
  pc = { postcode: r.postcode, zone: r.zone, district: r.district }; setPostcode(pc);
  form.postcode.value = r.postcode; form.postcode.setAttribute('aria-invalid', 'false');
  pcOut.className = 'pc-result ok';
  pcOut.textContent = `${r.postcode}: ${r.zone === 'london' ? 'London delivery' : 'delivery outside London'}${r.district ? ' (' + r.district + ')' : ''}.`;
  render(); return pc;
}
form.postcode.addEventListener('change', checkPostcode);
if (pc) checkPostcode();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ev = evaluateCart(getCart(), shop, pc?.zone || null);
  if (ev.needsDelivery && !(await checkPostcode())) { form.postcode.focus(); return; }
  const req = $$('[required]', form).filter((el) => !el.closest('[hidden]'));
  const bad = req.filter((el) => !el.value.trim() || !el.checkValidity());
  req.forEach((el) => el.setAttribute('aria-invalid', bad.includes(el)));
  if (bad.length) { errBox.innerHTML = '<p>Please fill in the highlighted fields.</p>'; bad[0].focus(); return; }
  const btn = $('[data-pay]'); btn.disabled = true; btn.textContent = 'Opening secure payment…'; errBox.textContent = '';
  const f = Object.fromEntries(new FormData(form));
  try {
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cart: getCart(), customer: f, note: f.note }) });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.url) { location.href = data.url; return; }
    errBox.innerHTML = `<p>${esc(data?.error || 'Online payment is not switched on yet. Your basket is saved: please call us on 020 3685 4559 to order.')}</p>`;
  } catch {
    errBox.innerHTML = '<p>We could not reach the payment page. Check your connection and try again.</p>';
  }
  btn.disabled = false; btn.textContent = 'Pay securely';
});

render();
