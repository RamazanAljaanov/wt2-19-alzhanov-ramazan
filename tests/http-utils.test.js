import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { HttpError, parseQuery, readBody } from '../lib/http-utils.js';

function createRequest(body, contentType = 'application/x-www-form-urlencoded') {
  const request = new PassThrough();
  request.headers = { 'content-type': contentType };
  request.end(body);
  return request;
}

test('parseQuery returns all query values and preserves duplicates', () => {
  assert.deepEqual(
    { ...parseQuery('/api/calculate?grossSalary=100&grossSalary=200') },
    { grossSalary: ['100', '200'] },
  );
});

test('parseQuery reports malformed request targets as a controlled HTTP error', () => {
  assert.throws(
    () => parseQuery('//'),
    (error) => error instanceof HttpError && error.statusCode === 400,
  );
});

test('readBody parses URL-encoded fields and preserves duplicates', async () => {
  const fields = await readBody(createRequest('grossSalary=100&tag=a&tag=b'), 1024);

  assert.deepEqual({ ...fields }, {
    grossSalary: '100',
    tag: ['a', 'b'],
  });
});

test('readBody rejects unsupported content types and oversized bodies', async () => {
  await assert.rejects(
    readBody(createRequest('grossSalary=100', 'application/json'), 1024),
    (error) => error instanceof HttpError && error.statusCode === 415,
  );
  await assert.rejects(
    readBody(createRequest('grossSalary=100'), 5),
    (error) => error instanceof HttpError && error.statusCode === 413,
  );
});
