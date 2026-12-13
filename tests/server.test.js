import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAppServer } from '../server.js';

function sendRawRequest(port, requestText) {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    let response = '';
    socket.setEncoding('utf8');
    socket.setTimeout(3000, () => socket.destroy(new Error('Raw HTTP request timed out.')));
    socket.once('connect', () => socket.end(requestText));
    socket.on('data', (chunk) => { response += chunk; });
    socket.once('end', () => resolve(response));
    socket.once('error', reject);
  });
}

async function withServer(run, { initialHistory, logger } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'salary-calculator-'));
  const historyFile = join(directory, 'data', 'history.json');
  if (initialHistory !== undefined) {
    await mkdir(join(directory, 'data'), { recursive: true });
    await writeFile(historyFile, initialHistory, 'utf8');
  }
  const server = createAppServer({ historyFile, logger });
  await server.ready;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    await run(`http://127.0.0.1:${server.address().port}`, historyFile);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await rm(directory, { recursive: true, force: true });
  }
}

test('serves labeled responsive pages, client validation, and creates empty history', async () => {
  await withServer(async (baseUrl, historyFile) => {
    const home = await fetch(baseUrl);
    const html = await home.text();
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type'), /text\/html/);
    assert.match(html, /Job Offer Calculator/);
    assert.match(html, /Compare the take-home pay behind every offer/);
    assert.match(html, /full-time role, part-time job or internship/);
    assert.match(html, /Prepared by:.*Ramazan Alzhanov.*Student ID: 254721/);
    assert.match(html, /action="\/calculate"/);
    assert.match(html, /data-max="10000000"/);
    assert.match(html, /type="number"/);
    assert.match(html, /min="0"/);
    assert.match(html, /max="10000000"/);
    assert.match(html, /step="0\.01"/);
    assert.match(html, /required/);
    assert.doesNotMatch(html, /name="standardDeduction"/);
    assert.doesNotMatch(html, /Calculate again/);

    const style = await fetch(`${baseUrl}/style.css`);
    assert.equal(style.status, 200);
    assert.match(style.headers.get('content-type'), /text\/css/);
    const stylesheet = await style.text();
    assert.match(stylesheet, /@media/);
    assert.match(stylesheet, /\.tax-status--charged\s*\{[^}]*color:\s*#[\da-f]{6}/i);
    assert.match(stylesheet, /\.tax-status--not-charged\s*\{[^}]*color:\s*#[\da-f]{6}/i);

    const clientScript = await fetch(`${baseUrl}/app.js`);
    assert.equal(clientScript.status, 200);
    assert.match(await clientScript.text(), /amountPattern/);

    const about = await fetch(`${baseUrl}/about`);
    const aboutHtml = await about.text();
    assert.equal(about.status, 200);
    assert.match(aboutHtml, /Job Board and Internships/);
    assert.match(aboutHtml, /Variant[\s\S]*19/);
    assert.match(aboutHtml, /Ramazan Alzhanov/);
    assert.match(aboutHtml, /Student ID<\/dt><dd>254721<\/dd>/);
    assert.match(aboutHtml, /site-footer[\s\S]*Prepared by:.*Student ID: 254721/);
    assert.match(aboutHtml, /vacancy listings and applications belong to later assignment layers/i);
    assert.equal(await readFile(historyFile, 'utf8'), '[]\n');
  });
});

test('seed data keeps the owner identity separate from the history record schema', async () => {
  const seed = JSON.parse(await readFile(new URL('../data/seed.json', import.meta.url), 'utf8'));

  assert.deepEqual(seed.owner, {
    fullName: 'Ramazan Alzhanov',
    studentId: '254721',
  });
  assert.deepEqual(Object.keys(seed.record).sort(), ['createdAt', 'id', 'input', 'result']);
});

test('POST /calculate returns HTML and persists the exact history record schema', async () => {
  await withServer(async (baseUrl, historyFile) => {
    const response = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grossSalary: '100000' }),
    });
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(html, /79200\.00/);
    assert.match(html, /value="100000"/);
    assert.match(html, /href="\/">Calculate again/);
    assert.match(html, /href="#history-title">Last 10 calculations/);

    const history = JSON.parse(await readFile(historyFile, 'utf8'));
    assert.equal(history.length, 1);
    assert.deepEqual(Object.keys(history[0]).sort(), ['createdAt', 'id', 'input', 'result']);
    assert.deepEqual(history[0].input, { grossSalary: 100000 });
    assert.equal(history[0].result.standardDeduction, 0);
    assert.equal(history[0].result.netSalary, 79200);
  });
});

