import { pool } from '../db/pool.js';

export function createReportsRepository(dbPool = pool) {
    return {
    async getSummary() {
        const [overviewRes, byCompanyRes, byStatusRes, topSkillsRes, byCityRes] = await Promise.all([
        dbPool.query(`
        SELECT
            (SELECT count(*)::int FROM companies) AS total_companies,
            (SELECT count(*)::int FROM companies WHERE is_verified = true) AS verified_companies,
            (SELECT count(*)::int FROM vacancies) AS total_vacancies,
            (SELECT count(*)::int FROM vacancies WHERE status = 'open') AS open_vacancies,
            (SELECT count(*)::int FROM applications) AS total_applications,
            (SELECT ROUND(AVG(salary_to))::int FROM vacancies WHERE currency = 'KZT') AS avg_salary_to_kzt
        `),
        dbPool.query(`
        SELECT
            c.id,
            c.name,
            c.city,
            c.is_verified,
            COUNT(v.id)::int AS vacancies_count,
            COUNT(v.id) FILTER (WHERE v.status = 'open')::int AS open_vacancies,
            COALESCE(SUM(v.applications_count), 0)::int AS total_applications,
            COALESCE(SUM(v.views_count), 0)::int AS total_views,
            ROUND(AVG(v.salary_to) FILTER (WHERE v.currency = 'KZT'))::int AS avg_salary_to_kzt
            FROM companies c
            LEFT JOIN vacancies v ON v.company_id = c.id
            GROUP BY c.id, c.name, c.city, c.is_verified
            ORDER BY vacancies_count DESC, total_applications DESC, c.name ASC
        `),
        dbPool.query(`
        SELECT
            status,
            COUNT(*)::int AS count
            FROM applications
            GROUP BY status
            ORDER BY count DESC, status ASC
        `),
        dbPool.query(`
          SELECT
            s.id,
            s.name,
            s.category,
            COUNT(vs.vacancy_id)::int AS vacancies_count,
            COUNT(vs.vacancy_id) FILTER (WHERE vs.is_required = true)::int AS required_count
          FROM skills s
          LEFT JOIN vacancy_skills vs ON vs.skill_id = s.id
          GROUP BY s.id, s.name, s.category
          ORDER BY vacancies_count DESC, s.name ASC
          LIMIT 10
        `),
        dbPool.query(`
          SELECT
            city,
            COUNT(*)::int AS vacancies_count,
            COALESCE(SUM(applications_count), 0)::int AS total_applications,
            ROUND(AVG(salary_to) FILTER (WHERE currency = 'KZT'))::int AS avg_salary_to_kzt
          FROM vacancies
          GROUP BY city
          ORDER BY vacancies_count DESC, city ASC
        `),
      ]);

      const ov = overviewRes.rows[0];
      return {
        overview: {
          totalCompanies: ov.total_companies,
          verifiedCompanies: ov.verified_companies,
          totalVacancies: ov.total_vacancies,
          openVacancies: ov.open_vacancies,
          totalApplications: ov.total_applications,
          avgSalaryToKzt: ov.avg_salary_to_kzt,
        },
        byCompany: byCompanyRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          city: r.city,
          isVerified: r.is_verified,
          vacanciesCount: r.vacancies_count,
          openVacancies: r.open_vacancies,
          totalApplications: r.total_applications,
          totalViews: r.total_views,
          avgSalaryToKzt: r.avg_salary_to_kzt,
        })),
        applicationsByStatus: byStatusRes.rows,
        topSkills: topSkillsRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          vacanciesCount: r.vacancies_count,
          requiredCount: r.required_count,
        })),
        byCity: byCityRes.rows.map((r) => ({
          city: r.city,
          vacanciesCount: r.vacancies_count,
          totalApplications: r.total_applications,
          avgSalaryToKzt: r.avg_salary_to_kzt,
        })),
      };
    },
  };
}
