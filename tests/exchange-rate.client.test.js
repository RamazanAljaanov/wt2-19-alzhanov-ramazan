import test from 'node:test';
import assert from 'node:assert/strict';
import { createExchangeRateClient } from '../services/exchange-rate.client.js';

test('exchange rate client converts amount, caches response, and skips second fetch', async () => {
  let calls = 0;
  let currentTime = 1_000_000;
  const client = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    cacheTtlMs: 10 * 60 * 1000,
    now: () => currentTime,
    log: () => {},
    fetchImpl: async () => {
      calls += 1;
      return new Response(JSON.stringify({
        result: 'success',
        time_last_update_utc: 'Sun, 27 Dec 2026 00:00:00 +0000',
        rates: { EUR: 1, KZT: 520.5, USD: 1.08 },
      }), { status: 200 });
    },
  });

  const first = await client.convertAmount({ from: 'eur', to: 'kzt', amount: '100' });
  assert.equal(calls, 1);
  assert.equal(first.cached, false);
  assert.equal(first.convertedAmount, 52050);
  assert.ok(Object.keys(first).length <= 10);

  currentTime += 5 * 60 * 1000;
  const second = await client.convertAmount({ from: 'EUR', to: 'USD', amount: '50' });
  assert.equal(calls, 1);
  assert.equal(second.cached, true);
  assert.equal(second.convertedAmount, 54);
});

test('exchange rate client validates input before fetch and maps 404, 502, and 504', async () => {
  let calls = 0;
  const badInputClient = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    log: () => {},
    fetchImpl: async () => {
      calls += 1;
      throw new Error('should not be called');
    },
  });
  await assert.rejects(
    () => badInputClient.convertAmount({ from: '12', to: 'KZT', amount: '-5' }),
    (err) => err.statusCode === 400,
  );
  assert.equal(calls, 0);

  const notFoundClient = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    log: () => {},
    fetchImpl: async () => new Response(JSON.stringify({
      result: 'error',
      'error-type': 'unsupported-code',
    }), { status: 200 }),
  });
  await assert.rejects(
    () => notFoundClient.convertAmount({ from: 'ZZZ', to: 'KZT', amount: '10' }),
    (err) => err.statusCode === 404,
  );

  const badStatusClient = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    log: () => {},
    fetchImpl: async () => new Response('upstream error', { status: 503 }),
  });
  await assert.rejects(
    () => badStatusClient.convertAmount({ from: 'EUR', to: 'KZT', amount: '10' }),
    (err) => err.statusCode === 502,
  );

  const badJsonClient = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    log: () => {},
    fetchImpl: async () => new Response('{broken json', { status: 200 }),
  });
  await assert.rejects(
    () => badJsonClient.convertAmount({ from: 'EUR', to: 'KZT', amount: '10' }),
    (err) => err.statusCode === 502,
  );

  const timeoutClient = createExchangeRateClient({
    baseUrl: 'https://fx.test/v6/latest',
    log: () => {},
    fetchImpl: async () => {
      const err = new Error('The operation was aborted due to timeout');
      err.name = 'TimeoutError';
      throw err;
    },
  });
  await assert.rejects(
    () => timeoutClient.convertAmount({ from: 'EUR', to: 'KZT', amount: '10' }),
    (err) => err.statusCode === 504,
  );
});