test('result badge distinguishes income tax charged from no tax at a zero taxable base', async () => {
  await withServer(async (baseUrl) => {
    const noTaxResponse = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grossSalary: '0' }),
    });
    const noTaxHtml = await noTaxResponse.text();
    assert.equal(noTaxResponse.status, 200);
    assert.match(noTaxHtml, /class="tax-status tax-status--not-charged" role="status">Налог не начислен</);

    const taxedResponse = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grossSalary: '100000' }),
    });
    const taxedHtml = await taxedResponse.text();
    assert.equal(taxedResponse.status, 200);
    assert.match(taxedHtml, /class="tax-status tax-status--charged" role="status">Налог начислен</);
  });
});

test('invalid HTML form input returns all field errors and retains submitted values', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grossSalary: '-20',
        standardDeduction: '25.50',
        extra: 'unexpected',
      }),
    });
    const html = await response.text();

    assert.equal(response.status, 400);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(html, /value="-20"/);
    assert.match(html, /standardDeduction/);
    assert.match(html, /extra/);
    assert.match(html, /Gross monthly salary must be a non-negative amount/);
  });
});

test('rejects form request bodies larger than 10 KiB with 413', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grossSalary=1&padding=${'x'.repeat(10 * 1024)}`,
    });
    assert.equal(response.status, 413);
    assert.match(response.headers.get('content-type'), /text\/html/);
  });
});

test('GET /api/calculate returns the documented success shape', async () => {
  await withServer(async (baseUrl, historyFile) => {
    const response = await fetch(`${baseUrl}/api/calculate?grossSalary=100000`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(payload).sort(), ['calculatedAt', 'input', 'result']);
    assert.deepEqual(payload.input, { grossSalary: 100000 });
    assert.equal(payload.result.netSalary, 79200);
    assert.doesNotThrow(() => new Date(payload.calculatedAt).toISOString());

    const history = JSON.parse(await readFile(historyFile, 'utf8'));
    assert.deepEqual(Object.keys(history[0]).sort(), ['createdAt', 'id', 'input', 'result']);
  });
});

test('concurrent calculations preserve every history entry', async () => {
  await withServer(async (baseUrl) => {
    const grossSalaries = Array.from({ length: 18 }, (_, index) => 50000 + index);
    const responses = await Promise.all(grossSalaries.map((grossSalary) => (
      fetch(`${baseUrl}/api/calculate?grossSalary=${grossSalary}`)
    )));

    assert.ok(responses.every((response) => response.status === 200));

    const historyResponse = await fetch(`${baseUrl}/api/history?limit=100`);
    const history = await historyResponse.json();
    assert.equal(historyResponse.status, 200);
    assert.equal(history.length, grossSalaries.length);
    assert.equal(new Set(history.map((entry) => entry.id)).size, grossSalaries.length);
    assert.deepEqual(
      history.map((entry) => entry.input.grossSalary).sort((a, b) => a - b),
      grossSalaries,
    );
  });
});

test('API calculation returns every validation error in the required error shape', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(
      `${baseUrl}/api/calculate?grossSalary=bad&standardDeduction=500&extra=value`,
    );
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.deepEqual(payload, {
      error: 'ValidationError',
      details: {
        standardDeduction: 'Standard deduction is configured in config.js and must not be submitted.',
        extra: 'Unexpected field.',
        grossSalary: 'Gross monthly salary must be a non-negative amount with up to two decimal places.',
      },
    });
  });
});

test('GET /api/history returns a direct newest-first array and validates its limit', async () => {
  await withServer(async (baseUrl) => {
    for (const grossSalary of ['100', '200', '300']) {
      await fetch(`${baseUrl}/api/calculate?grossSalary=${grossSalary}`);
    }

    const limited = await fetch(`${baseUrl}/api/history?limit=1`);
    const limitedHistory = await limited.json();
    assert.equal(limited.status, 200);
    assert.ok(Array.isArray(limitedHistory));
    assert.equal(limitedHistory[0].input.grossSalary, 300);

    const defaultLimit = await fetch(`${baseUrl}/api/history`);
    assert.equal((await defaultLimit.json()).length, 3);

    const invalid = await fetch(`${baseUrl}/api/history?limit=101`);
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), {
      error: 'ValidationError',
      details: { limit: 'History limit must be an integer from 1 to 100.' },
    });
  });
});

test('HTML shows the newest 10 calculations while API history defaults to 20', async () => {
  await withServer(async (baseUrl) => {
    for (let grossSalary = 100; grossSalary < 125; grossSalary += 1) {
      const response = await fetch(`${baseUrl}/api/calculate?grossSalary=${grossSalary}`);
      assert.equal(response.status, 200);
    }

    const html = await (await fetch(baseUrl)).text();
    assert.equal((html.match(/class="history-item"/g) ?? []).length, 10);
    assert.ok(html.indexOf('Gross 124.00') < html.indexOf('Gross 123.00'));
    assert.match(html, /Gross 115\.00/);
    assert.doesNotMatch(html, /Gross 114\.00/);

    const history = await fetch(`${baseUrl}/api/history`);
    assert.equal(history.status, 200);
    assert.equal((await history.json()).length, 20);
  });
});

test('DELETE /api/history clears history and returns empty 204', async () => {
  await withServer(async (baseUrl) => {
    await fetch(`${baseUrl}/api/calculate?grossSalary=100`);
    const response = await fetch(`${baseUrl}/api/history`, { method: 'DELETE' });
    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');

    const history = await fetch(`${baseUrl}/api/history`);
    assert.deepEqual(await history.json(), []);
  });
});

test('unknown paths use HTML or JSON 404 and known wrong methods return 405 with Allow', async () => {
  await withServer(async (baseUrl) => {
    const htmlMissing = await fetch(`${baseUrl}/not-found`);
    const htmlMissingBody = await htmlMissing.text();
    assert.equal(htmlMissing.status, 404);
    assert.match(htmlMissing.headers.get('content-type'), /text\/html/);
    assert.match(htmlMissingBody, /Job Offer Salary Calculator/);
    assert.match(htmlMissingBody, /Prepared by:.*Ramazan Alzhanov.*Student ID: 254721/);

    const apiMissing = await fetch(`${baseUrl}/api/not-found`);
    assert.equal(apiMissing.status, 404);
    assert.match(apiMissing.headers.get('content-type'), /application\/json/);

    const wrongHtmlMethod = await fetch(`${baseUrl}/calculate`);
    assert.equal(wrongHtmlMethod.status, 405);
    assert.equal(wrongHtmlMethod.headers.get('allow'), 'POST');

    const wrongApiMethod = await fetch(`${baseUrl}/api/history`, { method: 'POST' });
    assert.equal(wrongApiMethod.status, 405);
    assert.equal(wrongApiMethod.headers.get('allow'), 'GET, DELETE');
  });
});

test('corrupt history returns a generic 500 response', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/history`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'Internal server error.' });
  }, { initialHistory: '{invalid json' });
});

