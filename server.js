import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_CONFIG } from './config.js';
import { calculateSalary } from './lib/calculator.js';
import {
  escapeHtml,
  HttpError,
  parseQuery,
  parseRequestUrl,
  readBody,
  sendHtml,
  sendJson,
} from './lib/http-utils.js';
import { createHistoryStorage } from './lib/storage.js';
import { validateCalculationInput, validateHistoryLimit } from './lib/validate.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(ROOT, 'public');
const HISTORY_FILE = join(ROOT, 'data', 'history.json');
const HTML_HISTORY_LIMIT = 10;
const KNOWN_ROUTES = new Map([
  ['/', ['GET']],
  ['/style.css', ['GET']],
  ['/app.js', ['GET']],
  ['/calculate', ['POST']],
  ['/api/calculate', ['GET']],
  ['/api/history', ['GET', 'DELETE']],
  ['/about', ['GET']],
]);

const ERROR_PAGE = (message) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Request error · ${APP_CONFIG.appName}</title>
    <link rel="stylesheet" href="/style.css">
  </head>
  <body>
    <main class="page-shell">
      <section class="calculator-card">
        <p class="eyebrow">${APP_CONFIG.appName}</p>
        <h1>Request error</h1>
        <p role="alert">${escapeHtml(message)}</p>
        <a href="/">Return to calculator</a>
      </section>
    </main>
    <footer class="site-footer">
      <span>Prepared by: <strong>Ramazan Alzhanov · Student ID: 254721</strong></span>
      <span><a href="/">Back to calculator</a></span>
    </footer>
  </body>
