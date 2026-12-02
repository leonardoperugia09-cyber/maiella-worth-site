import { getCart, setCart } from './cart.mjs';

const $ = (s, r = document) => r.querySelector(s);
const form = $('[data-voucher-form]'), status = $('[data-voucher-status]');
const paint = () => {
  $('[data-v-preview-value]').textContent = '£' + form.value.value;
  $('[data-v-preview-for]').textContent = form.recipient.value.trim() ? 'For ' + form.recipient.value.trim() : '';
};
form.addEventListener('input', paint);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const c = getCart();
  c.vouchers.push({ value: Number(form.value.value), recipient: form.recipient.value.trim(), message: form.message.value.trim() });
  setCart(c);
  status.className = 'form-status ok';
  status.innerHTML = `£${form.value.value} voucher added. <a href="cart.html">Go to your basket</a> to pay.`;
  form.recipient.value = ''; form.message.value = ''; paint();
});
paint();