test('malformed // request target returns 400 and the server handles the next request', async () => {
  const logLines = [];
  await withServer(async (baseUrl) => {
    const port = Number(new URL(baseUrl).port);
    const rawResponse = await sendRawRequest(
      port,
      'GET // HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
    );

    assert.match(rawResponse, /^HTTP\/1\.1 400 /);
    assert.match(rawResponse, /Content-Type: text\/html; charset=utf-8/i);
    assert.match(rawResponse, /Invalid request target\./);

    const nextResponse = await fetch(baseUrl);
    assert.equal(nextResponse.status, 200);
    assert.match(nextResponse.headers.get('content-type'), /text\/html/);
  }, { logger: (line) => logLines.push(line) });
  assert.equal(logLines.length, 2);
  assert.match(logLines[0], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z GET <invalid-request-target> 400 \d+(?:\.\d{1,2})?ms$/);
  assert.match(logLines[1], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z GET \/ 200 \d+(?:\.\d{1,2})?ms$/);
});

test('logs each completed request as one plain-text line', async () => {
  const logLines = [];
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grossSalary: '100000' }),
    });
    await response.text();
    assert.equal(response.status, 200);
  }, { logger: (line) => logLines.push(line) });

  assert.equal(logLines.length, 1);
  assert.match(
    logLines[0],
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z POST \/calculate 200 \d+(?:\.\d{1,2})?ms$/,
  );
});
