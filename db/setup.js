import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Create a .env file from .env.example.');
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

    console.log('Applying db/schema.sql...');
    await client.query(schemaSql);

    console.log('Applying db/seed.sql...');
    await client.query(seedSql);

    const { rows } = await client.query(`
      SELECT
        (SELECT count(*)::int FROM companies) AS companies,
        (SELECT count(*)::int FROM vacancies) AS vacancies,
        (SELECT count(*)::int FROM skills) AS skills,
        (SELECT count(*)::int FROM vacancy_skills) AS vacancy_skills,
        (SELECT count(*)::int FROM applications) AS applications,
        (SELECT count(*)::int FROM application_status_history) AS status_history
    `);

    console.log('Database setup complete:', rows[0]);
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
