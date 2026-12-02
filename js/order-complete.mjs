import { clearCart } from './cart.mjs';

// Stripe sends the customer here after checkout. The order is fulfilled by the webhook,
// not by this page, so we only clear the basket and never claim more than we know.
const id = new URLSearchParams(location.search).get('session_id');
if (id && id.startsWith('cs_')) clearCart();
else {
  document.querySelector('[data-done-title]').textContent = 'No order to show.';
  document.querySelector('[data-done-text]').textContent = 'This page appears after a payment. If you have just paid and see this, check your email or call us.';
}