</html>`;

function replaceToken(template, token, value) {
  return template.replaceAll(token, () => String(value));
}

function formatAmount(value) {
  return Number(value).toFixed(2);
}

function renderResult(result) {
  if (!result) return '';
  const taxStatus = result.incomeTax > 0
    ? { label: 'Налог начислен', className: 'tax-status--charged' }
    : { label: 'Налог не начислен', className: 'tax-status--not-charged' };
  return `<section class="result-panel" aria-labelledby="result-title">
    <div class="result-topline">
      <h2 id="result-title">Your estimated take-home pay</h2>
      <span class="result-period">PER MONTH</span>
    </div>
    <p class="tax-status ${taxStatus.className}" role="status">${taxStatus.label}</p>
    <p class="net-salary">${formatAmount(result.netSalary)}</p>
    <div class="breakdown">
      <div class="breakdown-row"><span>Gross salary</span><strong>${formatAmount(result.grossSalary)}</strong></div>
      <div class="breakdown-row"><span>Pension (${APP_CONFIG.pensionRate}%)</span><strong>−${formatAmount(result.pension)}</strong></div>
      <div class="breakdown-row"><span>Medical insurance (${APP_CONFIG.medicalInsuranceRate}%)</span><strong>−${formatAmount(result.medicalInsurance)}</strong></div>
      <div class="breakdown-row"><span>Standard deduction</span><strong>${formatAmount(result.standardDeduction)}</strong></div>
      <div class="breakdown-row"><span>Income tax (${APP_CONFIG.incomeTaxRate}%)</span><strong>−${formatAmount(result.incomeTax)}</strong></div>
      <div class="breakdown-row taxable-row"><span>Taxable income</span><strong>${formatAmount(result.taxableIncome)}</strong></div>
    </div>
    <nav class="result-actions" aria-label="Calculation actions">
      <a href="/">Calculate again</a>
      <a href="#history-title">Last 10 calculations</a>
    </nav>
  </section>`;
}

function renderHistory(entries) {
  if (entries.length === 0) {
    return '<p class="empty-state">Your recent calculations will appear here.</p>';
  }

  return entries.map((entry) => `<article class="history-item">
    <div>
      <p class="history-item-main">Gross ${formatAmount(entry.input.grossSalary)}</p>
      <p class="history-item-time">${escapeHtml(new Date(entry.createdAt).toLocaleString())}</p>
    </div>
    <strong class="history-item-net">${formatAmount(entry.result.netSalary)}</strong>
  </article>`).join('');
}

function renderFieldErrors(errors) {
  const entries = Object.entries(errors ?? {});
  if (entries.length === 0) return '';
  return `<div class="form-errors" role="alert" aria-live="polite">
    <p>Please correct the following:</p>
    <ul>${entries.map(([field, message]) => `<li><strong>${escapeHtml(field)}</strong>: ${escapeHtml(message)}</li>`).join('')}</ul>
  </div>`;
}

async function renderHome({ input, result, errors, entries }) {
  let html = await readFile(join(PUBLIC_DIR, 'index.html'), 'utf8');
  const substitutions = {
    '{{GROSS_SALARY}}': escapeHtml(input.grossSalary ?? ''),
    '{{STANDARD_DEDUCTION}}': formatAmount(APP_CONFIG.standardDeduction),
    '{{MAX_AMOUNT}}': APP_CONFIG.maxAmount,
    '{{MESSAGE}}': renderFieldErrors(errors),
    '{{RESULT}}': renderResult(result),
    '{{HISTORY}}': renderHistory(entries),
    '{{HISTORY_COUNT}}': `${entries.length} shown`,
  };
  for (const [token, value] of Object.entries(substitutions)) {
    html = replaceToken(html, token, value);
  }
  return html;
}

function requestPath(request) {
  try {
    return parseRequestUrl(request.url).pathname;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Invalid request target.');
  }
}

function safeRequestPath(request) {
  try {
    return requestPath(request);
  } catch {
    return '<invalid-request-target>';
  }
}

function logRequest(request, response, startedAt, logger) {
  response.on('finish', () => {
    const timestamp = new Date().toISOString();
    const durationMs = Number((Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2));
    logger(`${timestamp} ${request.method} ${safeRequestPath(request)} ${response.statusCode} ${durationMs}ms`);
  });
}

function setSecurityHeaders(response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
}

function errorResponse(response, path, statusCode, message) {
  if (path === '/api' || path.startsWith('/api/')) {
    sendJson(response, statusCode, { error: message });
    return;
  }
  sendHtml(response, statusCode, ERROR_PAGE(message));
}

export function createAppServer({
  historyFile = HISTORY_FILE,
  logger = (line) => console.log(line),
} = {}) {
  const history = createHistoryStorage(historyFile);
  const server = createServer(async (request, response) => {
    const startedAt = process.hrtime.bigint();
    setSecurityHeaders(response);
    logRequest(request, response, startedAt, logger);

    let path;
    let formInput = { grossSalary: '' };

    try {
      path = requestPath(request);
      if (!KNOWN_ROUTES.has(path)) {
        errorResponse(response, path, 404, 'Not found.');
        return;
      }

      const allowedMethods = KNOWN_ROUTES.get(path);
      if (!allowedMethods.includes(request.method)) {
        response.setHeader('Allow', allowedMethods.join(', '));
        errorResponse(response, path, 405, 'Method not allowed.');
        return;
      }

      if (path === '/' && request.method === 'GET') {
        const entries = await history.list(HTML_HISTORY_LIMIT);
        sendHtml(response, 200, await renderHome({ input: formInput, entries }));
        return;
      }

      if (path === '/style.css' && request.method === 'GET') {
        response.writeHead(200, {
          'Content-Type': 'text/css; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
        response.end(await readFile(join(PUBLIC_DIR, 'style.css')));
        return;
      }

      if (path === '/app.js' && request.method === 'GET') {
        response.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
        response.end(await readFile(join(PUBLIC_DIR, 'app.js')));
        return;
      }

      if (path === '/about' && request.method === 'GET') {
        sendHtml(response, 200, await readFile(join(PUBLIC_DIR, 'about.html'), 'utf8'));
        return;
      }

      if (path === '/calculate' && request.method === 'POST') {
        const fields = await readBody(request, APP_CONFIG.maxRequestBytes);
        formInput = {
          grossSalary: Array.isArray(fields.grossSalary)
            ? fields.grossSalary[0] ?? ''
            : fields.grossSalary ?? '',
        };
        const validation = validateCalculationInput(fields);
        if (!validation.ok) {
          const entries = await history.list(HTML_HISTORY_LIMIT);
          sendHtml(response, 400, await renderHome({ input: formInput, errors: validation.errors, entries }));
          return;
        }

        const input = validation.values;
        const result = calculateSalary(input);
        const calculatedAt = new Date().toISOString();
        await history.add({
          id: randomUUID(),
          input,
          result,
          createdAt: calculatedAt,
        });
        const entries = await history.list(HTML_HISTORY_LIMIT);
        sendHtml(response, 200, await renderHome({ input: formInput, result, entries }));
        return;
      }

      if (path === '/api/calculate' && request.method === 'GET') {
        const fields = parseQuery(request.url);
        const validation = validateCalculationInput(fields);
        if (!validation.ok) {
          sendJson(response, 400, { error: 'ValidationError', details: validation.errors });
          return;
        }

        const input = validation.values;
        const result = calculateSalary(input);
        const calculatedAt = new Date().toISOString();
        await history.add({
          id: randomUUID(),
          input,
          result,
          createdAt: calculatedAt,
        });
        sendJson(response, 200, { input, result, calculatedAt });
        return;
      }

      if (path === '/api/history' && request.method === 'GET') {
        const fields = parseQuery(request.url);
        const validation = validateHistoryLimit(fields);
        if (!validation.ok) {
          sendJson(response, 400, { error: 'ValidationError', details: validation.errors });
          return;
        }
        sendJson(response, 200, await history.list(validation.values.limit));
        return;
      }

      if (path === '/api/history' && request.method === 'DELETE') {
        await history.clear();
        response.writeHead(204);
        response.end();
      }
    } catch (error) {
      if (response.headersSent) {
        response.destroy(error);
        return;
      }

      const statusCode = error.statusCode ?? 500;
      const publicMessage = statusCode >= 500 ? 'Internal server error.' : error.message;
      if (request.method === 'POST' && path === '/calculate' && statusCode < 500) {
        try {
          const entries = await history.list(HTML_HISTORY_LIMIT);
          sendHtml(response, statusCode, await renderHome({
            input: formInput,
            errors: { form: publicMessage },
            entries,
          }));
        } catch (storageError) {
          errorResponse(response, path, 500, 'Internal server error.');
        }
      } else {
        errorResponse(response, path ?? safeRequestPath(request), statusCode, publicMessage);
      }
    }
  });

  server.ready = history.initialize();
  return server;
}

const isMainModule = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError('PORT must be an integer between 0 and 65535.');
  }
  const server = createAppServer();
  server.ready.then(() => server.listen(port));
}
