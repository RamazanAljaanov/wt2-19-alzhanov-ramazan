import { performance } from 'node:perf_hooks';
import {
  BadGatewayError,
  DomainValidationError,
  GatewayTimeoutError,
  NotFoundError,
} from '../lib/errors.js';

const DEFAULT_BASE_URL = 'https://open.er-api.com/v6/latest';
const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const CURRENCY_RE = /^[A-Z]{3}$/;
const AMOUNT_RE = /^\d+(?:\.\d+)?$/;

function round(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function validateCurrency(raw, field) {
  if (typeof raw !== 'string') {
    throw new DomainValidationError('Invalid currency query.', {
      [field]: 'Provide a 3-letter ISO currency code (for example, EUR, USD, KZT).',
    });
  }
  const normalized = raw.trim().toUpperCase();
  if (!CURRENCY_RE.test(normalized)) {
    throw new DomainValidationError('Invalid currency query.', {
      [field]: 'Currency code must consist of exactly 3 letters (for example, EUR, USD, KZT).',
    });
  }
  return normalized;
}

function validateAmount(raw) {
  if (raw === undefined) return 1;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      throw new DomainValidationError('Invalid amount query.', {
        amount: 'Amount must be a non-negative number.',
      });
    }
    return raw;
  }
  if (typeof raw !== 'string' || !AMOUNT_RE.test(raw.trim())) {
    throw new DomainValidationError('Invalid amount query.', {
      amount: 'Amount must be a non-negative number.',
    });
  }
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new DomainValidationError('Invalid amount query.', {
      amount: 'Amount must be a non-negative number.',
    });
  }
  return parsed;
}

export function createExchangeRateClient({
  baseUrl = () => process.env.FX_API_BASE_URL || DEFAULT_BASE_URL,
  timeoutMs = () => Number(process.env.FX_API_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
  cacheTtlMs = () => Number(process.env.FX_CACHE_TTL_MS) || DEFAULT_CACHE_TTL_MS,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  log = (msg) => console.log(msg),
} = {}) {
  const cache = new Map();

  function resolveUrl(baseCurrency) {
    const rawBase = typeof baseUrl === 'function' ? baseUrl() : baseUrl;
    const cleaned = String(rawBase ?? '').trim().replace(/\/+$/, '');
    try {
      const parsed = new URL(`${cleaned}/${encodeURIComponent(baseCurrency)}`);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Unsupported protocol');
      }
      return parsed.toString();
    } catch {
      throw new BadGatewayError('External exchange-rate API base URL is invalid.');
    }
  }

  async function fetchRates(baseCurrency) {
    const ttl = typeof cacheTtlMs === 'function' ? cacheTtlMs() : cacheTtlMs;
    const cachedEntry = cache.get(baseCurrency);
    if (cachedEntry && (now() - cachedEntry.fetchedAtMs) < ttl) {
      log(`[fx-cache] HIT ${baseCurrency}`);
      return { data: cachedEntry.data, cached: true };
    }

    const url = resolveUrl(baseCurrency);
    const timeout = typeof timeoutMs === 'function' ? timeoutMs() : timeoutMs;

    let response;
    try {
      response = await fetchImpl(url, {
        signal: AbortSignal.timeout(timeout),
        headers: { Accept: 'application/json' },
      });
    } catch (err) {
      if (
        err?.name === 'TimeoutError'
        || err?.name === 'AbortError'
        || err?.cause?.name === 'TimeoutError'
      ) {
        throw new GatewayTimeoutError('External exchange-rate API timed out.');
      }
      throw new BadGatewayError('Could not reach external exchange-rate API.');
    }

    if (response.status === 404) {
      throw new NotFoundError(`Exchange rates for currency "${baseCurrency}" were not found.`);
    }
    if (!response.ok) {
      throw new BadGatewayError(`External exchange-rate API returned status ${response.status}.`);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new BadGatewayError('External exchange-rate API returned invalid JSON.');
    }

    if (payload?.result === 'error') {
      if (payload['error-type'] === 'unsupported-code') {
        throw new NotFoundError(`Currency "${baseCurrency}" is not supported by the exchange-rate API.`);
      }
      throw new BadGatewayError('External exchange-rate API returned an error response.');
    }

    if (!payload || typeof payload !== 'object' || !payload.rates || typeof payload.rates !== 'object') {
      throw new BadGatewayError('External exchange-rate API returned an unexpected payload.');
    }

    const data = {
      rates: payload.rates,
      ratesUpdatedAt: typeof payload.time_last_update_utc === 'string'
        ? payload.time_last_update_utc
        : null,
      fetchedAt: new Date(now()).toISOString(),
    };

    cache.set(baseCurrency, { data, fetchedAtMs: now() });
    log(`[fx-cache] MISS ${baseCurrency} (stored for ${Math.round(ttl / 1000)}s)`);
    return { data, cached: false };
  }

  return {
    async convertAmount({ from, to, amount } = {}) {
      const startedAt = performance.now();
      const baseCurrency = validateCurrency(from, 'from');
      const targetCurrency = validateCurrency(to, 'to');
      const numericAmount = validateAmount(amount);

      const { data, cached } = await fetchRates(baseCurrency);
      const rate = data.rates[targetCurrency];
      if (typeof rate !== 'number' || !Number.isFinite(rate)) {
        throw new NotFoundError(`Target currency "${targetCurrency}" was not found.`);
      }

      return {
        from: baseCurrency,
        to: targetCurrency,
        rate: round(rate, 4),
        amount: numericAmount,
        convertedAmount: round(numericAmount * rate, 2),
        ratesUpdatedAt: data.ratesUpdatedAt,
        cached,
        fetchedAt: data.fetchedAt,
        elapsedMs: round(performance.now() - startedAt, 2),
      };
    },

    async convertSalaryRange({
      baseCurrency,
      salaryFrom,
      salaryTo,
      targetCurrency,
    }) {
      const startedAt = performance.now();
      const from = validateCurrency(baseCurrency || 'KZT', 'currency');
      const to = targetCurrency
        ? validateCurrency(targetCurrency, 'to')
        : (from === 'KZT' ? 'USD' : 'KZT');

      const { data, cached } = await fetchRates(from);
      const rate = data.rates[to];
      if (typeof rate !== 'number' || !Number.isFinite(rate)) {
        throw new NotFoundError(`Target currency "${to}" was not found.`);
      }

      return {
        baseCurrency: from,
        targetCurrency: to,
        rate: round(rate, 4),
        salaryFromConverted: round(Number(salaryFrom) * rate, 2),
        salaryToConverted: round(Number(salaryTo) * rate, 2),
        ratesUpdatedAt: data.ratesUpdatedAt,
        cached,
        fetchedAt: data.fetchedAt,
        elapsedMs: round(performance.now() - startedAt, 2),
      };
    },
  };
}
