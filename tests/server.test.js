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

async function withApp(run, {
  repository,
  logger = () => {},
  errorLogger = () => {},
} = {}) {
  const seed = JSON.parse(
    await readFile(new URL('./fixtures/vacancies.json', import.meta.url), 'utf8'),
  );
  const repo = repository ?? createMemoryRepository(seed);
  const app = createApp({
    repository: repo,
    logger,
    errorLogger,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await run(baseUrl, repo);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function futureDate(days = 30) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function vacancyForm(overrides = {}) {
  return new URLSearchParams({
    title: 'Junior Platform Engineer',
    company: 'Steppe Systems',
    city: 'Almaty',
    employment: 'full-time',
    salaryFrom: '450000',
    salaryTo: '650000',
    remote: 'true',
    deadline: futureDate(),
    ...overrides,
  });
}

test('home, about, calculator, and static assets render with project identity', async () => {
  await withApp(async (baseUrl) => {
    const home = await fetch(baseUrl);
    const homeHtml = await home.text();
    assert.equal(home.status, 200);
    assert.match(homeHtml, /Work that fits/);
    assert.match(homeHtml, /href="\/vacancies"/);
    assert.match(homeHtml, /Ramazan Alzhanov · Student ID: 254721/);

    const about = await fetch(`${baseUrl}/about`);
    const aboutHtml = await about.text();
    assert.equal(about.status, 200);
    assert.match(aboutHtml, /Job Board and Internships/);
    assert.match(aboutHtml, /<dt>Variant<\/dt><dd>19<\/dd>/);
    assert.match(aboutHtml, /Student ID<\/dt><dd>254721<\/dd>/);
    assert.match(aboutHtml, /site-footer[\s\S]*Student ID: 254721/);

    const calculator = await fetch(`${baseUrl}/calculator?grossSalary=100000`);
    const calculatorHtml = await calculator.text();
    assert.equal(calculator.status, 200);
    assert.match(calculatorHtml, /79,?200\.00/);
    assert.match(calculatorHtml, /name="grossSalary"/);
    assert.match(calculatorHtml, /Gross monthly salary/);

    const invalidCalculator = await fetch(`${baseUrl}/calculator?grossSalary=-1`);
    assert.equal(invalidCalculator.status, 400);
    assert.match(await invalidCalculator.text(), /non-negative amount/);

    const stylesheet = await fetch(`${baseUrl}/css/site.css`);
    assert.equal(stylesheet.status, 200);
    assert.match(await stylesheet.text(), /@media \(max-width: 560px\)/);
    const script = await fetch(`${baseUrl}/js/app.js`);
    assert.equal(script.status, 200);
    const scriptText = await script.text();
    assert.match(scriptText, /amountPattern/);
    assert.match(scriptText, /validateSalaryRange/);
  });
});

test('vacancy list keeps filters, sorts results, and rejects invalid query values', async () => {
  await withApp(async (baseUrl) => {
    const filtered = await fetch(
      `${baseUrl}/vacancies?q=analyst&employment=internship&sort=salaryFrom&order=desc`,
    );
    const html = await filtered.text();
    assert.equal(filtered.status, 200);
    assert.match(html, /Data Analyst Intern/);
    assert.match(html, /name="q" type="search" value="analyst"/);
    assert.match(html, /option value="internship" selected/);
    assert.match(html, /option value="salaryFrom" selected/);

    const invalid = await fetch(`${baseUrl}/vacancies?sort=createdAt`);
    assert.equal(invalid.status, 400);
    assert.match(await invalid.text(), /Choose one of:/);

    const newForm = await fetch(`${baseUrl}/vacancies/new`);
    const formHtml = await newForm.text();
    assert.equal(newForm.status, 200);
    assert.match(formHtml, /name="title" type="text" minlength="2" maxlength="120"/);
    assert.match(formHtml, /name="remote"/);
    assert.match(formHtml, /name="deadline" type="date"/);
    const controlIds = [...formHtml.matchAll(/<(?:input|select)\b[^>]*\bid="([^"]+)"/g)]
      .map((match) => match[1]);
    assert.ok(controlIds.length >= 8);
    for (const id of controlIds) {
      assert.match(formHtml, new RegExp(`<label for="${id}">`), id);
    }

    const missing = await fetch(`${baseUrl}/vacancies/missing`);
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /We could not find/);
  });
});

test('HTML CRUD uses shared validation, service rule, loaded records, and 303 redirects', async () => {
  await withApp(async (baseUrl, repository) => {
    const invalid = await fetch(`${baseUrl}/vacancies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: vacancyForm({ salaryFrom: '700000', salaryTo: '500000' }),
    });
    const invalidHtml = await invalid.text();
    assert.equal(invalid.status, 409);
    assert.match(invalidHtml, /The maximum salary must be greater than or equal to the minimum salary\./);
    assert.match(invalidHtml, /Maximum salary must be greater than or equal/);
    assert.match(invalidHtml, /value="700000"/);
    assert.match(invalidHtml, /value="500000"/);

    const created = await fetch(`${baseUrl}/vacancies`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: vacancyForm({ title: '<script>alert(1)</script>' }),
    });
    assert.equal(created.status, 303);
    const createdLocation = created.headers.get('location');
    assert.match(createdLocation, /^\/vacancies\/[0-9a-f-]+\?msg=created$/);
    const details = await fetch(new URL(createdLocation, baseUrl));
    const detailsHtml = await details.text();
    assert.equal(details.status, 200);
    assert.match(detailsHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(detailsHtml, /<script>alert\(1\)<\/script>/);
    assert.match(detailsHtml, /data-confirm="Delete this vacancy/);

    const id = createdLocation.split('/')[2].split('?')[0];
    const edit = await fetch(`${baseUrl}/vacancies/${id}/edit`);
    const editHtml = await edit.text();
    assert.equal(edit.status, 200);
    assert.match(editHtml, /value="&lt;script&gt;alert\(1\)&lt;\/script&gt;"/);

    const invalidUpdate = await fetch(`${baseUrl}/vacancies/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: vacancyForm({ title: 'Updated Role', salaryFrom: '800000', salaryTo: '300000' }),
    });
    const invalidUpdateHtml = await invalidUpdate.text();
    assert.equal(invalidUpdate.status, 409);
    assert.match(invalidUpdateHtml, /value="Updated Role"/);
    assert.match(invalidUpdateHtml, /Maximum salary must be greater than or equal/);

    const updated = await fetch(`${baseUrl}/vacancies/${id}`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: vacancyForm({ title: 'Updated Platform Engineer' }),
    });
    assert.equal(updated.status, 303);
    assert.match(updated.headers.get('location'), new RegExp(`^/vacancies/${id}\\?msg=updated$`));
    const updatedDetails = await fetch(`${baseUrl}${updated.headers.get('location')}`);
    assert.match(await updatedDetails.text(), /Updated Platform Engineer/);

    const deleted = await fetch(`${baseUrl}/vacancies/${id}/delete`, {
      method: 'POST',
      redirect: 'manual',
    });
    assert.equal(deleted.status, 303);
    assert.equal(deleted.headers.get('location'), '/vacancies?msg=deleted');
    const deletedDestination = await fetch(new URL(deleted.headers.get('location'), baseUrl));
    const deletedHtml = await deletedDestination.text();
    assert.equal(deletedDestination.status, 200);
    assert.match(deletedHtml, /Vacancy deleted successfully\./);
    const records = await repository.list();
    assert.equal(records.length, 8);
  });
});

