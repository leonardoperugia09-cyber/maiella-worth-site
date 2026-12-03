// Motion layer: smooth scroll, scroll-driven chapters, pinned gallery, marquee,
// dish photos that follow the cursor, magnetic buttons. Nothing here is needed
// to use the site; with reduced motion it switches itself off.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

if (root.classList.contains('intro-run')) setTimeout(() => root.classList.add('intro-done'), 2500);

// Image wipes as pictures enter the screen.
const wipeIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); wipeIO.unobserve(e.target); }
}), { rootMargin: '0px 0px -10% 0px' });
$$('.sp-a,.sp-b,.menu-photo,.visit-img,.ev-img img,.feature-img img,.form-img,.tall-fig img,.trio img').forEach((el) => wipeIO.observe(el));

if (!reduce) start();

async function start() {
  // Weighted smooth scroll on desktop.
  let lenis = null;
  if (fine) {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.mjs');
      const Lenis = mod.default || mod.Lenis;
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    } catch { lenis = null; }
  }
  const navH = () => (innerWidth >= 1024 ? 8 : ($('[data-nav]')?.offsetHeight || 64));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]:not(.skip)');
    if (!a || !lenis) return;
    const id = a.getAttribute('href');
    const t = id.length > 1 && document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t, { offset: -(navH() + 16), duration: 1.4 });
    history.pushState(null, '', id);
  });
  document.addEventListener('scroll-lock', (e) => { if (lenis) e.detail ? lenis.stop() : lenis.start(); });

  // Scroll-driven chapters: --p goes from 0 to 1 while the section is pinned.
  const scrubs = $$('[data-scrub]');
  const km = $('[data-km]');
  const KM = 1475;

  // Pinned horizontal gallery on large screens.
  const hs = $('[data-hscroll]');
  const track = hs && $('.gallery', hs);
  let hsDist = 0;
  const HS_RATE = 0.55; // page scroll needed per pixel of sideways travel
  function layoutHs() {
    if (!hs) return;
    const on = innerWidth >= 900;
    hs.classList.toggle('hs-on', on);
    if (!on) { hs.style.removeProperty('--hs-h'); hsDist = 0; return; }
    const last = track.lastElementChild;
    const gut = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    hsDist = Math.max(0, last.offsetLeft + last.offsetWidth + gut - innerWidth);
    hs.style.setProperty('--hs-h', Math.round(innerHeight + hsDist * HS_RATE) + 'px');
  }
  if (hs) {
    $$('img', track).forEach((img) => { img.loading = 'eager'; if (!img.complete) img.addEventListener('load', layoutHs, { once: true }); });
    addEventListener('resize', layoutHs);
    layoutHs();
  }

  // Marquee speed follows scroll speed and direction.
  const tracks = $$('[data-marquee] .mq-track').map((el) => ({ el, x: 0 }));
  let lastY = scrollY, vel = 0, dir = 1;

  // Dish photo that follows the cursor over the menu.
  let peek = null, px = 0, py = 0, tx = 0, ty = 0;
  if (fine && $('[data-peek]')) {
    peek = document.createElement('div');
    peek.className = 'dish-peek';
    peek.setAttribute('aria-hidden', 'true');
    peek.innerHTML = '<img alt="">';
    document.body.append(peek);
    const img = peek.firstElementChild;
    // Sit to the left of the pointer: the prices are on the right of each line.
    addEventListener('pointermove', (e) => { tx = Math.max(12, e.clientX - peek.offsetWidth - 36); ty = clamp(e.clientY - 140, 12, innerHeight - peek.offsetHeight - 12); }, { passive: true });
    $$('[data-peek]').forEach((li) => {
      const pre = new Image(); pre.src = li.dataset.peek;
      li.addEventListener('pointerenter', () => { img.src = li.dataset.peek; peek.classList.add('on'); });
      li.addEventListener('pointerleave', () => peek.classList.remove('on'));
    });
  }

  // Magnetic buttons.
  if (fine) {
    $$('.btn:not(.wide)').filter((b) => !b.closest('.tri-copy')).forEach((b) => {
      b.classList.add('mag');
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  function frame(t) {
    lenis?.raf(t);
    const y = scrollY, vh = innerHeight;
    vel = vel * 0.88 + (y - lastY) * 0.12; lastY = y;
    if (Math.abs(vel) > 0.4) dir = vel > 0 ? 1 : -1;

    for (const s of scrubs) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      s.style.setProperty('--p', p.toFixed(4));
      if (km && s.contains(km)) km.textContent = Math.round(KM * clamp((p - 0.18) / 0.5)).toLocaleString('en-GB');
    }

    if (hs && hsDist) {
      const r = hs.getBoundingClientRect();
      const p = clamp(-r.top / (hsDist * HS_RATE));
      hs.style.setProperty('--hs-x', (-p * hsDist).toFixed(1) + 'px');
      hs.style.setProperty('--hs-p', p.toFixed(4));
    }

    for (const m of tracks) {
      const w = m.el.firstElementChild.offsetWidth;
      if (!w) continue;
      const r = m.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      m.x -= (0.55 + Math.min(Math.abs(vel), 60) * 0.18) * dir;
      if (m.x <= -w) m.x += w;
      if (m.x > 0) m.x -= w;
      m.el.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`;
    }

    if (peek) {
      px += (tx - px) * 0.16; py += (ty - py) * 0.16;
      peek.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${clamp((tx - px) * 0.04, -8, 8).toFixed(2)}deg)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
