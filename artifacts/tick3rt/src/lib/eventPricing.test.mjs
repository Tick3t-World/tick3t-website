import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTicketTiers, checkTicketOptions } from './eventPricing.ts';

const future = new Date(Date.now() + 7200000).toISOString();
const pricing = { price: '12.25', generalQuantity: '10', earlyBirdPrice: '5.50', earlyBirdQuantity: '3',
  earlyBirdDeadline: new Date(Date.now() + 3600000).toISOString(),
  ticketTiers: [{ name: 'VIP', description: '', price: '20', quantity: '2' }] };

test('general, custom and early-bird inventory all reach publication', () => {
  const tiers = buildTicketTiers(pricing, future);
  assert.deepEqual(tiers.map(t => [t.name, t.price, t.totalSupply]), [['General Admission', 12.25, 10], ['VIP', 20, 2], ['Early Bird', 5.5, 3]]);
  assert.equal(tiers[2].saleEndsAt, pricing.earlyBirdDeadline);
  assert.equal(tiers[2].tierType, 'early_bird');
});

test('incomplete pricing cannot silently make a ticket free or drop early-bird fields', () => {
  for (const changes of [{ price: '' }, { price: '1.001' }, { generalQuantity: '0' }, { earlyBirdQuantity: '' }, { earlyBirdDeadline: future }]) {
    assert.throws(() => buildTicketTiers({ ...pricing, ...changes }, future));
  }
});

test('checkout availability blocks unsupported payments while preserving free registration', () => {
  const options = { currencies: ['USD'], free: true, hosted: null };
  checkTicketOptions(buildTicketTiers({ price: '0', generalQuantity: '4' }, future), options);
  const tiers = buildTicketTiers(pricing, future);
  assert.throws(() => checkTicketOptions(tiers, options), /Paid checkout/);
  checkTicketOptions(tiers, { ...options, hosted: 'smilepay_sandbox' });
  assert.throws(() => checkTicketOptions([{ ...tiers[0], currency: 'GBP' }], options), /currency/);
});

test('staggered general and custom releases retain their own UTC sale windows', () => {
  const start = new Date(Date.now() + 600000).toISOString();
  const next = new Date(Date.now() + 1200000).toISOString();
  const [first, second] = buildTicketTiers({ ...pricing, generalSaleStartsAt: start, generalSaleEndsAt: next,
    ticketTiers: [{ ...pricing.ticketTiers[0], saleStartsAt: next }] }, future);
  assert.equal(first.saleStartsAt, start);
  assert.equal(first.saleEndsAt, next);
  assert.equal(second.saleStartsAt, next);
  assert.equal(second.saleEndsAt, undefined);
});

test('releases reject reversed, expired or post-event sales', () => {
  for (const [open, close] of [[future, future], ['', new Date(0).toISOString()], ['', new Date(Date.now() + 86400000).toISOString()]]) {
    assert.throws(() => buildTicketTiers({ ...pricing, generalSaleStartsAt: open, generalSaleEndsAt: close }, future));
  }
});
