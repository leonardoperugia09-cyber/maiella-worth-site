import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { evaluateCart, checkArrosticini, normalisePostcode, zoneFromLookup } from '../js/rules.mjs';
const shop = JSON.parse(fs.readFileSync(new URL('../content/shop.json', import.meta.url)));
test('arrosticini: 100 and steps of 50 in London', () => {
  for (const q of [100, 150, 200, 250, 300]) assert.equal(checkArrosticini(q, shop, 'london'), null, q);
  for (const q of [50, 99, 120, 175, 101]) assert.notEqual(checkArrosticini(q, shop, 'london'), null, q);
});
test('arrosticini: outside London minimum 500', () => {
  assert.notEqual(checkArrosticini(450, shop, 'uk'), null);
  assert.equal(checkArrosticini(500, shop, 'uk'), null);
  assert.equal(checkArrosticini(550, shop, 'uk'), null);
  assert.notEqual(checkArrosticini(520, shop, 'uk'), null);
});
test('wine minimum 6 bottles, mixed allowed', () => {
  assert.equal(evaluateCart({ wines: { 'jorio-montepulciano': 5 } }, shop, 'london').ok, false);
  assert.equal(evaluateCart({ wines: { 'jorio-montepulciano': 3, 'radica-pecorino': 3 } }, shop, 'london').ok, true);
});
test('arrosticini plus wine in one basket, delivery added', () => {
  const r = evaluateCart({ arrosticini: 150, wines: { 'la-valentina-spelt': 6 } }, shop, 'london');
  assert.equal(r.ok, true); assert.equal(r.delivery, shop.delivery.london.fee);
  assert.equal(r.subtotal, 150 * 1.75 + 6 * 34);
});
test('a single bottle can be added to an arrosticini order', () => {
  const r = evaluateCart({ arrosticini: 150, wines: { 'jorio-montepulciano': 1 } }, shop, 'london');
  assert.equal(r.ok, true); assert.equal(r.bottles, 1);
});
test('a single bottle on its own is blocked', () => {
  const r = evaluateCart({ wines: { 'jorio-montepulciano': 1 } }, shop, 'london');
  assert.equal(r.ok, false); assert.ok(r.errors.some(e => e.field === 'wine'));
});
test('a bottle does not rescue an arrosticini order below the minimum', () => {
  const r = evaluateCart({ arrosticini: 50, wines: { 'jorio-montepulciano': 1 } }, shop, 'london');
  assert.equal(r.ok, false); assert.ok(r.errors.some(e => e.field === 'arrosticini'));
});
test('vouchers alone need no postcode or delivery', () => {
  const r = evaluateCart({ vouchers: [{ value: 50 }] }, shop, null);
  assert.equal(r.ok, true); assert.equal(r.delivery, 0); assert.equal(r.needsDelivery, false);
  assert.equal(evaluateCart({ vouchers: [{ value: 33 }] }, shop, null).ok, false);
});
test('physical items need a postcode', () => {
  assert.equal(evaluateCart({ arrosticini: 100 }, shop, null).ok, false);
});
test('postcodes', () => {
  assert.equal(normalisePostcode('sw83jx'), 'SW8 3JX'); assert.equal(normalisePostcode('hello'), null);
  assert.equal(zoneFromLookup({ region: 'London', country: 'England' }), 'london');
  assert.equal(zoneFromLookup({ region: 'South East', country: 'England' }), 'uk');
  assert.equal(zoneFromLookup({ region: null, country: 'Northern Ireland' }), null);
});
