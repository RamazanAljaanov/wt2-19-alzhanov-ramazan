import test from 'node:test';
import assert from 'node:assert/strict';
import { DomainValidationError } from '../lib/errors.js';
import { createItemsService } from '../services/items.service.js';

function createService(initialItems = []) {
  const items = [...initialItems];
  const repository = {
    list: async () => [...items],
    findById: async (id) => items.find((item) => item.id === id) ?? null,
    insert: async (item) => {
      items.push(item);
      return item;
    },
    replace: async (id, item) => {
      const index = items.findIndex((entry) => entry.id === id);
      if (index < 0) return null;
      items[index] = item;
      return item;
    },
    remove: async (id) => {
      const index = items.findIndex((entry) => entry.id === id);
      if (index < 0) return false;
      items.splice(index, 1);
      return true;
    },
  };
  return { service: createItemsService(repository), items };
}

const records = [
  {
    id: 'later',
    title: 'Senior Engineer',
    company: 'Northstar',
    city: 'Astana',
    employment: 'full-time',
    salaryFrom: 900000,
    salaryTo: 1200000,
    remote: true,
    deadline: '2027-05-01',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'early',
    title: 'Frontend Intern',
    company: 'Steppe Labs',
    city: 'Almaty',
    employment: 'internship',
    salaryFrom: 200000,
    salaryTo: 300000,
    remote: false,
    deadline: '2027-02-01',
    createdAt: '2026-12-02T00:00:00.000Z',
  },
];

test('list filters text and employment and sorts by whitelisted fields', async () => {
  const { service } = createService(records);
  const filtered = await service.list({ q: 'STEPPE', employment: 'internship' });
  const bySalary = await service.list({ sort: 'salaryFrom', order: 'desc' });

  assert.deepEqual(filtered.items.map((item) => item.id), ['early']);
  assert.deepEqual(bySalary.items.map((item) => item.id), ['later', 'early']);
  assert.deepEqual(filtered.filters, {
    q: 'STEPPE',
    employment: 'internship',
    sort: 'deadline',
    order: 'asc',
  });
});

test('list rejects unknown sort keys, orders, filters, and repeated query values', async () => {
  const { service } = createService(records);

  for (const query of [
    { sort: 'createdAt' },
    { order: 'sideways' },
    { employment: 'contract' },
    { sort: ['title', 'city'] },
    { other: 'value' },
  ]) {
    await assert.rejects(service.list(query), DomainValidationError);
  }
});

test('service enforces the salary range rule and preserves creation metadata on update', async () => {
  const { service, items } = createService(records);
  await assert.rejects(
    service.create({ salaryFrom: 500000, salaryTo: 400000 }),
    (error) => error instanceof DomainValidationError
      && error.details.salaryTo === 'Maximum salary must be greater than or equal to minimum salary.',
  );

  const updated = await service.update('early', {
    title: 'Frontend Developer Intern',
    company: 'Steppe Labs',
    city: 'Almaty',
    employment: 'internship',
    salaryFrom: 250000,
    salaryTo: 350000,
    remote: false,
    deadline: '2027-03-01',
  });
  assert.equal(updated.createdAt, records[1].createdAt);
  assert.notEqual(updated.updatedAt, updated.createdAt);
  assert.equal(items.length, 2);
});
