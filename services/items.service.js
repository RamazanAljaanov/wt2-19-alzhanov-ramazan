import { randomUUID } from 'node:crypto';
import { DomainValidationError } from '../lib/errors.js';

export const EMPLOYMENT_TYPES = Object.freeze(['full-time', 'part-time', 'internship']);

export const VACANCY_SCHEMA = Object.freeze({
  title: { type: 'string', required: true, min: 2, max: 120 },
  company: { type: 'string', required: true, min: 2, max: 120 },
  city: { type: 'string', required: true, min: 2, max: 80 },
  employment: { type: 'enum', required: true, values: EMPLOYMENT_TYPES },
  salaryFrom: { type: 'number', required: true, min: 0, max: 999999999 },
  salaryTo: { type: 'number', required: true, min: 0, max: 999999999 },
  remote: { type: 'boolean', required: true },
  deadline: { type: 'date', required: true, future: true },
});

const SORT_FIELDS = Object.freeze([
  'title',
  'company',
  'city',
  'employment',
  'salaryFrom',
  'salaryTo',
  'deadline',
]);
const QUERY_FIELDS = new Set(['q', 'employment', 'sort', 'order']);

function queryValue(query, field, fallback) {
  const value = query[field];
  if (value === undefined) return fallback;
  if (typeof value !== 'string') {
    throw new DomainValidationError('Invalid list query.', {
      [field]: 'Provide exactly one value.',
    });
  }
  return value;
}

function listOptions(query) {
  const errors = Object.create(null);
  for (const field of Object.keys(query)) {
    if (!QUERY_FIELDS.has(field)) errors[field] = 'Unexpected query parameter.';
  }
  const q = queryValue(query, 'q', '').trim();
  const employment = queryValue(query, 'employment', '');
  const sort = queryValue(query, 'sort', 'deadline');
  const order = queryValue(query, 'order', 'asc');

  if (q.length > 120) errors.q = 'Search text must be 120 characters or fewer.';
  if (employment && !EMPLOYMENT_TYPES.includes(employment)) {
    errors.employment = `Choose one of: ${EMPLOYMENT_TYPES.join(', ')}.`;
  }
  if (!SORT_FIELDS.includes(sort)) {
    errors.sort = `Choose one of: ${SORT_FIELDS.join(', ')}.`;
  }
  if (!['asc', 'desc'].includes(order)) {
    errors.order = 'Order must be asc or desc.';
  }
  if (Object.keys(errors).length > 0) {
    throw new DomainValidationError('Invalid list query.', errors);
  }
  return { q, employment, sort, order };
}

function compareValues(left, right) {
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function assertSalaryRange(item) {
  if (item.salaryTo < item.salaryFrom) {
    throw new DomainValidationError(
      'The maximum salary must be greater than or equal to the minimum salary.',
      { salaryTo: 'Maximum salary must be greater than or equal to minimum salary.' },
      409,
    );
  }
}

export function createItemsService(repository) {
  return {
    async list(query = {}) {
      const filters = listOptions(query);
      const searchTerm = filters.q.toLocaleLowerCase();
      const items = (await repository.list())
        .filter((item) => !filters.employment || item.employment === filters.employment)
        .filter((item) => !searchTerm || [
          item.title,
          item.company,
          item.city,
          item.employment,
        ].some((value) => value.toLocaleLowerCase().includes(searchTerm)))
        .sort((left, right) => (
          compareValues(left[filters.sort], right[filters.sort])
          * (filters.order === 'desc' ? -1 : 1)
        ));
      return { items, filters };
    },

    getById(id) {
      return repository.findById(id);
    },

    async create(values) {
      assertSalaryRange(values);
      const now = new Date().toISOString();
      return repository.insert({
        ...values,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      });
    },

    async update(id, values) {
      assertSalaryRange(values);
      const current = await repository.findById(id);
      if (!current) return null;
      return repository.replace(id, {
        ...values,
        id,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      });
    },

    delete(id) {
      return repository.remove(id);
    },
  };
}
