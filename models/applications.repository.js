import { pool } from '../db/pool.js';
import { ConflictError, NotFoundError } from '../lib/errors.js';

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
    submitted: ['screening', 'interview', 'rejected', 'withdrawn'],
    screening: ['interview', 'offer', 'rejected', 'withdrawn'],
    interview: ['offer', 'hired', 'rejected', 'withdrawn'],
    offer: ['hired', 'rejected', 'withdrawn'],
    hired: [],
    rejected: [],
    withdrawn: [],
});

function toIso(value) {
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : String(value);
}

function mapApplicationRow(row) {
    return {
    id: row.id,
    vacancyId: row.vacancy_id,
    ...(row.vacancy_title !== undefined ? { vacancyTitle: row.vacancy_title } : {}),
    ...(row.company_name !== undefined ? { companyName: row.company_name } : {}),
    candidateName: row.candidate_name,
    candidateEmail: row.candidate_email,
    candidatePhone: row.candidate_phone,
    resumeUrl: row.resume_url,
    portfolioUrl: row.portfolio_url,
    expectedSalary: row.expected_salary,
    coverNote: row.cover_note,
    status: row.status,
    reviewerNote: row.reviewer_note,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
};
}

function mapHistoryRow(row) {
    return {
    id: row.id,
    applicationId: row.application_id,
    oldStatus: row.old_status,
    newStatus: row.new_status,
    comment: row.comment,
    changedBy: row.changed_by,
    createdAt: toIso(row.created_at),
};
}

const BASE_SELECT = `
  SELECT
    a.*,
    v.title AS vacancy_title,
    c.name AS company_name
  FROM applications a
  JOIN vacancies v ON v.id = a.vacancy_id
  JOIN companies c ON c.id = v.company_id
`;

export function createApplicationsRepository(dbPool = pool) {
  return {
    async list({ vacancyId, status, email } = {}) {
      const conditions = [];
      const params = [];

      if (vacancyId) {
        params.push(vacancyId);
        conditions.push(`a.vacancy_id = $${params.length}`);
      }
      if (status) {
        params.push(status);
        conditions.push(`a.status = $${params.length}`);
      }
      if (email) {
        params.push(email.toLowerCase());
        conditions.push(`lower(a.candidate_email) = $${params.length}`);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const { rows } = await dbPool.query(
        `${BASE_SELECT} ${where} ORDER BY a.created_at DESC`,
        params,
      );
      return rows.map(mapApplicationRow);
    },

    async findById(id) {
      const { rows } = await dbPool.query(`${BASE_SELECT} WHERE a.id = $1`, [id]);
      if (!rows[0]) return null;

      const historyResult = await dbPool.query(
        `SELECT id, application_id, old_status, new_status, comment, changed_by, created_at
         FROM application_status_history
         WHERE application_id = $1
         ORDER BY created_at ASC, id ASC`,
        [id],
      );

      return {
        ...mapApplicationRow(rows[0]),
        history: historyResult.rows.map(mapHistoryRow),
      };
    },

    async createWithTransaction(vacancyId, data) {
      const client = await dbPool.connect();
      try {
        await client.query('BEGIN');

        const vacancyResult = await client.query(
          `SELECT id, status, max_applications, applications_count
           FROM vacancies
           WHERE id = $1
           FOR UPDATE`,
          [vacancyId],
        );
        if (vacancyResult.rows.length === 0) {
          throw new NotFoundError('The requested vacancy was not found.');
        }

        const vacancy = vacancyResult.rows[0];
        if (vacancy.status !== 'open') {
          throw new ConflictError('Applications are only accepted for open vacancies.');
        }
        if (vacancy.applications_count >= vacancy.max_applications) {
          throw new ConflictError('This vacancy has reached its maximum number of applications.');
        }

        const inserted = await client.query(
          `INSERT INTO applications (
            vacancy_id, candidate_name, candidate_email, candidate_phone,
            resume_url, portfolio_url, expected_salary, cover_note, status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'submitted')
          RETURNING *`,
          [
            vacancyId,
            data.candidateName,
            data.candidateEmail,
            data.candidatePhone,
            data.resumeUrl,
            data.portfolioUrl,
            data.expectedSalary,
            data.coverNote,
          ],
        );
        const application = inserted.rows[0];

        await client.query(
          `UPDATE vacancies
           SET applications_count = applications_count + 1,
               updated_at = now()
           WHERE id = $1`,
          [vacancyId],
        );

        const historyInsert = await client.query(
          `INSERT INTO application_status_history (
            application_id, old_status, new_status, comment, changed_by
          ) VALUES ($1, NULL, 'submitted', $2, 'candidate')
          RETURNING id, application_id, old_status, new_status, comment, changed_by, created_at`,
          [application.id, 'Application received'],
        );

        await client.query('COMMIT');
        return {
          ...mapApplicationRow(application),
          history: historyInsert.rows.map(mapHistoryRow),
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async updateStatusWithTransaction(id, { status, reviewerNote, comment, changedBy }) {
      const client = await dbPool.connect();
      try {
        await client.query('BEGIN');

        const currentResult = await client.query(
          'SELECT * FROM applications WHERE id = $1 FOR UPDATE',
          [id],
        );
        if (currentResult.rows.length === 0) {
          await client.query('ROLLBACK');
          return null;
        }

        const current = currentResult.rows[0];
        const allowed = ALLOWED_STATUS_TRANSITIONS[current.status] ?? [];
        if (!allowed.includes(status)) {
          throw new ConflictError(
            `Cannot change application status from "${current.status}" to "${status}".`,
            { allowedNextStatuses: allowed },
          );
        }

        const updated = await client.query(
          `UPDATE applications
           SET status = $1,
               reviewer_note = COALESCE($2, reviewer_note),
               updated_at = now()
           WHERE id = $3
           RETURNING *`,
          [status, reviewerNote, id],
        );

        await client.query(
          `INSERT INTO application_status_history (
            application_id, old_status, new_status, comment, changed_by
          ) VALUES ($1, $2, $3, $4, $5)`,
          [id, current.status, status, comment ?? `Status changed to ${status}`, changedBy],
        );

        const historyResult = await client.query(
          `SELECT id, application_id, old_status, new_status, comment, changed_by, created_at
           FROM application_status_history
           WHERE application_id = $1
           ORDER BY created_at ASC, id ASC`,
          [id],
        );

        await client.query('COMMIT');
        return {
          ...mapApplicationRow(updated.rows[0]),
          history: historyResult.rows.map(mapHistoryRow),
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async removeWithTransaction(id) {
      const client = await dbPool.connect();
      try {
        await client.query('BEGIN');

        const deleted = await client.query(
          'DELETE FROM applications WHERE id = $1 RETURNING vacancy_id',
          [id],
        );
        if (deleted.rows.length === 0) {
          await client.query('ROLLBACK');
          return false;
        }

        await client.query(
          `UPDATE vacancies
           SET applications_count = GREATEST(applications_count - 1, 0),
               updated_at = now()
           WHERE id = $1`,
          [deleted.rows[0].vacancy_id],
        );

        await client.query('COMMIT');
        return true;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
