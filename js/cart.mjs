// Basket kept in the visitor's browser. Prices and rules are always re-checked on the server.
const KEY = 'maiella-cart-v1', PC = 'maiella-postcode-v1';
const blank = () => ({ arrosticini: 0, wines: {}, vouchers: [] });
const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export function getCart() {
  const c = safe(() => JSON.parse(localStorage.getItem(KEY)), null);
  return c && typeof c === 'object' ? { ...blank(), ...c } : blank();
}
export function setCart(c) {
  safe(() => localStorage.setItem(KEY, JSON.stringify(c)));
  document.dispatchEvent(new CustomEvent('cart:change', { detail: c }));
}
export const clearCart = () => setCart(blank());
export function countItems(c) {
  const bottles = Object.values(c.wines).reduce((s, n) => s + (Number(n) || 0), 0);
  return (c.arrosticini ? 1 : 0) + (bottles ? 1 : 0) + c.vouchers.length;
}
export const getPostcode = () => safe(() => JSON.parse(localStorage.getItem(PC)), null);
export const setPostcode = (p) => safe(() => localStorage.setItem(PC, JSON.stringify(p)));
