import test from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../middlewares/validate.js';

function run(schema, body) {
  const req = { body };
  let receivedError;
  let continued = false;
  validate(schema)(req, {}, (error) => {
    receivedError = error;
    continued = !error;
  });
  return { req, error: receivedError, continued };
}

const schema = {
  title: { type: 'string', required: true, min: 2, max: 8 },
  salary: { type: 'number', required: true, min: 0, max: 100 },
  rank: { type: 'integer', required: true, min: 1, max: 5 },
  deadline: { type: 'date', required: true },
  employment: { type: 'enum', required: true, values: ['full-time', 'internship'] },
  remote: { type: 'boolean', required: true },
};

test('validator converts valid values and accepts false as a required boolean', () => {
  const result = run(schema, {
    title: ' Engineer ',
    salary: '42.5',
    rank: '3',
    deadline: '2027-01-30',
    employment: 'internship',
    remote: 'false',
  });

  assert.equal(result.continued, true);
  assert.deepEqual(result.req.validatedData, {
    title: 'Engineer',
    salary: 42.5,
    rank: 3,
    deadline: '2027-01-30',
    employment: 'internship',
    remote: false,
  });
});

test('validator collects missing, malformed, out-of-range, and unexpected field errors', () => {
  const result = run(schema, {
    title: 'x',
    salary: 'NaN',
    rank: '2.5',
    deadline: '2027-02-30',
    employment: 'contract',
    remote: 'yes',
    extra: 'unexpected',
  });

  assert.equal(result.continued, false);
  assert.equal(result.error.statusCode, 400);
  assert.deepEqual({ ...result.error.details }, {
    extra: 'Unexpected field.',
    title: 'title must contain at least 2 characters.',
    salary: 'salary must be a number.',
    rank: 'rank must be an integer.',
    deadline: 'deadline must be a valid date in YYYY-MM-DD format.',
    employment: 'employment must be one of: full-time, internship.',
    remote: 'remote must be true or false.',
  });
});

test('validator rejects past dates for future-only fields', () => {
  const result = run({ deadline: { type: 'date', required: true, future: true } }, {
    deadline: '2000-01-01',
  });

  assert.equal(result.error.statusCode, 400);
  assert.equal(result.error.details.deadline, 'deadline must be a future date.');
});
