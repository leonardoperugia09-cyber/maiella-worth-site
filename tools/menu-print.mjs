// Writes tools/menu-print.html from content/menu.json. Print it to PDF (Chrome headless)
// to make menu/a-la-carte.pdf. The owner can also replace the PDF from /admin.
import fs from 'node:fs';
const menu = JSON.parse(fs.readFileSync(new URL('../content/menu.json', import.meta.url), 'utf8'));
const site = JSON.parse(fs.readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const logo = 'data:image/png;base64,' + fs.readFileSync(new URL('../images/logo-mask.png', import.meta.url)).toString('base64');

const sec = (s) => `<section><h2>${esc(s.name)}</h2><ul>${s.items.map((i) => `<li><div class="t"><span class="n">${esc(i.name)}</span><span class="d"></span><span class="p">${i.price ? '£' + esc(i.price) : 'ask us'}</span></div>${i.description ? `<p>${esc(i.description)}</p>` : ''}</li>`).join('')}</ul></section>`;
const [s1, s2, s3, s4, s5] = menu.sections;

fs.writeFileSync(new URL('./menu-print.html', import.meta.url), `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;600;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font:400 10.5pt/1.45 Manrope,sans-serif;color:#24170f;background:#f4ecdf;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:16mm 16mm 14mm;display:flex;flex-direction:column;page-break-after:always;position:relative}
.page::before{content:"";position:absolute;inset:8mm;border:2px solid #24170f;pointer-events:none}
.page::after{content:"";position:absolute;inset:10mm;border:1px solid #b8913f;pointer-events:none}
header{text-align:center;padding:4mm 0 6mm;border-bottom:2px solid #24170f;margin-bottom:6mm}
.mark{width:22mm;height:19mm;margin:0 auto 3mm;background:#9a3d1b;-webkit-mask:url(${logo}) center/contain no-repeat;mask:url(${logo}) center/contain no-repeat}
h1{font:600 30pt/1 'Cormorant Garamond',serif;letter-spacing:.02em}
.sub{font:700 8pt Manrope;letter-spacing:.28em;text-transform:uppercase;color:#9a3d1b;margin-top:3mm}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 10mm;flex:1}
h2{font:600 19pt 'Cormorant Garamond',serif;border-bottom:2px solid #24170f;padding-bottom:1.5mm;margin:0 0 2.5mm}
section{margin-bottom:6mm;break-inside:avoid}
li{list-style:none;padding:1.8mm 0;border-bottom:1px solid rgba(36,23,15,.3)}
li:last-child{border-bottom:0}
.t{display:flex;align-items:baseline;gap:2mm}
.n{font:600 13pt/1.15 'Cormorant Garamond',serif}
.d{flex:1;border-bottom:1.5px dotted #24170f;transform:translateY(-1mm)}
.p{font:700 9.5pt Manrope}
li p{font-size:8.5pt;color:#5a4636;margin-top:.5mm}
footer{border-top:2px solid #24170f;padding-top:3mm;display:flex;justify-content:space-between;font:600 7.5pt Manrope;letter-spacing:.08em;text-transform:uppercase}
.note{font:500 italic 11pt 'Cormorant Garamond',serif;text-align:center;margin-bottom:4mm}
</style></head><body>
<div class="page"><header><div class="mark"></div><h1>Maiella Worth</h1><p class="sub">${esc(menu.title)} · Cucina abruzzese</p></header>
<p class="note">${esc(menu.note)}</p>
<div class="cols"><div>${sec(s1)}${sec(s3)}</div><div>${sec(s2)}</div></div>
<footer><span>${esc(site.address)} ${esc(site.postcode)}</span><span>${esc(site.phone)}</span></footer></div>
<div class="page"><header><div class="mark"></div><h1>Maiella Worth</h1><p class="sub">${esc(menu.title)} · Pinsa e dolci</p></header>
<div class="cols"><div>${sec(s4)}</div><div>${sec(s5)}
<section><h2>Allergens</h2><p style="font-size:9pt">Our kitchen handles all 14 major allergens. Please tell your server about any allergy before you order. Fresh pasta is made with wheat flour and eggs.</p></section></div></div>
<footer><span>${esc(site.address)} ${esc(site.postcode)}</span><span>${esc(site.phone)}</span></footer></div>
</body></html>`);
console.log('menu-print.html written');
