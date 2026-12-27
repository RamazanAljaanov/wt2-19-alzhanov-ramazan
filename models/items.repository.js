import { randomUUID } from 'node:crypto';
import { pool } from '../db/pool.js';

const BASE_SELECT = `
  SELECT
    v.id,
    v.company_id,
    c.name AS company,
    v.title,
    v.slug,
    v.description,
    v.requirements,
    v.city,
    v.country_code,
    v.employment,
    v.work_format,
    v.experience_level,
    v.salary_from,
    v.salary_to,
    v.currency,
    v.salary_period,
    v.is_gross,
    v.remote,
    v.status,
    v.deadline::text AS deadline,
    v.max_applications,
    v.applications_count,
    v.views_count,
    v.source,
    v.external_id,
    v.external_url,
    v.published_at,
    v.created_at,
    v.updated_at
  FROM vacancies v
  JOIN companies c ON c.id = v.company_id
`;

function toIso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toSlugBase(value, fallback) {
  const slug = String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug || fallback;
}

function mapVacancyRow(row) {
  return {
    id: row.id,
    companyId: row.company_id,
    company: row.company,
    title: row.title,
    slug: row.slug,
    description: row.description,
    requirements: row.requirements,
    city: row.city,
    countryCode: row.country_code,
    employment: row.employment,
    workFormat: row.work_format,
    experienceLevel: row.experience_level,
    salaryFrom: row.salary_from,
    salaryTo: row.salary_to,
    currency: row.currency,
    salaryPeriod: row.salary_period,
    isGross: row.is_gross,
    remote: row.remote,
    status: row.status,
    deadline: row.deadline,
    maxApplications: row.max_applications,
    applicationsCount: row.applications_count,
    viewsCount: row.views_count,
    source: row.source,
    externalId: row.external_id,
    externalUrl: row.external_url,
    publishedAt: toIso(row.published_at),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function resolveCompanyId(client, item) {
  if (item.companyId) {
    return item.companyId;
  }

  const name = String(item.company ?? '').trim();
  const existing = await client.query(
    'SELECT id FROM companies WHERE lower(name) = lower($1) LIMIT 1',
    [name],
  );
  if (existing.rows.length > 0) {
    return existing.rows[0].id;
  }

  const slug = `${toSlugBase(name, 'company')}-${randomUUID().slice(0, 8)}`;
  const inserted = await client.query(
    `INSERT INTO companies (name, slug, city)
     VALUES ($1, $2, $3)
     ON CONFLICT (name) DO NOTHING
     RETURNING id`,
    [name, slug, item.city ?? 'Astana'],
  );
  if (inserted.rows.length > 0) {
    return inserted.rows[0].id;
  }

  const retry = await client.query(
    'SELECT id FROM companies WHERE name = $1 LIMIT 1',
    [name],
  );
  return retry.rows[0].id;
}

export function createItemsRepository(dbPool = pool) {
  return {
    async list() {
      const { rows } = await dbPool.query(
        `${BASE_SELECT} ORDER BY v.created_at DESC, v.id ASC`,
      );
      return rows.map(mapVacancyRow);
    },

    async findById(id) {
      const { rows } = await dbPool.query(
        `${BASE_SELECT} WHERE v.id = $1`,
        [id],
      );
      return rows[0] ? mapVacancyRow(rows[0]) : null;
    },

    async insert(item) {
      const client = await dbPool.connect();
      try {
        await client.query('BEGIN');

        const id = item.id ?? randomUUID();
        const companyId = await resolveCompanyId(client, item);
        const remote = Boolean(item.remote);
        const workFormat = remote
          ? 'remote'
          : (item.workFormat === 'hybrid' ? 'hybrid' : 'onsite');
        const status = item.status ?? 'open';
        const slug = `${toSlugBase(item.title, 'vacancy')}-${id.slice(0, 8)}`;
        const publishedAt = item.publishedAt ?? (status === 'open' ? new Date().toISOString() : null);

        await client.query(
          `INSERT INTO vacancies (
            id, company_id, title, slug, description, requirements,
            city, country_code, employment, work_format, experience_level,
            salary_from, salary_to, currency, salary_period, is_gross,
            remote, status, deadline, max_applications, source,
            external_id, external_url, published_at, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11,
            $12, $13, $14, $15, $16,
            $17, $18, $19, $20, $21,
            $22, $23, $24, COALESCE($25::timestamptz, now()), COALESCE($26::timestamptz, now())
          )`,
          [
            id,
            companyId,
            item.title,
            slug,
            item.description ?? null,
            item.requirements ?? null,
            item.city,
            item.countryCode ?? 'KZ',
            item.employment,
            workFormat,
            item.experienceLevel ?? 'junior',
            item.salaryFrom,
            item.salaryTo,
            item.currency ?? 'KZT',
            item.salaryPeriod ?? 'month',
            item.isGross ?? true,
            remote,
            status,
            item.deadline,
            item.maxApplications ?? 50,
            item.source ?? 'manual',
            item.externalId ?? null,
            item.externalUrl ?? null,
            publishedAt,
            item.createdAt ?? null,
            item.updatedAt ?? null,
          ],
        );

        const { rows } = await client.query(`${BASE_SELECT} WHERE v.id = $1`, [id]);
        await client.query('COMMIT');
        return mapVacancyRow(rows[0]);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async replace(id, item) {
      const client = await dbPool.connect();
      try {
        await client.query('BEGIN');

        const currentResult = await client.query(
          `SELECT
             company_id, title, slug, description, requirements, country_code,
             experience_level, currency, salary_period, is_gross,
             work_format, status, max_applications
           FROM vacancies
           WHERE id = $1
           FOR UPDATE`,
          [id],
        );
        if (currentResult.rows.length === 0) {
          await client.query('ROLLBACK');
          return null;
        }

        const existing = currentResult.rows[0];
        const companyId = (item.companyId || item.company)
          ? await resolveCompanyId(client, item)
          : existing.company_id;
        const remote = Boolean(item.remote);
        const workFormat = remote
          ? 'remote'
          : (item.workFormat && item.workFormat !== 'remote'
            ? item.workFormat
            : (existing.work_format !== 'remote' ? existing.work_format : 'onsite'));
        const slug = item.title === existing.title
          ? existing.slug
          : `${toSlugBase(item.title, 'vacancy')}-${id.slice(0, 8)}`;

        await client.query(
          `UPDATE vacancies
          SET company_id = $1,
          title = $2,
          slug = $3,
          description = $4,
          requirements = $5,
          city = $6,
          country_code = $7,
          employment = $8,
          work_format = $9,
          experience_level = $10,
          salary_from = $11,
          salary_to = $12,
          currency = $13,
          salary_period = $14,
          is_gross = $15,
          remote = $16,
          status = $17,
          deadline = $18,
          max_applications = $19,
          updated_at = now()
          WHERE id = $20`,
          [
            companyId,
            item.title,
            slug,
            item.description ?? existing.description,
            item.requirements ?? existing.requirements,
            item.city,
            item.countryCode ?? existing.country_code,
            item.employment,
            workFormat,
            item.experienceLevel ?? existing.experience_level,
            item.salaryFrom,
            item.salaryTo,
            item.currency ?? existing.currency,
            item.salaryPeriod ?? existing.salary_period,
            item.isGross ?? existing.is_gross,
            remote,
            item.status ?? existing.status,
            item.deadline,
            item.maxApplications ?? existing.max_applications,
            id,
          ],
        );

        const { rows } = await client.query(`${BASE_SELECT} WHERE v.id = $1`, [id]);
        await client.query('COMMIT');
        return mapVacancyRow(rows[0]);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async remove(id) {
      const { rowCount } = await dbPool.query(
        'DELETE FROM vacancies WHERE id = $1',
        [id],
      );
      return rowCount > 0;
    },
  };
}

