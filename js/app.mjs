import { getCart, countItems } from './cart.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lockScroll = (on) => { document.body.style.overflow = on ? 'hidden' : ''; document.dispatchEvent(new CustomEvent('scroll-lock', { detail: on })); };

// Fixed side navigation: on small screens it becomes a top bar with a sliding menu.
const nav = $('[data-nav]');
const burger = $('[data-burger]'), sideNav = $('#side-nav');
const setMenu = (open) => {
  burger.setAttribute('aria-expanded', open); sideNav.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open); lockScroll(open);
};
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
const setScrolled = () => document.documentElement.classList.toggle('scrolled', scrollY > 40);
setScrolled(); addEventListener('scroll', setScrolled, { passive: true });

// Opening animation: mark it done once it has played (or was skipped).
if (document.documentElement.classList.contains('intro-run')) setTimeout(() => document.documentElement.classList.add('intro-done'), 2600);

// Background videos play only while on screen (saves data and battery).
const vio = new IntersectionObserver((es) => es.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
}), { threshold: 0.15 });
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $$('video[data-autoplay], .fhero-video').forEach((v) => vio.observe(v));
else $$('.fhero-video').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });

// Basket count in the header.
const paintCount = () => {
  const n = countItems(getCart());
  $$('[data-cart-count]').forEach((el) => { el.textContent = n || ''; });
  $$('[data-cart-link]').forEach((el) => el.setAttribute('aria-label', `Basket, ${n} item${n === 1 ? '' : 's'}`));
};
paintCount(); document.addEventListener('cart:change', paintCount); addEventListener('storage', paintCount);

// Reveal on scroll.
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.reveal, .ridge').forEach((el) => io.observe(el));

// Open now (London time), from the hours in the page.
const openEl = $('[data-open-now]');
if (openEl) {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/London' }));
  const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
  const [o, c] = d >= 1 && d <= 4 ? [17, 22] : d === 0 ? [11, 21] : [11, 23];
  const open = h >= o && h < c;
  openEl.textContent = open ? `Open now · until ${c}:00` : h < o ? `Closed · opens today at ${o}:00` : 'Closed now · see you tomorrow';
  if (!open) openEl.previousElementSibling?.classList.add('closed');
}

// Food page: a link to menu.html#private-events (etc.) opens that heading.
const openFromHash = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; };
openFromHash(); addEventListener('hashchange', openFromHash);

// Menu tabs.
const tabs = $$('[role="tab"]');
const pick = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
    const n = tabs[(i + k + tabs.length) % tabs.length]; pick(n); n.focus();
  });
});

// Gallery: arrows and lightbox.
const gal = $('[data-gallery]');
if (gal) {
  const by = (dir) => gal.scrollBy({ left: dir * gal.clientWidth * 0.7, behavior: 'smooth' });
  $('[data-g-prev]').onclick = () => by(-1); $('[data-g-next]').onclick = () => by(1);
}
if ($('#gallery-data')) {
  const photos = JSON.parse($('#gallery-data').textContent);
  const lb = $('[data-lightbox]'), img = $('[data-lb-img]'), cap = $('[data-lb-cap]');
  let idx = 0, opener = null;
  const show = (i) => { idx = (i + photos.length) % photos.length; img.src = photos[idx].image; img.alt = photos[idx].alt; cap.textContent = photos[idx].alt; };
  const close = () => { lb.hidden = true; lockScroll(false); opener?.focus(); };
  $$('[data-lb-open]').forEach((b) => b.addEventListener('click', () => { opener = b; show(+b.dataset.lbOpen); lb.hidden = false; lockScroll(true); $('[data-lb-close]').focus(); }));
  $('[data-lb-close]').onclick = close; $('[data-lb-prev]').onclick = () => show(idx - 1); $('[data-lb-next]').onclick = () => show(idx + 1);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'Tab') {
      const f = $$('button', lb), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

// Video: the file loads only when the visitor presses play.
$$('[data-video]').forEach((f) => {
  const v = $('video', f);
  $('[data-video-play]', f).addEventListener('click', () => { f.classList.add('playing'); v.controls = true; v.play(); });
});

// Netlify Forms (events and contact). Shows an honest message if sending fails.
$$('[data-form]').forEach((form) => form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('[data-form-status]', form);
  const req = $$('[required]', form);
  const bad = req.filter((el) => !el.value.trim() || !el.checkValidity());
  req.forEach((el) => el.setAttribute('aria-invalid', bad.includes(el)));
  if (bad.length) { status.className = 'form-status err'; status.textContent = 'Please fill in the highlighted fields.'; bad[0].focus(); return; }
  const btn = $('button[type="submit"]', form); btn.disabled = true; status.className = 'form-status'; status.textContent = 'Sending…';
  try {
    const res = await fetch('/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() });
    if (!res.ok) throw new Error(String(res.status));
    form.reset(); status.className = 'form-status ok'; status.textContent = 'Thank you, your message has reached us. We will reply soon.';
  } catch {
    status.className = 'form-status err'; status.textContent = 'Sorry, the message could not be sent from this page yet. Please call or email us instead.';
  } finally { btn.disabled = false; }
}));
$$('[data-enquire]').forEach((a) => a.addEventListener('click', () => { const s = $('[data-event-select]'); if (s) s.value = a.dataset.enquire; }));

// Page-specific code.
import('./motion.mjs');
if ($('[data-shop]')) import('./shop.mjs');
if ($('[data-cart-page]')) import('./cart-page.mjs');
if ($('[data-voucher-form]')) import('./vouchers.mjs');
if ($('[data-staff-form]')) import('./staff.mjs');
if ($('[data-order-complete]')) import('./order-complete.mjs');

// Events: "Stay in the Loop" sends the sign-up as an email to the restaurant (no newsletter service yet).
const nl = $('[data-newsletter]');
if (nl) nl.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = nl.email.value.trim();
  if (!email || !nl.email.checkValidity()) { nl.email.focus(); return; }
  location.href = `${nl.dataset.mailto}&body=${encodeURIComponent(`Please add me to the Maiella Worth newsletter: ${email}`)}`;
});
