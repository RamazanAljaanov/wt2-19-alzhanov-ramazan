import { randomUUID } from 'node:crypto';
import { pool } from '../db/pool.js';

function toIso(value) {
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : String(value);
}

function toSlug(name, id) {
    const base = String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
    return `${base || 'company'}-${id.slice(0, 8)}`;
}

function mapCompanyRow(row) {
    return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    industry: row.industry,
    companySize: row.company_size,
    city: row.city,
    countryCode: row.country_code,
    website: row.website,
    contactEmail: row.contact_email,
    description: row.description,
    logoUrl: row.logo_url,
    isVerified: row.is_verified,
    vacanciesCount: row.vacancies_count ?? 0,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const BASE_SELECT = `
  SELECT
    c.*,
    COUNT(v.id)::int AS vacancies_count
  FROM companies c
  LEFT JOIN vacancies v ON v.company_id = c.id
`;

export function createCompaniesRepository(dbPool = pool) {
  return {
    async list({ q, city } = {}) {
      const conditions = [];
      const params = [];

      if (q) {
        params.push(`%${q}%`);
        conditions.push(`(c.name ILIKE $${params.length} OR c.industry ILIKE $${params.length})`);
      }
      if (city) {
        params.push(city);
        conditions.push(`lower(c.city) = lower($${params.length})`);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const { rows } = await dbPool.query(
        `${BASE_SELECT} ${where} GROUP BY c.id ORDER BY c.name ASC`,
        params,
      );
      return rows.map(mapCompanyRow);
    },

    async findById(id) {
      const { rows } = await dbPool.query(
        `${BASE_SELECT} WHERE c.id = $1 GROUP BY c.id`,
        [id],
      );
      return rows[0] ? mapCompanyRow(rows[0]) : null;
    },

    async insert(data) {
      const id = randomUUID();
      const slug = toSlug(data.name, id);
      const { rows } = await dbPool.query(
        `INSERT INTO companies (
          id, name, slug, industry, company_size, city,
          country_code, website, contact_email, description, logo_url, is_verified
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *, 0::int AS vacancies_count`,
        [
          id,
          data.name,
          slug,
          data.industry,
          data.companySize,
          data.city,
          data.countryCode,
          data.website,
          data.contactEmail,
          data.description,
          data.logoUrl,
          data.isVerified,
        ],
      );
      return mapCompanyRow(rows[0]);
    },

    async update(id, data) {
      const current = await this.findById(id);
      if (!current) return null;

      const slug = data.name === current.name ? current.slug : toSlug(data.name, id);
      const { rows } = await dbPool.query(
        `UPDATE companies
         SET name = $1,
             slug = $2,
             industry = $3,
             company_size = $4,
             city = $5,
             country_code = $6,
             website = $7,
             contact_email = $8,
             description = $9,
             logo_url = $10,
             is_verified = $11,
             updated_at = now()
         WHERE id = $12
         RETURNING id`,
        [
          data.name,
          slug,
          data.industry,
          data.companySize,
          data.city,
          data.countryCode,
          data.website,
          data.contactEmail,
          data.description,
          data.logoUrl,
          data.isVerified,
          id,
        ],
      );
      return rows[0] ? this.findById(id) : null;
    },

    async remove(id) {
      const { rowCount } = await dbPool.query('DELETE FROM companies WHERE id = $1', [id]);
      return rowCount > 0;
    },
  };
}