test('invalid request bodies retain entered values and show all validation errors', async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/vacancies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: vacancyForm({
        title: 'x',
        company: '',
        salaryFrom: 'NaN',
        extra: 'unexpected',
      }),
    });
    const html = await response.text();
    assert.equal(response.status, 400);
    assert.match(html, /title must contain at least 2 characters/);
    assert.match(html, /company is required/);
    assert.match(html, /salaryFrom must be a number/);
    assert.match(html, /Unexpected field/);
    assert.match(html, /value="x"/);
  });
});

test('unknown paths render an HTML 404 and 500 API errors are generic and logged', async () => {
  const errors = [];
  await withApp(async (baseUrl) => {
    const notFound = await fetch(`${baseUrl}/missing-page`);
    assert.equal(notFound.status, 404);
    assert.match(await notFound.text(), /404/);
    assert.match(notFound.headers.get('content-type'), /text\/html/);

    const broken = await fetch(`${baseUrl}/api/vacancies`);
    assert.equal(broken.status, 500);
    assert.deepEqual(await broken.json(), {
      error: 'RequestError',
      message: 'Internal server error.',
    });
  }, {
    repository: {
      async list() {
        throw new Error('Database connection lost');
      },
      async findById() {
        return null;
      },
      async insert() {
        throw new Error('Database connection lost');
      },
      async replace() {
        throw new Error('Database connection lost');
      },
      async remove() {
        throw new Error('Database connection lost');
      },
    },
    errorLogger: (error) => errors.push(error),
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Database connection lost/);
});

test('request logger records method, URL, final status, and elapsed time', async () => {
  const lines = [];
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/about`);
    await response.text();
    assert.equal(response.status, 200);
  }, { logger: (line) => lines.push(line) });

  assert.equal(lines.length, 1);
  assert.match(
    lines[0],
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z GET \/about 200 \d+(?:\.\d{1,2})?ms$/,
  );
});
