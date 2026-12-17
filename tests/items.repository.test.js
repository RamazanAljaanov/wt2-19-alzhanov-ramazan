import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createItemsRepository } from '../models/items.repository.js';

async function withRepository(run) {
  const directory = await mkdtemp(join(tmpdir(), 'vacancy-repository-'));
  const filePath = join(directory, 'vacancies.json');
  await writeFile(filePath, '[]\n', 'utf8');
  try {
    await run(createItemsRepository(filePath), filePath);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function vacancy(id) {
  return {
    id,
    title: `Role ${id}`,
    company: 'Example Co',
    city: 'Almaty',
    employment: 'full-time',
    salaryFrom: 100,
    salaryTo: 200,
    remote: false,
    deadline: '2027-01-01',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

test('repository serializes concurrent inserts and persists JSON records', async () => {
  await withRepository(async (repository, filePath) => {
    await Promise.all(Array.from({ length: 12 }, (_, index) => (
      repository.insert(vacancy(String(index)))
    )));

    const records = await repository.list();
    assert.equal(records.length, 12);
    assert.deepEqual(JSON.parse(await readFile(filePath, 'utf8')), records);
  });
});

test('repository replaces and removes by id without changing missing records', async () => {
  await withRepository(async (repository) => {
    await repository.insert(vacancy('existing'));
    const replacement = { ...vacancy('existing'), title: 'Updated role' };

    assert.deepEqual(await repository.findById('existing'), vacancy('existing'));
    assert.deepEqual(await repository.replace('existing', replacement), replacement);
    assert.equal(await repository.replace('missing', vacancy('missing')), null);
    assert.equal(await repository.remove('existing'), true);
    assert.equal(await repository.remove('missing'), false);
    assert.deepEqual(await repository.list(), []);
  });
});
