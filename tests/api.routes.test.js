import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createApp } from '../app.js';

function createMemoryRepository(seedItems = []) {
  const records = seedItems.map((item) => ({ ...item }));
  return {
    async list() {
      return records.map((item) => ({ ...item }));
    },
    async findById(id) {
      const found = records.find((item) => item.id === id);
      return found ? { ...found } : null;
    },
    async insert(item) {
      const copy = { ...item };
      records.push(copy);
      return { ...copy };
    },
    async replace(id, item) {
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) return null;
      const copy = { ...item };
      records[index] = copy;
      return { ...copy };
    },
    async remove(id) {
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) return false;
      records.splice(index, 1);
      return true;
    },
  };
}

async function withApp(run) {
  const seed = JSON.parse(
    await readFile(new URL('./fixtures/vacancies.json', import.meta.url), 'utf8'),
  );
  const app = createApp({
    repository: createMemoryRepository(seed),
    logger: () => {},
    errorLogger: () => {},
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('GET /api/vacancies returns an array with search, employment filter, and sort', async () => {
  await withApp(async (baseUrl) => {
    const allResponse = await fetch(`${baseUrl}/api/vacancies`);
    const all = await allResponse.json();
    assert.equal(allResponse.status, 200);
    assert.equal(all.length, 8);

    const filteredResponse = await fetch(
      `${baseUrl}/api/vacancies?q=analyst&employment=internship&sort=salaryFrom&order=desc`,
    );
    const filtered = await filteredResponse.json();
    assert.equal(filteredResponse.status, 200);
    assert.deepEqual(filtered.map((item) => item.title), ['Data Analyst Intern']);

    const sortedResponse = await fetch(
      `${baseUrl}/api/vacancies?sort=salaryFrom&order=desc`,
    );
    const sorted = await sortedResponse.json();
    assert.ok(sorted[0].salaryFrom >= sorted[1].salaryFrom);
  });
});

test('API list rejects unsupported filters, sort keys, orders, and repeated values', async () => {
  await withApp(async (baseUrl) => {
    for (const query of [
      '?sort=createdAt',
      '?order=sideways',
      '?employment=contract',
      '?sort=title&sort=city',
      '?msg=deleted',
    ]) {
      const response = await fetch(`${baseUrl}/api/vacancies${query}`);
      const payload = await response.json();
      assert.equal(response.status, 400, query);
      assert.equal(typeof payload.message, 'string', query);
    }
  });
});

test('GET /api/vacancies/:id returns a vacancy or the required NotFound JSON', async () => {
  await withApp(async (baseUrl) => {
    const found = await fetch(`${baseUrl}/api/vacancies/1f53b544-e54c-4a56-9d8e-6cc971c0e801`);
    const vacancy = await found.json();
    assert.equal(found.status, 200);
    assert.equal(vacancy.company, 'Steppe Digital');

    const missing = await fetch(`${baseUrl}/api/vacancies/missing`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), {
      error: 'NotFound',
      message: 'The requested vacancy was not found.',
    });
  });
});

test('GET /api/calculate preserves A1 output and validation error shapes', async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/calculate?grossSalary=100000`);
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(payload.input, { grossSalary: 100000 });
    assert.equal(payload.result.netSalary, 79200);

    const invalid = await fetch(`${baseUrl}/api/calculate?grossSalary=not-a-number`);
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error, 'ValidationError');
  });
});

test('unknown API paths return JSON NotFound responses', async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('content-type').split(';')[0], 'application/json');
    assert.deepEqual(await response.json(), {
      error: 'NotFound',
      message: 'The requested page was not found.',
    });
  });
});

