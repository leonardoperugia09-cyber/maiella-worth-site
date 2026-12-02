// Builds every page of the site from the files in content/.
// The owner edits content through /admin (Decap CMS); each save runs this script on Netlify.
import fs from 'node:fs';

const read = (f) => JSON.parse(fs.readFileSync(new URL('./content/' + f, import.meta.url), 'utf8'));
const site = read('site.json'), shop = read('shop.json'), events = read('events.json');
const allergens = read('allergens.json'), gallery = read('gallery.json'), menu = read('menu.json');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Text in [square brackets] is information the owner still has to give: show it clearly marked.
const ph = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<mark class="ph" title="Placeholder for the owner">$1</mark>');
const gbp = (n) => '£' + Number(n).toFixed(2);
const year = new Date().getFullYear();
const fullAddress = `${site.address} ${site.postcode}`;
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Maiella Worth ' + fullAddress);

const ridge = (cls = '') => `<svg class="ridge ${cls}" viewBox="0 0 1200 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0 56 L90 48 L160 52 L250 30 L310 38 L400 16 L455 26 L520 6 L585 20 L640 14 L720 32 L790 24 L860 40 L950 30 L1040 46 L1120 40 L1200 50"/></svg>`;
const arrow = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const icon = {
  chevron: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  bag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  ig: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A16 16 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>',
  mail: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>',
  pin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  pdf: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6v18h12V7l-4-4zM14 3v4h4M9 13h6M9 17h6"/></svg>',
  play: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  close: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

const NAV = [
  ['index.html', 'Home'], ['story.html', 'Our story'], ['menu', 'Food menu'], ['shop.html', 'Shop'],
  ['events.html', 'Events'], ['vouchers.html', 'Gift vouchers'], ['contact.html', 'Contact']
];

function header(current) {
  const items = NAV.map(([href, label]) => {
    if (href === 'menu') return `<li class="has-menu"><button type="button" class="nav-link" aria-expanded="false" aria-controls="food-menu" data-dropdown>${label} ${icon.chevron}</button>
      <ul class="dropdown" id="food-menu"><li><a href="${esc(site.menuPdf)}" target="_blank" rel="noopener">À la carte <span class="dd-note">PDF, opens in a new tab</span></a></li></ul></li>`;
    return `<li><a class="nav-link" href="${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a></li>`;
  }).join('');
  return `<a class="skip" href="#main">Skip to content</a>
<header class="nav" data-nav>
  <a class="brand" href="index.html" aria-label="Maiella Worth, home"><span class="brand-mark" aria-hidden="true"></span><span class="brand-name">Maiella Worth</span></a>
  <nav class="nav-main" id="nav-main" aria-label="Main"><ul>${items}</ul></nav>
  <div class="nav-actions">
    <a class="cart-link" href="cart.html" aria-label="Basket, 0 items" data-cart-link>${icon.bag}<span class="cart-count" data-cart-count>0</span></a>
    <a class="btn btn-order" href="shop.html">Order online</a>
    <button type="button" class="burger" aria-expanded="false" aria-controls="nav-main" data-burger><span></span><span></span><span class="sr">Menu</span></button>
  </div>
</header>`;
}

function footer() {
  const hours = site.hours.map((h) => `<li><span>${esc(h.days)}</span><span>${esc(h.time)}</span></li>`).join('');
  return `<footer class="footer">
  ${ridge('ridge-footer')}
  <div class="wrap footer-grid">
    <div class="f-brand">
      <span class="brand-mark big" aria-hidden="true"></span>
      <p class="f-tag">${esc(site.tagline)}</p>
      <a class="btn btn-light" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a table ${arrow}</a>
    </div>
    <div>
      <h2 class="f-h">Find us</h2>
      <p><a href="${mapsUrl}" target="_blank" rel="noopener">${esc(site.address)}<br>${esc(site.postcode)}</a></p>
      <p><a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
      <p class="f-social"><a href="${esc(site.instagram)}" target="_blank" rel="noopener">${icon.ig} Instagram</a></p>
    </div>
    <div>
      <h2 class="f-h">Opening hours</h2>
      <ul class="f-hours">${hours}</ul>
    </div>
    <div>
      <h2 class="f-h">Delivery</h2>
      <p>Arrosticini from ${shop.arrosticini.minimum} pieces in London and ${shop.arrosticini.minimumOutsideLondon} elsewhere in Great Britain, in steps of ${shop.arrosticini.step}. Add a bottle of wine to any arrosticini order, or buy wine on its own from ${shop.wineMinimum} bottles.</p>
      <p class="f-small">${ph(shop.delivery.note)}</p>
    </div>
  </div>
  <div class="wrap footer-base">
    <p>© ${year} Maiella Worth</p>
    <ul>
      <li><a href="allergens.html">Allergens</a></li>
      <li><a href="privacy.html">Privacy</a></li>
      <li><a href="terms.html">Terms</a></li>
      <li><a href="vouchers.html">Gift vouchers</a></li>
    </ul>
  </div>
</footer>
<div class="lightbox" data-lightbox hidden role="dialog" aria-modal="true" aria-label="Photo viewer">
  <button type="button" class="lb-close" data-lb-close aria-label="Close">${icon.close}</button>
  <button type="button" class="lb-prev" data-lb-prev aria-label="Previous photo">${arrow}</button>
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button type="button" class="lb-next" data-lb-next aria-label="Next photo">${arrow}</button>
</div>`;
}

// Opening sequence on the home page: once per visit, never with reduced motion.
// The overlay leaves by CSS animation alone, so it can never trap the page.
const introHead = `<script>try{if(!sessionStorage.getItem("mw-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("intro-run");sessionStorage.setItem("mw-intro","1")}}catch(e){}</script>`;
const introBody = `<div class="intro" aria-hidden="true"><div class="intro-inner"><span class="brand-mark intro-mark"></span><svg class="intro-ridge" viewBox="0 0 1200 64" preserveAspectRatio="none"><path d="M0 56 L90 48 L160 52 L250 30 L310 38 L400 16 L455 26 L520 6 L585 20 L640 14 L720 32 L790 24 L860 40 L950 30 L1040 46 L1120 40 L1200 50"/></svg><p class="intro-word">Maiella Worth</p></div></div>`;

function page({ file, title, description, body, current, image = 'images/shopfront-night.webp', noindex = false, data = '', intro = false }) {
  const t = title ? `${title} · Maiella Worth` : `Maiella Worth · Abruzzese restaurant on Wandsworth Road, London`;
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add("js")</script>
${intro ? introHead : ''}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="theme-color" content="#2a1b12">
<link rel="icon" href="images/logo-mask.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/motion.css">
${data}
<script type="module" src="js/app.mjs"></script>
</head>
<body>
${intro ? introBody : ''}
${header(current)}
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`;
  fs.writeFileSync(new URL('./' + file, import.meta.url), html);
}

const restaurantLd = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Restaurant', name: site.name, servesCuisine: 'Italian, Abruzzese',
  telephone: site.phoneIntl, email: site.email, image: 'images/shopfront-night.webp',
  address: { '@type': 'PostalAddress', streetAddress: site.address.replace(/, London$/, ''), addressLocality: 'London', postalCode: site.postcode, addressCountry: 'GB' },
  sameAs: [site.instagram]
})}</script>`;
const shopData = `<script type="application/json" id="shop-data">${JSON.stringify(shop).replace(/</g, '\\u003c')}</script>`;

const hoursList = site.hours.map((h) => `<li><span>${esc(h.days)}</span><span>${esc(h.time)}</span></li>`).join('');
const pageHead = (eyebrow, title, lead, img) => `
<section class="page-head${img ? ' has-img' : ''}">
  ${img ? `<img class="page-head-img" src="${img}" alt="" fetchpriority="high">` : ''}
  <div class="wrap page-head-inner">
    <p class="eyebrow">${eyebrow}</p>
    <h1 class="display">${title}</h1>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
  </div>
</section>`;

const videoBlock = (cta = true) => `
<section class="video-sec band-dark">
  <div class="wrap video-grid">
    <div class="video-frame" data-video>
      <video src="video/business-lunch.mp4" poster="video/business-lunch-poster.jpg" preload="none" playsinline aria-label="Business lunch at Maiella Worth: kitchen, arrosticini, pasta and wine"></video>
      <button type="button" class="video-play" data-video-play aria-label="Play the business lunch film">${icon.play}<span>Play the film</span></button>
    </div>
    <div class="video-copy reveal">
      <p class="eyebrow">Business lunch</p>
      <h2 class="h2">Lunch for the office.</h2>
      <p>Carpaccio and fresh pasta, arrosticini off the grill, lamb shank, fish of the day and Abruzzese wine poured at the table. Quick when you need to get back, slow when the meeting can wait.</p>
      <p class="muted">${ph('[TO CONFIRM BY OWNER: business lunch days, times and price.]')}</p>
      ${cta ? `<a class="btn btn-light" href="events.html#corporate">Plan a business lunch ${arrow}</a>` : ''}
    </div>
  </div>
</section>`;

// ---------- HOME ----------
const menuTabs = menu.sections.map((s, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(s.name)}</button>`).join('');
const menuPanels = menu.sections.map((s, i) => `<div class="menu-panel" role="tabpanel" id="panel-${i}" aria-labelledby="tab-${i}"${i ? ' hidden' : ''}>
  <ul class="menu-list">${s.items.map((it) => `<li${it.image ? ` data-peek="${esc(it.image)}"` : ''}><div class="mi-top"><span class="mi-name">${esc(it.name)}</span><span class="mi-dots" aria-hidden="true"></span><span class="mi-price">${it.price ? '£' + esc(it.price) : 'Ask us'}</span></div>${it.description ? `<p class="mi-desc">${esc(it.description)}</p>` : ''}</li>`).join('')}</ul>
</div>`).join('');
const galleryItems = gallery.photos.map((p, i) => `<li><button type="button" class="g-item" data-lb-open="${i}"><img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy"></button></li>`).join('');
const eventCards = events.types.map((t, i) => `<li class="reveal"><a class="ev-card" href="events.html#${esc(t.id)}"><img src="${esc(t.image)}" alt="" loading="lazy"><span class="ev-name">${esc(t.name)}</span>${arrow}</a></li>`).join('');
const allergenChips = allergens.allergens.map((a) => `<li>${esc(a)}</li>`).join('');
const marqueeWords = ['Arrosticini', 'Chitarra', 'Pallotte cace e ove', 'Montepulciano', 'Pecorino', 'Cerasuolo', 'Genziana', 'Pescara'];
const marquee = (cls = '') => `<div class="marquee ${cls}" aria-hidden="true" data-marquee><div class="mq-track">${[0, 1].map(() => `<div class="mq-set">${marqueeWords.map((w, i) => `<span class="${i % 2 ? 'mq-it' : ''}">${w}</span><i class="mq-sep"></i>`).join('')}</div>`).join('')}</div></div>`;

page({
  file: 'index.html', current: 'index.html', intro: true,
  description: `${site.intro} ${fullAddress}.`,
  data: restaurantLd + `<script type="application/json" id="gallery-data">${JSON.stringify(gallery.photos)}</script>`,
  body: `
<section class="hero">
  <div class="tri-head">
    <h1 class="tri-title">${esc(site.tagline)}</h1>
    <p>Cucina abruzzese between Clapham and Battersea</p>
  </div>
  <div class="tri">
    <a class="tri-panel" href="story.html">
      <img src="images/pasta-machine.webp" alt="" fetchpriority="high">
      <span class="tri-copy"><span class="tri-h">Our story</span><span class="tri-p">A family kitchen from Abruzzo, with pasta made by hand every morning.</span><span class="btn btn-light">Discover our story ${arrow}</span></span>
    </a>
    <a class="tri-panel" href="#menu">
      <img src="images/pappardelle-ragu.webp" alt="" fetchpriority="high">
      <span class="tri-copy"><span class="tri-h">Menu</span><span class="tri-p">Antipasti, fresh pasta, pinsa and arrosticini from the grill.</span><span class="btn btn-light">Explore our menu ${arrow}</span></span>
    </a>
    <a class="tri-panel" href="shop.html">
      <img src="images/arrosticini-hand.webp" alt="" fetchpriority="high">
      <span class="tri-copy"><span class="tri-h">Online shop</span><span class="tri-p">Arrosticini delivered from ${shop.arrosticini.minimum} skewers, with a bottle of Abruzzese wine.</span><span class="btn btn-light">Order online ${arrow}</span></span>
    </a>
  </div>
  <div class="hero-strip wrap">
    <p><span class="dot" aria-hidden="true"></span><span data-open-now>Open today</span></p>
    <p>${esc(fullAddress)}</p>
    <p><a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a></p>
  </div>
</section>

<section class="story-sec" id="story">
  ${ridge('ridge-top')}
  <div class="wrap story-grid">
    <div class="story-photos reveal">
      <img class="sp-a" src="images/pasta-machine.webp" alt="Spaghetti alla chitarra coming through the pasta machine" loading="lazy">
      <img class="sp-b" src="images/logo-wall.webp" alt="The Maiella Worth logo on the restaurant wall" loading="lazy">
    </div>
    <div class="story-copy reveal">
      <p class="eyebrow">Our story</p>
      <h2 class="h2">A family kitchen from Abruzzo.</h2>
      <p class="lead-sm">${esc(site.story.lead)}</p>
      ${site.story.body.map((p) => `<p>${ph(p)}</p>`).join('')}
      <p class="muted">${ph(site.story.family)}</p>
      <a class="link-arrow" href="story.html">Read our story ${arrow}</a>
    </div>
  </div>
</section>

<section class="journey" data-scrub aria-labelledby="journey-h">
  <div class="journey-pin">
    <div class="journey-photos" aria-hidden="true">
      <img class="jp jp-1" src="images/pappardelle-dough.webp" alt="" loading="lazy">
      <img class="jp jp-2" src="images/arrosticini-hand.webp" alt="" loading="lazy">
      <img class="jp jp-3" src="images/shopfront-night.webp" alt="" loading="lazy">
    </div>
    <h2 class="sr" id="journey-h">From Pescara to Wandsworth Road</h2>
    <div class="journey-type" aria-hidden="true">
      <p class="jt jt-from"><em>da</em> Pescara</p>
      <svg class="journey-ridge" viewBox="0 0 1200 64" preserveAspectRatio="none"><path pathLength="1" d="M0 56 L90 48 L160 52 L250 30 L310 38 L400 16 L455 26 L520 6 L585 20 L640 14 L720 32 L790 24 L860 40 L950 30 L1040 46 L1120 40 L1200 50"/></svg>
      <p class="jt jt-to"><em>a</em> Wandsworth Road</p>
    </div>
    <div class="journey-meta">
      <p><strong>Pescara</strong><span>42.46° N · 14.22° E</span></p>
      <p class="journey-km"><strong data-km>1,475</strong><span>km, Adriatic to South London</span></p>
      <p><strong>London SW8</strong><span>51.47° N · 0.15° W</span></p>
    </div>
    <p class="journey-cap">${ph(site.story.family.replace(/\s*\[[^\]]*\]/g, ''))} The recipes travelled with them.</p>
  </div>
</section>

<section class="menu-sec" id="menu">
  <div class="wrap menu-grid">
    <div class="menu-intro reveal">
      <p class="eyebrow">Food menu</p>
      <h2 class="h2">Pasta made every morning.</h2>
      <p>${esc(menu.note)}</p>
      <a class="btn btn-dark" href="${esc(site.menuPdf)}" target="_blank" rel="noopener">${icon.pdf} À la carte menu (PDF)</a>
      <img class="menu-photo" src="images/pappardelle-ragu.webp" alt="Pappardelle with twelve-hour lamb ragù" loading="lazy">
    </div>
    <div class="menu-card reveal">
      <div class="tabs" role="tablist" aria-label="Menu sections">${menuTabs}</div>
      ${menuPanels}
    </div>
  </div>
</section>

<section class="feature band-terracotta">
  <div class="feature-img"><img src="images/arrosticini-hand.webp" alt="A bunch of arrosticini fresh off the grill" loading="lazy"></div>
  <div class="feature-copy reveal">
    <p class="eyebrow light">The shop</p>
    <h2 class="h2">Arrosticini, delivered.</h2>
    <p>${esc(shop.arrosticini.description)} Order from ${shop.arrosticini.minimum} skewers in London or ${shop.arrosticini.minimumOutsideLondon} across Great Britain, and add a bottle of Abruzzese wine to the same box.</p>
    <ul class="feature-facts">
      <li><strong>${shop.arrosticini.minimum}</strong><span>minimum in London</span></li>
      <li><strong>${shop.arrosticini.step}</strong><span>then in steps of</span></li>
      <li><strong>${shop.arrosticini.minimumOutsideLondon}</strong><span>minimum outside London</span></li>
    </ul>
    <a class="btn btn-light" href="shop.html">Order online ${arrow}</a>
  </div>
</section>

${marquee()}

${videoBlock()}

<section class="gallery-sec" aria-labelledby="gallery-h" data-hscroll>
  <div class="hs-pin">
    <div class="wrap gallery-head">
      <div><p class="eyebrow">Gallery</p><h2 class="h2" id="gallery-h">At the table</h2></div>
      <div class="g-ctrls"><button type="button" class="round" data-g-prev aria-label="Scroll photos left">${arrow}</button><button type="button" class="round" data-g-next aria-label="Scroll photos right">${arrow}</button></div>
    </div>
    <ul class="gallery" data-gallery tabindex="0" aria-label="Photos, scroll sideways">${galleryItems}</ul>
    <div class="wrap hs-foot" aria-hidden="true"><span class="hs-bar"><span data-hs-bar></span></span><span class="hs-hint">Keep scrolling</span></div>
  </div>
</section>

<section class="events-sec">
  <div class="wrap">
    <div class="sec-head reveal">
      <div><p class="eyebrow">Events</p><h2 class="h2">Celebrate at Maiella.</h2></div>
      <p>${esc(events.intro)}</p>
    </div>
    <ul class="ev-grid">${eventCards}</ul>
    <div class="center"><a class="btn btn-dark" href="events.html">Plan your event ${arrow}</a></div>
  </div>
</section>

<section class="voucher-sec band-olive">
  <div class="wrap voucher-grid">
    <div class="reveal">
      <p class="eyebrow light">Gift vouchers</p>
      <h2 class="h2">A dinner in Abruzzo, as a present.</h2>
      <p>Choose a value, pay online and the voucher arrives by email with its own code, ready to give.</p>
      <a class="btn btn-light" href="vouchers.html">Buy a gift voucher ${arrow}</a>
    </div>
    <div class="v-card reveal" aria-hidden="true">
      <span class="brand-mark"></span>
      <p class="v-label">Gift voucher</p>
      <p class="v-value">£${shop.vouchers.values[2] ?? shop.vouchers.values[0]}</p>
      <p class="v-code">MW-····-····</p>
    </div>
  </div>
</section>

<section class="allergen-sec" id="allergens">
  <div class="wrap allergen-grid">
    <div class="reveal">
      <p class="eyebrow">Allergens</p>
      <h2 class="h2">Tell us before you order.</h2>
      <p>${ph(allergens.intro)}</p>
      <p class="muted">${ph(allergens.crossContact)}</p>
      <a class="link-arrow" href="allergens.html">Allergen information ${arrow}</a>
    </div>
    <ul class="chips reveal">${allergenChips}</ul>
  </div>
</section>

<section class="visit-sec">
  <div class="wrap visit-grid">
    <img class="visit-img" src="images/sign-night.webp" alt="The Maiella Worth sign lit at night" loading="lazy">
    <div class="visit-copy reveal">
      <p class="eyebrow">Visit</p>
      <h2 class="h2">Between Clapham and Battersea.</h2>
      <p><a href="${mapsUrl}" target="_blank" rel="noopener">${icon.pin} ${esc(fullAddress)}</a></p>
      <ul class="hours">${hoursList}</ul>
      <div class="btn-row"><a class="btn btn-dark" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a table</a><a class="btn btn-outline" href="tel:${esc(site.phoneIntl)}">${icon.phone} ${esc(site.phone)}</a></div>
    </div>
  </div>
</section>`
});

// ---------- STORY ----------
page({
  file: 'story.html', current: 'story.html', title: 'Our story', image: 'images/pasta-fresh.webp',
  description: site.story.lead,
  body: `${pageHead('Our story', 'A family kitchen from Abruzzo.', esc(site.story.lead), 'images/pasta-fresh.webp')}
<section class="prose-sec">
  <div class="wrap prose-grid">
    <div class="prose reveal">
      ${site.story.body.map((p) => `<p>${ph(p)}</p>`).join('')}
      <h2 class="h3">The family</h2>
      <p>${ph(site.story.family)}</p>
    </div>
    <figure class="tall-fig reveal"><img src="images/pappardelle-dough.webp" alt="Pappardelle dough rolled on the board" loading="lazy"><figcaption>The first sheets of the day.</figcaption></figure>
  </div>
</section>
<section class="trio">
  <figure><img src="images/chitarra-hand.webp" alt="Spaghetti alla chitarra in the hand" loading="lazy"><figcaption>Chitarra, cut on the wire</figcaption></figure>
  <figure><img src="images/arrosticini-hand.webp" alt="Arrosticini off the grill" loading="lazy"><figcaption>Arrosticini, threaded by hand</figcaption></figure>
  <figure><img src="images/pouring-red.webp" alt="Montepulciano poured at the table" loading="lazy"><figcaption>Montepulciano in the glass</figcaption></figure>
</section>
<section class="quote-sec band-dark">
  <div class="wrap">
    ${ridge('ridge-light')}
    <p class="quote">The Maiella is the mountain that watches over Abruzzo. We cook the way its villages do.</p>
    <a class="btn btn-light" href="${esc(site.menuPdf)}" target="_blank" rel="noopener">${icon.pdf} See the à la carte menu</a>
  </div>
</section>`
});

// ---------- SHOP ----------
const a = shop.arrosticini;
const wineCards = shop.wines.map((w) => `<li class="wine reveal" data-wine="${esc(w.sku)}">
  <div class="wine-img"><img src="${esc(w.image)}" alt="Bottle of ${esc(w.name)}" loading="lazy"></div>
  <div class="wine-body">
    <p class="wine-style">${esc(w.style)} · ${esc(w.producer)}</p>
    <h3 class="h4">${esc(w.name)}</h3>
    <p>${esc(w.description)}</p>
    <div class="wine-buy">
      <span class="price">${gbp(w.price)}</span>
      <div class="stepper" data-stepper>
        <button type="button" data-dec aria-label="One bottle less of ${esc(w.name)}">−</button>
        <output aria-live="polite" data-qty>0</output>
        <button type="button" data-inc aria-label="One bottle more of ${esc(w.name)}">+</button>
      </div>
    </div>
  </div>
</li>`).join('');

page({
  file: 'shop.html', current: 'shop.html', title: 'Shop: arrosticini and Abruzzese wine', image: 'images/arrosticini-hand.webp',
  description: `Order arrosticini from ${a.minimum} pieces in London (${a.minimumOutsideLondon} elsewhere in Great Britain) with a bottle of Abruzzese wine, delivered.`,
  data: shopData,
  body: `${pageHead('Shop · Order online', 'Arrosticini and Abruzzese wine, delivered.', 'Enter your postcode first: the minimum order depends on where we deliver.', '')}
<section class="shop-sec" data-shop>
  <div class="wrap">
    <form class="pc-bar" data-postcode-form novalidate>
      <label for="pc">Delivery postcode</label>
      <input id="pc" name="postcode" autocomplete="postal-code" placeholder="e.g. SW8 3JQ" required>
      <button class="btn btn-dark" type="submit">Check delivery</button>
      <p class="pc-result" data-postcode-result role="status" aria-live="polite">London: from ${a.minimum} arrosticini. Rest of England, Scotland and Wales: from ${a.minimumOutsideLondon}.</p>
    </form>

    <article class="product" id="arrosticini">
      <div class="product-img"><img src="${esc(a.image)}" alt="Arrosticini skewers" loading="lazy"></div>
      <div class="product-body">
        <p class="eyebrow">The house speciality</p>
        <h2 class="h2">${esc(a.name)}</h2>
        <p>${esc(a.description)}</p>
        <p class="muted">${ph(a.detail)}</p>
        <p class="price-line"><span class="price">${gbp(a.pricePerPiece)}</span> per skewer <span class="muted">${ph(a.priceNote)}</span></p>
        <div class="skewer-builder" data-arrosticini>
          <div class="sb-top">
            <div class="stepper big" data-stepper>
              <button type="button" data-dec aria-label="${a.step} fewer arrosticini">−${a.step}</button>
              <output aria-live="polite" data-qty>${a.minimum}</output>
              <button type="button" data-inc aria-label="${a.step} more arrosticini">+${a.step}</button>
            </div>
            <p class="sb-total"><span data-a-total>${gbp(a.minimum * a.pricePerPiece)}</span></p>
          </div>
          <div class="skewers" data-skewers aria-hidden="true"></div>
          <p class="sb-legend">Each line is ${a.step} skewers. <span data-a-rule></span></p>
          <p class="field-error" data-a-error role="alert"></p>
          <button type="button" class="btn btn-dark wide" data-a-add>Add arrosticini to basket</button>
        </div>
      </div>
    </article>

    <section class="wines-sec" id="wine" aria-labelledby="wine-h">
      <div class="sec-head">
        <div><p class="eyebrow">Abruzzese wine</p><h2 class="h2" id="wine-h">Add a bottle of Abruzzese wine to your order</h2></div>
        <p>With arrosticini in your order, add as many bottles as you like, even just one. Wine on its own is sold from ${shop.wineMinimum} bottles, mixed as you like. It all travels in the same delivery. <span class="muted">${ph(shop.winePriceNote)}</span></p>
      </div>
      <p class="addon-note" data-addon-note hidden>Your arrosticini are in the basket. Add a bottle to go with them: no minimum.</p>
      <div class="bottle-meter" data-bottle-meter><div class="bm-cells">${Array.from({ length: shop.wineMinimum }, () => '<span></span>').join('')}</div><p data-bottle-text>Choose ${shop.wineMinimum} bottles or more.</p></div>
      <ul class="wines">${wineCards}</ul>
      <p class="field-error" data-w-error role="alert"></p>
      <div class="center"><button type="button" class="btn btn-dark" data-w-add>Add wine to basket</button></div>
    </section>

    <aside class="also">
      <a href="vouchers.html"><span class="eyebrow">Gift vouchers</span><span class="h4">Give a dinner at Maiella ${arrow}</span></a>
      <a href="terms.html#delivery"><span class="eyebrow">Delivery</span><span class="h4">${gbp(shop.delivery.london.fee)} in London, ${gbp(shop.delivery.uk.fee)} elsewhere ${arrow}</span></a>
    </aside>
  </div>
  <div class="basket-bar" data-basket-bar hidden>
    <p><span data-bar-count></span> · <strong data-bar-total></strong></p>
    <a class="btn btn-light" href="cart.html">View basket ${arrow}</a>
  </div>
</section>`
});

// ---------- CART ----------
page({
  file: 'cart.html', title: 'Your basket', current: 'cart.html',
  description: 'Your Maiella Worth basket and secure checkout.',
  data: shopData, noindex: true,
  body: `${pageHead('Basket', 'Your order.', '', '')}
<section class="cart-sec" data-cart-page>
  <div class="wrap cart-grid">
    <div>
      <div class="cart-lines" data-cart-lines><p class="empty">Loading your basket…</p></div>
      <div class="rules">
        <h2 class="h4">How delivery works</h2>
        <ul>
          <li>Arrosticini: from ${a.minimum} in London, from ${a.minimumOutsideLondon} elsewhere in England, Scotland and Wales, in steps of ${a.step}.</li>
          <li>Wine: any number of bottles with arrosticini; on its own, at least ${shop.wineMinimum} bottles, any mix.</li>
          <li>Delivery: ${gbp(shop.delivery.london.fee)} in London, ${gbp(shop.delivery.uk.fee)} elsewhere. ${ph(shop.delivery.note)}</li>
          <li>Gift vouchers are sent by email and need no delivery.</li>
        </ul>
      </div>
    </div>
    <form class="checkout" data-checkout novalidate>
      <h2 class="h3">Checkout</h2>
      <fieldset data-delivery-fields>
        <legend>Delivery address</legend>
        <label>Postcode<input name="postcode" autocomplete="postal-code" required></label>
        <p class="pc-result" data-postcode-result role="status" aria-live="polite"></p>
        <label>Address<input name="line1" autocomplete="address-line1" required></label>
        <label>Address line 2 <span class="opt">optional</span><input name="line2" autocomplete="address-line2"></label>
        <label>Town or city<input name="city" autocomplete="address-level2" required></label>
      </fieldset>
      <fieldset>
        <legend>Your details</legend>
        <label>Full name<input name="name" autocomplete="name" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Phone<input name="phone" type="tel" autocomplete="tel"></label>
        <label>Note for the kitchen <span class="opt">optional</span><textarea name="note" rows="2" maxlength="450"></textarea></label>
      </fieldset>
      <dl class="totals" data-totals></dl>
      <div class="field-error" data-checkout-error role="alert"></div>
      <button class="btn btn-dark wide" type="submit" data-pay>Pay securely</button>
      <p class="secure">Payment is taken by Stripe. We never see your card details.</p>
    </form>
  </div>
</section>`
});

// ---------- ORDER COMPLETE ----------
page({
  file: 'order-complete.html', title: 'Thank you', noindex: true,
  description: 'Thank you for your order.',
  body: `<section class="done-sec" data-order-complete>
  <div class="wrap narrow">
    ${ridge()}
    <p class="eyebrow">Grazie</p>
    <h1 class="display" data-done-title>Thank you for your order.</h1>
    <p class="lead" data-done-text>We are confirming your payment with Stripe. You will receive an email as soon as it is confirmed, with your gift voucher codes if you bought any.</p>
    <p>Questions about your order? Call <a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a> or email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>
    <a class="btn btn-dark" href="index.html">Back to the home page</a>
  </div>
</section>`
});

// ---------- EVENTS ----------
const eventBlocks = events.types.map((t, i) => `<article class="ev-block${i % 2 ? ' flip' : ''}" id="${esc(t.id)}">
  <div class="ev-img reveal"><img src="${esc(t.image)}" alt="" loading="lazy"></div>
  <div class="ev-copy reveal">

    <h2 class="h2">${esc(t.name)}</h2>
    <p>${ph(t.text)}</p>
    <p class="ev-offer"><strong>What we offer</strong>${ph(t.offer)}</p>
    <a class="btn btn-dark" href="#enquire" data-enquire="${esc(t.id)}">Enquire about ${esc(t.name.toLowerCase())} ${arrow}</a>
  </div>
</article>`).join('');
const typeOptions = events.types.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');

page({
  file: 'events.html', current: 'events.html', title: 'Events and private dining', image: 'images/cheers.webp',
  description: events.intro,
  body: `${pageHead('Plan your event', 'Long tables and Abruzzese wine.', esc(events.intro), 'images/cheers.webp')}
<section class="ev-index">
  <div class="wrap"><ul class="ev-jump">${events.types.map((t) => `<li><a href="#${esc(t.id)}">${esc(t.name)}</a></li>`).join('')}</ul>
  <p class="muted center">${ph(events.offering)}</p></div>
</section>
<section class="ev-blocks"><div class="wrap">${eventBlocks}</div></section>
${videoBlock(false)}
<section class="enquire-sec" id="enquire">
  <div class="wrap form-grid">
    <div>
      <p class="eyebrow">Enquiry</p>
      <h2 class="h2">Tell us about your event.</h2>
      <p>We reply by email or phone to plan the menu, the wines and the table with you. Prefer to talk? Call <a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a>.</p>
      <img class="form-img" src="images/table-set.webp" alt="A table laid for a private dinner" loading="lazy">
    </div>
    <form class="form" name="event-enquiry" method="POST" data-netlify="true" netlify-honeypot="company" data-form>
      <input type="hidden" name="form-name" value="event-enquiry">
      <p class="hp"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Type of event<select name="event-type" required data-event-select><option value="">Choose…</option>${typeOptions}</select></label>
      <div class="row2">
        <label>Date<input type="date" name="date" required></label>
        <label>Number of guests<input type="number" name="guests" min="2" max="200" inputmode="numeric" required></label>
      </div>
      <label>Full name<input name="name" autocomplete="name" required></label>
      <div class="row2">
        <label>Email<input type="email" name="email" autocomplete="email" required></label>
        <label>Phone<input type="tel" name="phone" autocomplete="tel" required></label>
      </div>
      <label>Anything we should know <span class="opt">optional</span><textarea name="message" rows="4" placeholder="Time, budget per person, dietary requirements, a cake…"></textarea></label>
      <button class="btn btn-dark wide" type="submit">Send enquiry</button>
      <p class="form-status" role="status" aria-live="polite" data-form-status></p>
    </form>
  </div>
</section>`
});

// ---------- VOUCHERS ----------
const vRadios = shop.vouchers.values.map((v, i) => `<label class="v-opt"><input type="radio" name="value" value="${v}"${i === 1 ? ' checked' : ''}><span>£${v}</span></label>`).join('');
page({
  file: 'vouchers.html', current: 'vouchers.html', title: 'Gift vouchers', image: 'images/table-glasses.webp',
  description: 'Buy a Maiella Worth gift voucher online. It arrives by email with a unique code.',
  data: shopData,
  body: `${pageHead('Gift vouchers', 'Give a table in Abruzzo.', 'Choose a value, pay securely online and the voucher arrives by email with its own code. Bring it to the restaurant, we do the rest.', 'images/table-glasses.webp')}
<section class="vouch-sec">
  <div class="wrap vouch-grid">
    <form class="form" data-voucher-form novalidate>
      <fieldset class="v-values"><legend>Value</legend><div class="v-opts">${vRadios}</div></fieldset>
      <label>Who is it for? <span class="opt">optional</span><input name="recipient" maxlength="80" autocomplete="off"></label>
      <label>Your message <span class="opt">optional, printed on the voucher</span><textarea name="message" rows="3" maxlength="300"></textarea></label>
      <button class="btn btn-dark wide" type="submit">Add voucher to basket</button>
      <p class="form-status" role="status" aria-live="polite" data-voucher-status></p>
    </form>
    <div>
      <div class="v-card big" aria-hidden="true">
        <span class="brand-mark"></span>
        <p class="v-label">Gift voucher</p>
        <p class="v-value" data-v-preview-value>£${shop.vouchers.values[1]}</p>
        <p class="v-for" data-v-preview-for></p>
        <p class="v-code">MW-····-····</p>
      </div>
      <ol class="steps">
        <li><strong>Pay online.</strong> Card, Apple Pay or Google Pay through Stripe.</li>
        <li><strong>Receive it by email.</strong> Each voucher has its own code, sent once the payment is confirmed.</li>
        <li><strong>Use it at the restaurant.</strong> Staff check the code at the till. Each code works once.</li>
      </ol>
      <p class="muted small">${ph(shop.vouchers.terms)}</p>
    </div>
  </div>
</section>`
});

// ---------- CONTACT ----------
page({
  file: 'contact.html', current: 'contact.html', title: 'Contact', image: 'images/shopfront-day.webp',
  description: `${fullAddress}. ${site.phone}. Opening hours and contact details.`,
  data: restaurantLd,
  body: `${pageHead('Contact', 'Come and eat.', `${esc(fullAddress)}, between Clapham and Battersea.`, 'images/shopfront-day.webp')}
<section class="contact-sec">
  <div class="wrap contact-grid">
    <div class="contact-cards">
      <div class="c-card"><h2 class="h4">Address</h2><p><a href="${mapsUrl}" target="_blank" rel="noopener">${icon.pin} ${esc(site.address)}, ${esc(site.postcode)}</a></p><p class="muted">Open in Google Maps for directions.</p></div>
      <div class="c-card"><h2 class="h4">Opening hours</h2><ul class="hours">${hoursList}</ul></div>
      <div class="c-card"><h2 class="h4">Talk to us</h2><p><a href="tel:${esc(site.phoneIntl)}">${icon.phone} ${esc(site.phone)}</a></p><p><a href="mailto:${esc(site.email)}">${icon.mail} ${esc(site.email)}</a></p><p><a href="${esc(site.instagram)}" target="_blank" rel="noopener">${icon.ig} Instagram</a></p></div>
      <div class="c-card dark"><h2 class="h4">Book a table</h2><p>Dine in or take away.</p><a class="btn btn-light" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a table ${arrow}</a></div>
    </div>
    <form class="form" name="contact" method="POST" data-netlify="true" netlify-honeypot="company" data-form>
      <h2 class="h3">Send a message</h2>
      <input type="hidden" name="form-name" value="contact">
      <p class="hp"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Full name<input name="name" autocomplete="name" required></label>
      <label>Email<input type="email" name="email" autocomplete="email" required></label>
      <label>Message<textarea name="message" rows="5" required></textarea></label>
      <button class="btn btn-dark wide" type="submit">Send message</button>
      <p class="form-status" role="status" aria-live="polite" data-form-status></p>
    </form>
  </div>
</section>`
});

// ---------- ALLERGENS ----------
const dishTable = allergens.dishes.length
  ? `<div class="table-wrap"><table class="al-table"><thead><tr><th scope="col">Dish</th><th scope="col">Contains</th></tr></thead><tbody>${allergens.dishes.map((d) => `<tr><th scope="row">${esc(d.dish)}</th><td>${(d.contains || []).map(esc).join(', ') || 'None of the 14'}</td></tr>`).join('')}</tbody></table></div>`
  : `<p class="notice">${ph('[TO BE PROVIDED BY OWNER: allergens for each dish. Add them in the editor under Allergens → Allergens by dish, or upload an allergen chart PDF.]')}</p>`;
page({
  file: 'allergens.html', title: 'Allergen information',
  description: allergens.intro,
  body: `${pageHead('Allergens', 'Allergen information.', ph(allergens.intro), '')}
<section class="prose-sec">
  <div class="wrap narrow">
    <h2 class="h3">The 14 allergens in our kitchen</h2>
    <ul class="chips">${allergenChips}</ul>
    <h2 class="h3">Dietary options</h2>
    <p>${ph(allergens.dietary)}</p>
    <h2 class="h3">Cross-contact</h2>
    <p>${ph(allergens.crossContact)}</p>
    <h2 class="h3">Allergens by dish</h2>
    ${dishTable}
    ${allergens.chartPdf ? `<p><a class="btn btn-dark" href="${esc(allergens.chartPdf)}" target="_blank" rel="noopener">${icon.pdf} Allergen chart (PDF)</a></p>` : ''}
    <p>Not sure? Call us on <a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a> before you visit or order.</p>
  </div>
</section>`
});

// ---------- PRIVACY & TERMS ----------
page({
  file: 'privacy.html', title: 'Privacy policy', description: 'How Maiella Worth uses your personal data.',
  body: `${pageHead('Privacy', 'Privacy policy.', '', '')}
<section class="prose-sec"><div class="wrap narrow prose">
<p class="notice">${ph('[TO CONFIRM BY OWNER: legal company name, registered address and ICO registration number. Have this policy checked before going live.]')}</p>
<h2 class="h3">Who we are</h2><p>Maiella Worth, ${esc(fullAddress)}. Contact: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>
<h2 class="h3">What we collect and why</h2>
<ul>
<li><strong>Online orders:</strong> your name, email, phone and delivery address, to deliver your order and contact you about it. Card payments are handled by Stripe; we never receive your card details.</li>
<li><strong>Gift vouchers:</strong> the buyer’s email and, if given, the recipient’s name and message, to issue and check the voucher.</li>
<li><strong>Event enquiries and messages:</strong> the details you send us, to reply and plan your event.</li>
</ul>
<h2 class="h3">Who we share it with</h2><p>Stripe (payments), Netlify (website hosting and forms) and our email provider (order and voucher emails). We do not sell your data.</p>
<h2 class="h3">How long we keep it</h2><p>Order and voucher records are kept for as long as the law requires for accounting. Enquiries are deleted when no longer needed.</p>
<h2 class="h3">Your rights</h2><p>You can ask to see, correct or delete your data by emailing <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>. You can also complain to the Information Commissioner’s Office (ico.org.uk).</p>
<h2 class="h3">Cookies</h2><p>This site uses no tracking cookies. Your basket is kept in your own browser so it is still there when you come back.</p>
</div></section>`
});
page({
  file: 'terms.html', title: 'Terms and conditions', description: 'Terms for online orders, delivery and gift vouchers at Maiella Worth.', data: '',
  body: `${pageHead('Terms', 'Terms and conditions.', '', '')}
<section class="prose-sec"><div class="wrap narrow prose">
<p class="notice">${ph('[TO CONFIRM BY OWNER: these terms are a starting point and must be checked before the shop goes live.]')}</p>
<h2 class="h3" id="orders">Online orders</h2>
<p>Prices are in pounds sterling and include VAT where it applies. An order is accepted once the payment has been confirmed by Stripe and you receive our confirmation email.</p>
<h2 class="h3">Arrosticini</h2>
<p>Minimum order ${a.minimum} pieces for London addresses and ${a.minimumOutsideLondon} pieces for the rest of England, Scotland and Wales, in multiples of ${a.step}. The delivery area is decided from your postcode.</p>
<p>${ph(a.detail)}</p>
<h2 class="h3">Wine</h2>
<p>Wine can be added in any quantity to an order that includes arrosticini. Ordered on its own, wine is sold from ${shop.wineMinimum} bottles, which can be mixed. We sell alcohol only to people aged 18 or over and may ask for ID on delivery.</p>
<h2 class="h3" id="delivery">Delivery</h2>
<p>London: ${gbp(shop.delivery.london.fee)}. Rest of England, Scotland and Wales: ${gbp(shop.delivery.uk.fee)}. We do not deliver to Northern Ireland, the Channel Islands or the Isle of Man.</p>
<p>${ph(shop.delivery.note)}</p>
<h2 class="h3">Cancellations and refunds</h2>
<p>${ph('[TO CONFIRM BY OWNER: cancellation window and refund policy for perishable food.]')}</p>
<h2 class="h3" id="vouchers">Gift vouchers</h2>
<p>${ph(shop.vouchers.terms)}</p>
</div></section>`
});

// ---------- STAFF (voucher check) ----------
page({
  file: 'staff.html', title: 'Staff: check a gift voucher', noindex: true,
  description: 'Staff only.',
  body: `${pageHead('Staff only', 'Check a gift voucher.', 'Type the code from the customer’s email. Check first, then redeem once the bill is paid.', '')}
<section class="staff-sec">
  <div class="wrap narrow">
    <form class="form" data-staff-form novalidate>
      <label>Staff PIN<input name="pin" type="password" autocomplete="current-password" inputmode="numeric" required></label>
      <label>Voucher code<input name="code" autocomplete="off" autocapitalize="characters" placeholder="MW-XXXX-XXXX" required></label>
      <label>Your name <span class="opt">optional</span><input name="staff" autocomplete="off"></label>
      <div class="btn-row"><button class="btn btn-outline" type="submit" value="check">Check code</button><button class="btn btn-dark" type="submit" value="redeem">Redeem voucher</button></div>
      <div class="staff-result" data-staff-result role="status" aria-live="polite"></div>
    </form>
  </div>
</section>`
});

console.log('Built pages.');
