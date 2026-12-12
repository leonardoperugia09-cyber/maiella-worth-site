// Builds every page of the site from the files in content/.
// The owner edits content through /admin (Decap CMS); each save runs this script on Netlify.
import fs from 'node:fs';

const read = (f) => JSON.parse(fs.readFileSync(new URL('./content/' + f, import.meta.url), 'utf8'));
const site = read('site.json'), shop = read('shop.json'), events = read('events.json');
const allergens = read('allergens.json'), gallery = read('gallery.json'), food = read('food.json');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Text in [square brackets] is information the owner still has to give: show it clearly marked.
const ph = (s) => esc(String(s).replace(/\s*\[[^\]]*\]/g, '').trim());
const gbp = (n) => '£' + Number(n).toFixed(2);
const year = new Date().getFullYear();
const fullAddress = `${site.address} ${site.postcode}`;
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Maiella Worth ' + fullAddress);
const waUrl = 'https://wa.me/' + site.whatsapp.replace(/\D/g, '');

const ridge = (cls = '') => `<svg class="ridge ${cls}" viewBox="0 0 1200 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0 56 L90 48 L160 52 L250 30 L310 38 L400 16 L455 26 L520 6 L585 20 L640 14 L720 32 L790 24 L860 40 L950 30 L1040 46 L1120 40 L1200 50"/></svg>`;
const arrow = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const icon = {
  chevron: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  bag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  ig: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></svg>',
  fb: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  wa: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z"/><path d="M9 9.5c.4 2 2.5 4.1 4.5 4.5l1.2-1.1 1.8.8-.4 1.6c-3.4.5-7.4-3.5-6.9-6.9l1.6-.4.8 1.8L9 9.5z"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A16 16 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>',
  mail: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>',
  pin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  pdf: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6v18h12V7l-4-4zM14 3v4h4M9 13h6M9 17h6"/></svg>',
  play: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  close: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

const NAV = [
  ['index.html', 'Home'], ['story.html', 'Our Story'], ['menu.html', 'Food'], ['events.html', 'Events'],
  ['shop.html', 'Shop & Vouchers']
];

// A PDF button: opens the PDF in a new tab, or shows a marked placeholder until the owner sends it.
const pdfButton = (label, pdf, cls = 'btn btn-light') => pdf
  ? `<a class="${cls}" href="${esc(pdf)}" target="_blank" rel="noopener">${icon.pdf} ${esc(label)}</a>`
  : `<span class="${cls} is-soon" aria-disabled="true">${icon.pdf} ${esc(label)} <mark class="ph" title="Placeholder for the owner">PDF coming soon</mark></span>`;

// Pages where people buy: the basket sits in the top-right corner.
const shopPages = ['shop.html', 'vouchers.html', 'cart.html'];
// How customers can pay. Checkout runs on Stripe; which wallets appear depends on the Stripe settings and the device.
const payMethods = `<div class="pay-methods"><svg class="ic lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>Secure payment by Stripe<ul aria-label="Payment methods"><li>Visa</li><li>Mastercard</li><li>American Express</li><li>Apple Pay</li><li>Google Pay</li></ul></div>`;

function header(current) {
  const items = NAV.map(([href, label], i) => `<li><a class="side-link" href="${href}"${current === href || (href === 'shop.html' && current === 'vouchers.html') ? ' aria-current="page"' : ''}><span class="side-n">${String(i + 1).padStart(2, '0')}</span>${label}</a></li>`).join('')
;
  // "Get in Touch" and "Let's Chat" appear on the home page only.
  const home = current === 'index.html';
  return `<a class="skip" href="#main">Skip to content</a>
<aside class="side" data-nav>
  <a class="side-brand" href="index.html" aria-label="Maiella Worth, home"><span class="brand-mark" aria-hidden="true"></span><span class="side-name">Maiella Worth</span></a>
  <button type="button" class="burger" aria-expanded="false" aria-controls="side-nav" data-burger><span></span><span></span><span class="sr">Menu</span></button>
  <nav class="side-nav" id="side-nav" aria-label="Main">
    <ul>${items}</ul>
    <div class="side-foot">
      <a class="btn btn-gold wide" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a Table</a>
      <a class="side-cart" href="cart.html" data-cart-link aria-label="Basket, 0 items">${icon.bag} Basket <span class="cart-count" data-cart-count></span></a>
      <p class="side-addr">${esc(site.address)}<br>${esc(site.postcode)}</p>
    </div>
  </nav>
</aside>
<div class="topbar">
  <a class="soc" href="${esc(site.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon.ig}</a>
  <a class="soc" href="${esc(site.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon.fb}</a>
  ${shopPages.includes(current) ? `<a class="top-cart" href="cart.html" data-cart-link aria-label="Basket, 0 items">${icon.bag}<span>Basket</span><span class="cart-count" data-cart-count></span></a>` : ''}
  ${home ? `<a class="btn btn-touch" href="mailto:${esc(site.email)}">${icon.mail}<span>Get in Touch</span></a>` : ''}
</div>
${home ? `<a class="chat" href="${waUrl}" target="_blank" rel="noopener" aria-label="Let's Chat on WhatsApp">${icon.wa}<span>Let's Chat</span></a>` : ''}`;
}

function footer() {
  const hours = site.hours.map((h) => `<li><span>${esc(h.days)}</span><span>${esc(h.time)}</span></li>`).join('');
  return `<footer class="footer">
  <div class="wrap footer-grid">
    <div class="f-brand">
      <span class="brand-mark big" aria-hidden="true"></span>
      <p class="f-tag">${esc(site.heroTitle)}</p>
      <a class="btn btn-light" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a Table ${arrow}</a>
    </div>
    <div>
      <h2 class="f-h">Find us</h2>
      <p><a href="${mapsUrl}" target="_blank" rel="noopener">${esc(site.address)}<br>${esc(site.postcode)}</a></p>
      <p><a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
      <p class="f-social"><a href="${esc(site.instagram)}" target="_blank" rel="noopener">${icon.ig} Instagram</a> <a href="${esc(site.facebook)}" target="_blank" rel="noopener">${icon.fb} Facebook</a></p>
    </div>
    <div>
      <h2 class="f-h">Opening hours</h2>
      <ul class="f-hours">${hours}</ul>
      <p class="f-small">Dine in or take away.</p>
    </div>
    <div>
      <h2 class="f-h">Online shop</h2>
      <p>Arrosticini from ${shop.arrosticini.minimum} pieces in London and ${shop.arrosticini.minimumOutsideLondon} elsewhere in Great Britain, with Abruzzese wine.</p>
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
      <li><a href="contact.html">Contact</a></li>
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

// Opening sequence: once per visit, skippable, never with reduced motion.
// The overlay leaves by CSS animation alone, so it can never trap the page.
const introHead = `<script>try{if(!sessionStorage.getItem("mw-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("intro-run");sessionStorage.setItem("mw-intro","1")}}catch(e){}</script>`;
const introBody = `<div class="intro" aria-hidden="true"><div class="intro-inner"><span class="brand-mark intro-mark"></span><p class="intro-word">Maiella Worth</p><span class="intro-line"></span><p class="intro-sub">Cucina Abruzzese · London</p></div><button type="button" class="intro-skip" onclick="document.documentElement.classList.add('intro-done','intro-skipped')">Skip</button></div>`;

function page({ file, title, description, body, current, image = 'images/shopfront-night.webp', noindex = false, data = '', bare = false }) {
  const t = title ? `${title} · Maiella Worth` : `Maiella Worth · Italian restaurant between Clapham and Battersea, London`;
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add("js")</script>
${introHead}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="theme-color" content="#0c0b0a">
<link rel="icon" href="images/logo-mask.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/motion.css">
<link rel="stylesheet" href="css/theme.css">
${data}
<script type="module" src="js/app.mjs"></script>
</head>
<body${bare ? ' class="is-home"' : ''}>
${introBody}
${header(current)}
<main id="main">
${body}
${bare ? '' : footer()}
</main>
</body>
</html>
`;
  fs.writeFileSync(new URL('./' + file, import.meta.url), html);
}

const restaurantLd = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Restaurant', name: site.name, servesCuisine: 'Italian, Abruzzese',
  telephone: site.phoneIntl, email: site.email, image: 'images/shopfront-night.webp',
  address: { '@type': 'PostalAddress', streetAddress: site.address.replace(/, London$/, ''), addressLocality: 'London', postalCode: site.postcode, addressCountry: 'GB' },
  sameAs: [site.instagram, site.facebook]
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
const allergenChips = allergens.allergens.map((a) => `<li>${esc(a)}</li>`).join('');

// ---------- HOME ----------
// One screen, no scrolling: the photos change slowly behind the welcome.
const heroSlides = [
  ['images/arrosticini-table.webp', 'Arrosticini held over the table'],
  ['images/home/2.webp', 'Maiella Worth lit up at night on Wandsworth Road'],
  ['images/wines-table.webp', 'The wooden Maiella menu book beside Abruzzese wines'],
  ['images/home/4.webp', 'Fresh pasta in the chef’s hand'],
  ['images/home/5.webp', 'Spaghetti with clams'],
  ['images/home/6.webp', 'Red wine poured at the bar']
];
page({
  file: 'index.html', current: 'index.html', bare: true,
  description: site.heroIntro,
  data: restaurantLd,
  body: `
<section class="hero2 hero-static">
  <div class="hero2-media">${heroSlides.map(([src, alt], i) => `<img src="${src}" alt="${i ? '' : esc(alt)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('')}</div>
  <div class="hero2-inner">
    <span class="brand-mark hero2-logo" aria-hidden="true"></span>
    <p class="eyebrow hero2-eyebrow">Cucina Abruzzese · London</p>
    <h1 class="hero2-title">${esc(site.heroTitle)}</h1>
    <p class="hero2-lead">${esc(site.heroIntro)}</p>
    <div class="btn-row center-row">
      <a class="btn btn-gold" href="menu.html">Discover the Menu</a>
      <a class="btn btn-ghost" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a Table</a>
    </div>
  </div>
  <div class="hero2-foot">
    <a href="${mapsUrl}" target="_blank" rel="noopener">${icon.pin} ${esc(fullAddress)}</a>
    <span class="hero2-open"><span class="dot"></span><span data-open-now>${esc(site.hours[0].days)} ${esc(site.hours[0].time)}</span></span>
    <a href="tel:${esc(site.phoneIntl)}">${icon.phone} ${esc(site.phone)}</a>
  </div>
</section>`
});

// ---------- STORY ----------
page({
  file: 'story.html', current: 'story.html', title: 'Our Story', image: 'images/pasta-fresh.webp',
  description: 'Born in Abruzzo. At home in London. Adi and Dani, two cousins from Abruzzo, created Maiella Worth: a family-run restaurant bringing a genuine taste of Abruzzo to London.',
  body: `${pageHead('Our Story', 'Born in Abruzzo. At home in London.', '', 'images/pasta-fresh.webp')}
<section class="prose-sec">
  <div class="wrap prose-grid">
    <div class="prose reveal">
      <p class="eyebrow">The people behind Maiella Worth</p>
      <h2 class="h2">Adi and Dani</h2>
      <p class="lead-sm"><em>Two Cousins. Shared Roots. One Dream.</em></p>
      <p>Cousins raised with the flavours and traditions of Abruzzo, Adi and Dani share a bond that goes beyond business.</p>
      <p>After studying culinary arts in Pescara, Adi brought Dani into the world of hospitality, turning their family bond into a shared vision.</p>
      <p>While Adi celebrates authentic Abruzzese cuisine in the kitchen, Dani brings its warmth and traditions to the dining room.</p>
      <p>Together, they created Maiella Worth – a family-run restaurant bringing a genuine taste of Abruzzo to London.</p>
    </div>
    <figure class="tall-fig reveal"><img src="images/pappardelle-dough.webp" alt="Pappardelle dough rolled on the board" loading="lazy"><figcaption>Pasta, made on-site every morning.</figcaption></figure>
  </div>
</section>
<section class="prose-sec story-name">
  <div class="wrap story-cols">
    <div class="prose reveal">
      <p class="eyebrow">Our Name, Our Identity</p>
      <p><strong>Maiella</strong> is a tribute to the majestic mountain of Abruzzo, affectionately known as La Madre – the Mother Mountain. A symbol of our roots, our heritage and our identity.</p>
      <p><strong>Worth</strong> represents the value we place on our homeland, its traditions and the food we proudly bring to your table.</p>
      <p>Together, Maiella Worth embodies everything we believe in and everything we consider worth celebrating.</p>
      <p class="story-motto">Worth preserving. Worth sharing. Worth experiencing.</p>
    </div>
    <div class="prose reveal">
      <p class="eyebrow">A Little Corner of Abruzzo in London</p>
      <p>Our menu celebrates the rich culinary traditions of Abruzzo, in central Italy, using fresh, carefully selected and authentic ingredients.</p>
      <p>Our speciality is pasta, freshly handmade in our kitchen every morning. Alongside it, we serve traditional regional dishes, complemented by a selection of wines and drinks from Abruzzo.</p>
      <p>More than a restaurant, Maiella Worth is a place where people come together, share good food and experience the genuine warmth of Abruzzese hospitality.</p>
      <p>A little piece of our homeland, in the heart of Wandsworth.</p>
      <p class="story-motto">That is the Abruzzese way. Food is not fuel. It is language.</p>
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
    <p class="journey-cap">After studying culinary arts in Pescara, Adi brought Dani into the world of hospitality.</p>
  </div>
</section>
<section class="trio">
  <figure><img src="images/chitarra-hand.webp" alt="Spaghetti alla chitarra in the hand" loading="lazy"><figcaption>Chitarra, cut on the wire</figcaption></figure>
  <figure><img src="images/arrosticini-hand.webp" alt="Arrosticini off the grill" loading="lazy"><figcaption>Arrosticini, threaded by hand</figcaption></figure>
  <figure><img src="images/pouring-red.webp" alt="Montepulciano poured at the table" loading="lazy"><figcaption>Wines of Abruzzo</figcaption></figure>
</section>`
});

// ---------- FOOD & MENU ----------
// Like the Hotel Settecento food page: video, then one big word, then a list of
// headings that open one at a time; each "proposal" button opens its PDF.
const ev = food.events;
const accWords = { 'a-la-carte': ['À la', 'carte'], offers: ['Exclusive', 'offers'], business: ['Business', 'dining'] };
const sectionPhotos = {
  offers: ['Aperol spritz with an antipasto board', 'A pinsa cut at the table', 'Pasta with truffle, truffle toast and white wine', 'A table of antipasti, meatballs, focaccia and arrosticini'],
  business: ['Guests sharing arancini around the table', 'Roast beef served at a shared table', 'A group dinner in the dining room', 'Roasted vegetables passed around the table'],
  'private-events': ['A table set in the dining room', 'Friends raising their glasses', 'Guests talking over white wine', 'A group toasting with red wine', 'Two guests toasting with red wine']
};
const sectionAlbum = (id) => sectionPhotos[id] ? `<div class="album" aria-label="Photos">
      <div class="album-track" tabindex="0">${sectionPhotos[id].map((alt, i) => `<figure><img src="images/sections/${id}/${i + 1}.webp" alt="${esc(alt)}" loading="lazy"></figure>`).join('')}</div>
      <p class="album-hint" aria-hidden="true">Scroll ⟶</p>
    </div>` : '';
const accItem = (id, words, image, inner, i) => `
<details class="acc" id="${id}" name="food">
  <summary><span class="acc-n">${String(i + 1).padStart(2, '0')}</span><span class="acc-h">${esc(words[0])} <em>${esc(words[1])}</em></span><span class="acc-plus" aria-hidden="true"></span></summary>
  <div class="acc-body">
    <div class="acc-copy">${inner}</div>
    <figure class="acc-img"><img src="${esc(image)}" alt="" loading="lazy"></figure>
    ${id === 'a-la-carte' ? dishAlbum : sectionAlbum(id)}
  </div>
</details>`;
// Photos of dishes from the à la carte menu, sent by the restaurant. Scrolls sideways.
const dishes = [
  'Antipasto board with burrata, cured meats, cheese and grilled vegetables',
  'Meatballs in tomato sauce', 'Sliced roast beef with capers and a creamy sauce', 'Spaghetti with clams',
  'Pappardelle with ragù', 'Pasta with truffle', 'Paccheri with tomato, aubergine and ricotta',
  'Lamb shank with roasted vegetables', 'Fish fillet with a herb crust', 'Pizza with salami and mozzarella'
];
const dishFig = (alt, i, hidden) => `<figure${hidden ? ' aria-hidden="true"' : ''}><img src="images/alacarte/${i + 1}.webp" alt="${hidden ? '' : esc(alt)}" loading="lazy"></figure>`;
const dishAlbum = `<div class="album album-auto" aria-label="Dishes from the à la carte menu">
      <div class="album-track"><div class="album-reel">${dishes.map((a, i) => dishFig(a, i)).join('')}${dishes.map((a, i) => dishFig(a, i, true)).join('')}</div></div>
    </div>`;
const accItems = [
  ...food.sections.map((s) => [s.id, accWords[s.id] || [s.title, ''], s.image, `
    <h2 class="acc-title">${esc(s.title)}</h2>
    <p class="acc-lead">${esc(s.lead)}</p>
    ${s.body.map((p) => `<p>${esc(p)}</p>`).join('')}
    ${s.tags ? `<p class="fsec-tags">${esc(s.tags)}</p>` : ''}
    <div class="btn-row">${pdfButton(s.button, s.pdf, 'btn btn-gold')}${s.id === 'business' ? `<a class="btn btn-outline" href="events.html#enquire">Enquire</a>` : ''}</div>`]),
  ['private-events', ['Private', 'events'], ev.image, `
    <h2 class="acc-title">${esc(ev.title)}</h2>
    <p class="acc-lead">${esc(ev.lead)}</p>
    ${ev.body.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p class="eyebrow occ-h">${esc(ev.occasionsTitle)}</p>
    <ul class="occ">${ev.occasions.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
    <p class="fsec-tags">${esc(ev.tagline)}</p>
    <p class="eyebrow occ-h">Explore Our Event Menus</p>
    <div class="btn-row">${ev.menus.map((m) => pdfButton(m.name, m.pdf, 'btn btn-outline')).join('')}</div>
    <div class="btn-row"><a class="btn btn-gold" href="events.html#enquire">Plan Your Event ${arrow}</a></div>`],
  ['allergens', ['Allergens', '& diets'], 'images/pallotte-sauce.webp', `
    <h2 class="acc-title">Allergens &amp; dietary information</h2>
    <p>${ph(allergens.intro)}</p>
    <p class="muted">${ph(allergens.crossContact)}</p>
    <ul class="chips">${allergenChips}</ul>
    <div class="btn-row"><a class="btn btn-outline" href="allergens.html">Allergen information ${arrow}</a></div>`]
].map(([id, words, image, inner], i) => accItem(id, words, image, inner, i)).join('');
page({
  file: 'menu.html', current: 'menu.html', title: 'Food', image: 'video/food-hero-wide.jpg',
  description: food.philosophy.body[0],
  body: `
<section class="fhero">
  <video class="fhero-video fhero-wide" src="video/food-hero-wide.mp4?v=4" poster="video/food-hero-wide.jpg?v=4" muted loop playsinline preload="none" aria-hidden="true"></video>
  <video class="fhero-video fhero-tall" src="video/food-hero-tall.mp4?v=4" poster="video/food-hero-tall.jpg?v=4" muted loop playsinline preload="none" aria-hidden="true"></video>
  <div class="fhero-inner">
    <p class="fhero-tag"><span>[</span>Food<span>]</span></p>
    <h1 class="fhero-title">${esc(food.essence.title)}</h1>
    <p class="fhero-quote">“${esc(food.essence.quote)}”</p>
    <p class="fhero-sign">${esc(food.essence.signature)}</p>
  </div>
  <a class="scroll-cue" href="#philosophy" aria-label="Scroll down"><span></span></a>
</section>

<section class="giant" id="philosophy" aria-labelledby="philo-h">
  <p class="giant-word" aria-hidden="true">cucina</p>
  <div class="wrap giant-copy reveal">
    <p class="eyebrow">${esc(food.philosophy.title)}</p>
    <h2 class="giant-lead" id="philo-h">${esc(food.philosophy.lead)}</h2>
    <div class="giant-cols">${food.philosophy.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  </div>
</section>

<section class="acc-sec" aria-label="Menus and proposals">
  <div class="wrap">
    <p class="eyebrow acc-eyebrow">Our proposals · open a heading to see the menu</p>
    ${accItems}
  </div>
</section>

<section class="close-band">
  <div class="wrap center-text reveal">
    <p class="eyebrow">${esc(site.address)} · ${esc(site.postcode)}</p>
    <h2 class="close-title">A table is waiting.</h2>
    <div class="btn-row center-row"><a class="btn btn-gold" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a Table</a><a class="btn btn-outline" href="tel:${esc(site.phoneIntl)}">${icon.phone} ${esc(site.phone)}</a></div>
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
    ${payMethods}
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
      ${payMethods}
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
// Past events: photos from the evening, from the restaurant's photographer.
const past = [
  ['wt-wines-table', 'Abruzzese wines lined up on a table with the Maiella menu book'],
  ['wt-pour-white', 'White wine poured at the bar'], ['wt-cheers', 'Guests raising their glasses'],
  ['wt-focaccia', 'Focaccia with pancetta served with the wine'], ['wt-menu-bottles', 'The wooden menu book beside Montepulciano d’Abruzzo'],
  ['wt-reading-label', 'Two guests reading a bottle label'], ['wt-lasagna-wine', 'Lasagna with a glass of red'],
  ['wt-pour-red', 'Red wine poured at the bar'], ['wt-hosts', 'Our team with a glass of red'], ['wt-shopfront', 'Maiella Worth lit up at night']
];
const pastBlock = `
<section class="past-sec" aria-labelledby="past-h">
  <div class="wrap">
    <div class="sec-head reveal"><div><p class="eyebrow">Past Events</p><h2 class="h2" id="past-h">Moments Worth <em>Remembering</em></h2></div>
      <p>Good food, beautiful moments and memories shared around our table.</p></div>
    <div class="album album-wide" aria-label="Photos from the wine tasting">
      <div class="album-track" tabindex="0">${past.map(([n, alt]) => `<figure><img src="images/events/${n}.webp" alt="${esc(alt)}" loading="lazy"></figure>`).join('')}</div>
      <p class="album-hint" aria-hidden="true">Scroll ⟶</p>
    </div>
  </div>
</section>`;
// Upcoming events from the restaurant. "View Upcoming Dates" goes to booking until dates are announced.
const upcoming = [
  { tag: 'Upcoming', title: 'New Year’s Eve at Maiella', text: 'Welcome the New Year with an unforgettable evening of Italian food, music and celebration.', cta: 'Discover More', href: 'menu/new-years-eve-2026.pdf' },
  { tag: 'Live entertainment', title: 'Live Music Nights', text: 'An evening of great food, fine wine and live music.', cta: 'View Upcoming Dates', href: site.reserveUrl },
  { tag: 'Wine experiences', title: 'A Journey Through Wine', text: 'Discover the character, flavours and stories of exceptional Italian wines.', cta: 'View Upcoming Dates', href: site.reserveUrl },
  { tag: 'Seasonal celebrations', title: 'Valentine’s Day', text: 'Celebrate love over a special Italian dining experience.', cta: 'Discover More', href: site.reserveUrl }
];
const evCard = (e) => `<article class="ev-card reveal"><p class="eyebrow">${esc(e.tag)}</p><h3 class="ev-title">${esc(e.title)}</h3><p>${esc(e.text)}</p><a class="ev-link" href="${esc(e.href)}" target="_blank" rel="noopener">${esc(e.cta)} ${arrow}</a></article>`;
const newsletterHref = `mailto:${site.email}?subject=${encodeURIComponent('Newsletter sign-up')}`;
page({
  file: 'events.html', current: 'events.html', title: 'What’s On · Events', image: 'images/cheers.webp',
  description: 'From live music and wine tastings to seasonal celebrations and special evenings, discover what’s happening at Maiella Worth.',
  body: `${pageHead('What’s On', 'Events at Maiella Worth', 'Good Food. Great Company. Memorable Nights.', 'images/cheers.webp')}
<section class="ev-sec">
  <div class="wrap">
    <p class="ev-intro reveal">From live music and wine tastings to seasonal celebrations and special evenings, discover what’s happening at Maiella Worth.</p>
    <div class="sec-head reveal"><div><p class="eyebrow">Upcoming Events</p></div></div>
    <div class="ev-grid">
      ${upcoming.slice(0, 3).map(evCard).join('')}
      <article class="ev-card ev-anniv reveal">
        <p class="eyebrow">Maiella Worth · 2022–2027</p>
        <p class="ev-big">5</p>
        <h3 class="ev-title">Years Worth Celebrating</h3>
        <p>Five Years. One Family. Countless Memories.</p>
        <p class="ev-date">Sunday, 10 January 2027</p>
      </article>
      ${evCard(upcoming[3])}
    </div>
  </div>
</section>
${pastBlock}
<section class="enquire-sec" id="enquire">
  <div class="wrap form-grid">
    <div>
      <p class="eyebrow">Plan Your Event</p>
      <h2 class="h2">Tell us about your occasion.</h2>
      <p>Write to us and we will plan the menu, the wines and the table with you. Prefer to talk? Call <a href="tel:${esc(site.phoneIntl)}">${esc(site.phone)}</a> or <a href="${waUrl}" target="_blank" rel="noopener">message us on WhatsApp</a>.</p>
      <img class="form-img" src="images/table-set.webp" alt="A table laid for a private dinner" loading="lazy">
    </div>
    <form class="form" name="event-enquiry" method="POST" data-netlify="true" netlify-honeypot="company" data-form>
      <input type="hidden" name="form-name" value="event-enquiry">
      <p class="hp"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Type of event<select name="event-type" required data-event-select><option value="">Choose…</option>${ev.occasions.concat(['Business lunch / private meeting']).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></label>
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
      <button class="btn btn-gold wide" type="submit">Send enquiry</button>
      <p class="form-status" role="status" aria-live="polite" data-form-status></p>
    </form>
  </div>
</section>
<section class="loop-sec" aria-labelledby="loop-h">
  <div class="wrap center-text">
    <h2 class="loop-title" id="loop-h">Stay in the Loop</h2>
    <p>Upcoming events, exclusive experiences and the latest news from Maiella Worth, straight to your inbox.</p>
    <p class="loop-social"><a href="${esc(site.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon.ig}</a><a href="${esc(site.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon.fb}</a></p>
    <form class="loop-form" data-newsletter data-mailto="${esc(newsletterHref)}">
      <label class="sr" for="nl-email">Your email address</label>
      <input id="nl-email" type="email" name="email" placeholder="Your email address" autocomplete="email" required>
      <button class="btn btn-gold" type="submit">Subscribe</button>
    </form>
    <p class="loop-sign">Good things are always worth looking forward to.</p>
  </div>
</section>`
});

// ---------- GALLERY ----------
const morePhotos = [
  ['images/pallotte-sauce.webp', 'Pallotte cace e ove in tomato sauce'], ['images/pappardelle-plate.webp', 'Fresh pappardelle with ragù'],
  ['images/arrosticini-table.webp', 'Arrosticini held over the table with red wine'], ['images/arrosticino-hand.webp', 'An arrosticino held by hand'],
  ['images/arrosticino-evening.webp', 'Arrosticino in the evening light'],
  ['images/shopfront-night.webp', 'Maiella Worth at night on Wandsworth Road'], ['images/logo-lit.webp', 'The Maiella Worth logo lit up inside the restaurant'],
  ['images/table-set.webp', 'A table laid for dinner'], ['images/table-glasses.webp', 'Arrosticini in the terracotta pot with red wine'],
  ['images/friends-table.webp', 'Friends around a table at Maiella'], ['images/salumi.webp', 'Abruzzese cured meats'],
  ['images/wines-table.webp', 'Abruzzese wines lined up on the table'], ['images/cheese.webp', 'Abruzzese cheeses'],
  ['images/guests-cheers.webp', 'Guests raising a toast'], ['images/owner-guest.webp', 'Welcoming a guest'],
  ['images/plate-top.webp', 'A plate from the kitchen'], ['images/two-tasting.webp', 'Two guests tasting wine'],
  ['images/menu-book.webp', 'The wooden menu book'], ['images/pallotte.webp', 'Pallotte cace e ove'],
  ['images/antipasto-maiella.webp', 'Antipasto Maiella'], ['images/focaccia.webp', 'Focaccia from the kitchen']
].map(([image, alt]) => ({ image, alt }));
const allPhotos = gallery.photos.concat(morePhotos.filter((m) => !gallery.photos.some((g) => g.image === m.image)));
page({
  file: 'gallery.html', current: 'gallery.html', title: 'Gallery', image: 'images/cheers.webp',
  description: 'Photographs from Maiella Worth: the kitchen, the dining room, the wines of Abruzzo and our guests.',
  data: `<script type="application/json" id="gallery-data">${JSON.stringify(allPhotos)}</script>`,
  body: `${pageHead('Gallery', 'At our table.', 'The kitchen, the dining room, the wines of Abruzzo and the people who sit with us.', '')}
<section class="mason-sec">
  <div class="wrap"><ul class="mason">${allPhotos.map((p, i) => `<li class="reveal"><button type="button" class="g-item" data-lb-open="${i}"><img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy"></button></li>`).join('')}</ul></div>
</section>
<section class="cinema small" aria-label="Business lunch film">
  <video class="cinema-video" src="video/food-hero-wide.mp4?v=4" poster="video/food-hero-wide.jpg?v=4" muted loop playsinline preload="none" data-autoplay aria-hidden="true"></video>
  <div class="cinema-inner reveal"><h2 class="cinema-title">Follow us on Instagram</h2><a class="btn btn-gold" href="${esc(site.instagram)}" target="_blank" rel="noopener">${icon.ig} @maiellaworth</a></div>
</section>`
});

// ---------- CONTACT ----------
page({
  file: 'contact.html', current: 'contact.html', title: 'Contact', image: 'images/shopfront-day.webp',
  description: `${fullAddress}. ${site.phone}. Opening hours and contact details.`,
  data: restaurantLd,
  body: `${pageHead('Contact', 'Get in touch.', `${esc(fullAddress)}, between Clapham and Battersea.`, 'images/shopfront-day.webp')}
<section class="contact-sec">
  <div class="wrap contact-grid">
    <div class="contact-cards">
      <div class="c-card"><h2 class="h4">Address</h2><p><a href="${mapsUrl}" target="_blank" rel="noopener">${icon.pin} ${esc(site.address)}, ${esc(site.postcode)}</a></p><p class="muted">Open in Google Maps for directions.</p></div>
      <div class="c-card"><h2 class="h4">Opening hours</h2><ul class="hours">${hoursList}</ul><p class="muted">Dine in or take away.</p></div>
      <div class="c-card"><h2 class="h4">Talk to us</h2><p><a href="tel:${esc(site.phoneIntl)}">${icon.phone} ${esc(site.phone)}</a></p><p><a href="${waUrl}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a></p><p><a href="mailto:${esc(site.email)}">${icon.mail} ${esc(site.email)}</a></p><p><a href="${esc(site.instagram)}" target="_blank" rel="noopener">${icon.ig} Instagram</a> · <a href="${esc(site.facebook)}" target="_blank" rel="noopener">Facebook</a></p></div>
      <div class="c-card dark"><h2 class="h4">Book a table</h2><p>Reserve on OpenTable.</p><a class="btn btn-gold" href="${esc(site.reserveUrl)}" target="_blank" rel="noopener">Book a Table ${arrow}</a></div>
    </div>
    <form class="form" name="contact" method="POST" data-netlify="true" netlify-honeypot="company" data-form>
      <h2 class="h3">Send a message</h2>
      <input type="hidden" name="form-name" value="contact">
      <p class="hp"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Name<input name="name" autocomplete="name" required></label>
      <label>Email<input type="email" name="email" autocomplete="email" required></label>
      <label>Subject<input name="subject"></label>
      <label>Message<textarea name="message" rows="5" required></textarea></label>
      <button class="btn btn-gold wide" type="submit">Submit</button>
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
      ${payMethods}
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

// ---------- ALLERGENS ----------
const dishTable = allergens.dishes.length
  ? `<div class="table-wrap"><table class="al-table"><thead><tr><th scope="col">Dish</th><th scope="col">Contains</th></tr></thead><tbody>${allergens.dishes.map((d) => `<tr><th scope="row">${esc(d.dish)}</th><td>${(d.contains || []).map(esc).join(', ') || 'None of the 14'}</td></tr>`).join('')}</tbody></table></div>`
  : '';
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
<h2 class="h3" id="orders">Online orders</h2>
<p>Prices are in pounds sterling and include VAT where it applies. An order is accepted once the payment has been confirmed by Stripe and you receive our confirmation email.</p>
<h2 class="h3">Arrosticini</h2>
<p>Minimum order ${a.minimum} pieces for London addresses and ${a.minimumOutsideLondon} pieces for the rest of England, Scotland and Wales, in multiples of ${a.step}. The delivery area is decided from your postcode.</p>
${ph(a.detail) ? `<p>${ph(a.detail)}</p>` : ''}
<h2 class="h3">Wine</h2>
<p>Wine can be added in any quantity to an order that includes arrosticini. Ordered on its own, wine is sold from ${shop.wineMinimum} bottles, which can be mixed. We sell alcohol only to people aged 18 or over and may ask for ID on delivery.</p>
<h2 class="h3" id="delivery">Delivery</h2>
<p>London: ${gbp(shop.delivery.london.fee)}. Rest of England, Scotland and Wales: ${gbp(shop.delivery.uk.fee)}. We do not deliver to Northern Ireland, the Channel Islands or the Isle of Man.</p>
${ph(shop.delivery.note) ? `<p>${ph(shop.delivery.note)}</p>` : ''}
<h2 class="h3">Cancellations and refunds</h2>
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
