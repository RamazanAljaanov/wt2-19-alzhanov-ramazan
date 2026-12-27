import { pool } from '../db/pool.js';

function mapSkillRow(row) {
    return {
    id: row.id,
    name: row.name,
    category: row.category,
    ...(row.is_required !== undefined ? { isRequired: row.is_required } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
};
}

export function createSkillsRepository(dbPool = pool) {
    return {
    async list({ category } = {}) {
        const params = [];
        const where = category ? (params.push(category), 'WHERE category = $1') : '';
        const { rows } = await dbPool.query(
        `SELECT id, name, category, created_at FROM skills ${where} ORDER BY category ASC, name ASC`,
        params,
    );
        return rows.map(mapSkillRow);
    },

    async findById(id) {
    const { rows } = await dbPool.query(
        'SELECT id, name, category, created_at FROM skills WHERE id = $1',
        [id],
    );
        return rows[0] ? mapSkillRow(rows[0]) : null;
    },

    async insert({ name, category }) {
      const { rows } = await dbPool.query(
        `INSERT INTO skills (name, category)
         VALUES ($1, $2)
         RETURNING id, name, category, created_at`,
        [name, category],
      );
      return mapSkillRow(rows[0]);
    },

    async remove(id) {
      const { rowCount } = await dbPool.query('DELETE FROM skills WHERE id = $1', [id]);
      return rowCount > 0;
    },

    async listByVacancy(vacancyId) {
      const { rows } = await dbPool.query(
        `SELECT s.id, s.name, s.category, vs.is_required, s.created_at
         FROM vacancy_skills vs
         JOIN skills s ON s.id = vs.skill_id
         WHERE vs.vacancy_id = $1
         ORDER BY vs.is_required DESC, s.name ASC`,
        [vacancyId],
      );
      return rows.map(mapSkillRow);
    },

    async attachToVacancy(vacancyId, skillId, isRequired) {
      const { rows } = await dbPool.query(
        `INSERT INTO vacancy_skills (vacancy_id, skill_id, is_required)
         VALUES ($1, $2, $3)
         RETURNING vacancy_id, skill_id, is_required, created_at`,
        [vacancyId, skillId, isRequired],
      );
      return {
        vacancyId: rows[0].vacancy_id,
        skillId: rows[0].skill_id,
        isRequired: rows[0].is_required,
        createdAt: rows[0].created_at instanceof Date ? rows[0].created_at.toISOString() : rows[0].created_at,
      };
    },

    async detachFromVacancy(vacancyId, skillId) {
      const { rowCount } = await dbPool.query(
        'DELETE FROM vacancy_skills WHERE vacancy_id = $1 AND skill_id = $2',
        [vacancyId, skillId],
      );
      return rowCount > 0;
    },
  };
}
