import test from 'node:test';
import assert from 'node:assert/strict';
import { createItemsRepository } from '../models/items.repository.js';

function createDbRow(overrides = {}) {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    company_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    company: 'Example Co',
    title: 'Backend Developer',
    slug: 'backend-developer-11111111',
    description: null,
    requirements: null,
    city: 'Almaty',
    country_code: 'KZ',
    employment: 'full-time',
    work_format: 'onsite',
    experience_level: 'junior',
    salary_from: 100000,
    salary_to: 200000,
    currency: 'KZT',
    salary_period: 'month',
    is_gross: true,
    remote: false,
    status: 'open',
    deadline: '2027-01-01',
    max_applications: 50,
    applications_count: 0,
    views_count: 0,
    source: 'manual',
    external_id: null,
    external_url: null,
    published_at: new Date('2026-12-01T00:00:00.000Z'),
    created_at: new Date('2026-12-01T00:00:00.000Z'),
    updated_at: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function createFakePool(initialRows = []) {
  const companies = new Map();
  const vacancies = new Map();
  for (const row of initialRows) {
    companies.set(row.company_id, { id: row.company_id, name: row.company });
    vacancies.set(row.id, { ...row });
  }

  const queries = [];
  let connectCount = 0;
  let releasedCount = 0;
  let failOnVacancyInsert = false;

  async function runQuery(text, params = []) {
    const sql = text.replace(/\s+/g, ' ').trim();
    queries.push({ sql, params });

    if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
      return { rows: [], rowCount: 0 };
    }
    if (sql.startsWith('SELECT id FROM companies WHERE lower(name) = lower($1)')) {
      const target = String(params[0]).toLowerCase();
      const found = [...companies.values()].find((c) => c.name.toLowerCase() === target);
      return { rows: found ? [{ id: found.id }] : [], rowCount: found ? 1 : 0 };
    }
    if (sql.startsWith('INSERT INTO companies')) {
      const id = `comp-${companies.size + 1}`;
      companies.set(id, { id, name: params[0] });
      return { rows: [{ id }], rowCount: 1 };
    }
    if (sql.startsWith('SELECT id FROM companies WHERE name = $1')) {
      const found = [...companies.values()].find((c) => c.name === params[0]);
      return { rows: found ? [{ id: found.id }] : [], rowCount: found ? 1 : 0 };
    }
    if (sql.startsWith('INSERT INTO vacancies')) {
      if (failOnVacancyInsert) {
        throw new Error('simulated constraint failure');
      }
      const company = companies.get(params[1]);
      const row = createDbRow({
        id: params[0],
        company_id: params[1],
        company: company?.name ?? 'Unknown',
        title: params[2],
        slug: params[3],
        description: params[4],
        requirements: params[5],
        city: params[6],
        country_code: params[7],
        employment: params[8],
        work_format: params[9],
        experience_level: params[10],
        salary_from: params[11],
        salary_to: params[12],
        currency: params[13],
        salary_period: params[14],
        is_gross: params[15],
        remote: params[16],
        status: params[17],
        deadline: params[18],
        max_applications: params[19],
        source: params[20],
        external_id: params[21],
        external_url: params[22],
        published_at: params[23] ? new Date(params[23]) : null,
        created_at: new Date(params[24] ?? '2026-12-01T00:00:00.000Z'),
        updated_at: new Date(params[25] ?? '2026-12-01T00:00:00.000Z'),
      });
      vacancies.set(row.id, row);
      return { rows: [], rowCount: 1 };
    }
    if (sql.includes('FROM vacancies WHERE id = $1 FOR UPDATE')) {
      const found = vacancies.get(params[0]);
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }
    if (sql.startsWith('UPDATE vacancies SET')) {
      const id = params[19];
      const existing = vacancies.get(id);
      if (!existing) return { rows: [], rowCount: 0 };
      const company = companies.get(params[0]);
      vacancies.set(id, {
        ...existing,
        company_id: params[0],
        company: company?.name ?? existing.company,
        title: params[1],
        slug: params[2],
        description: params[3],
        requirements: params[4],
        city: params[5],
        country_code: params[6],
        employment: params[7],
        work_format: params[8],
        experience_level: params[9],
        salary_from: params[10],
        salary_to: params[11],
        currency: params[12],
        salary_period: params[13],
        is_gross: params[14],
        remote: params[15],
        status: params[16],
        deadline: params[17],
        max_applications: params[18],
        updated_at: new Date('2026-12-02T00:00:00.000Z'),
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('DELETE FROM vacancies WHERE id = $1')) {
      const existed = vacancies.delete(params[0]);
      return { rows: [], rowCount: existed ? 1 : 0 };
    }
    if (sql.includes('FROM vacancies v JOIN companies c ON c.id = v.company_id WHERE v.id = $1')) {
      const found = vacancies.get(params[0]);
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }
    if (sql.includes('FROM vacancies v JOIN companies c ON c.id = v.company_id')) {
      return { rows: [...vacancies.values()], rowCount: vacancies.size };
    }

    throw new Error(`Unexpected SQL in fake pool: ${sql}`);
  }

  return {
    queries,
    get stats() {
      return { connectCount, releasedCount };
    },
    setFailOnInsert(value) {
      failOnVacancyInsert = value;
    },
    query: runQuery,
    async connect() {
      connectCount += 1;
      return {
        query: runQuery,
        release() {
          releasedCount += 1;
        },
      };
    },
  };
}

function vacancyInput(id, overrides = {}) {
  return {
    id,
    title: `Role ${id}`,
    company: 'Example Co',
    city: 'Almaty',
    employment: 'full-time',
    salaryFrom: 100000,
    salaryTo: 200000,
    remote: false,
    deadline: '2027-01-01',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('repository maps SQL rows and uses parameterized queries for inserts', async () => {
  const fakePool = createFakePool();
  const repository = createItemsRepository(fakePool);

  const inserted = await repository.insert(vacancyInput('existing', { title: "O'Brien's Role" }));
  assert.equal(inserted.id, 'existing');
  assert.equal(inserted.title, "O'Brien's Role");
  assert.equal(inserted.company, 'Example Co');
  assert.equal(inserted.salaryFrom, 100000);
  assert.equal(inserted.deadline, '2027-01-01');
  assert.equal(inserted.workFormat, 'onsite');
  assert.equal(inserted.createdAt, '2026-12-01T00:00:00.000Z');
  assert.equal(typeof inserted.publishedAt, 'string');

  const insertQuery = fakePool.queries.find((q) => q.sql.startsWith('INSERT INTO vacancies'));
  assert.ok(insertQuery);
  assert.ok(!insertQuery.sql.includes("O'Brien"));
  assert.equal(insertQuery.params[2], "O'Brien's Role");
  assert.ok(fakePool.queries.some((q) => q.sql === 'BEGIN'));
  assert.ok(fakePool.queries.some((q) => q.sql === 'COMMIT'));
  assert.deepEqual(fakePool.stats, { connectCount: 1, releasedCount: 1 });
  assert.deepEqual(await repository.list(), [inserted]);
});

test('repository rolls back transaction and releases client when insert fails', async () => {
  const fakePool = createFakePool();
  fakePool.setFailOnInsert(true);
  const repository = createItemsRepository(fakePool);

  await assert.rejects(
    () => repository.insert(vacancyInput('bad')),
    /simulated constraint failure/,
  );

  assert.ok(fakePool.queries.some((q) => q.sql === 'ROLLBACK'));
  assert.ok(!fakePool.queries.some((q) => q.sql === 'COMMIT'));
  assert.deepEqual(fakePool.stats, { connectCount: 1, releasedCount: 1 });
  assert.deepEqual(await repository.list(), []);
});

test('repository replaces and removes by id using FOR UPDATE without changing missing records', async () => {
  const fakePool = createFakePool();
  const repository = createItemsRepository(fakePool);

  await repository.insert(vacancyInput('existing'));
  assert.equal((await repository.findById('existing')).title, 'Role existing');
  assert.equal(await repository.findById('missing'), null);

  const updated = await repository.replace(
    'existing',
    vacancyInput('existing', { title: 'Updated role', remote: true }),
  );
  assert.equal(updated.title, 'Updated role');
  assert.equal(updated.remote, true);
  assert.equal(updated.workFormat, 'remote');
  assert.ok(fakePool.queries.some((q) => q.sql.includes('FOR UPDATE')));

  assert.equal(await repository.replace('missing', vacancyInput('missing')), null);
  assert.equal(await repository.remove('existing'), true);
  assert.equal(await repository.remove('missing'), false);
  assert.deepEqual(await repository.list(), []);
  assert.equal(fakePool.stats.connectCount, fakePool.stats.releasedCount);
});
