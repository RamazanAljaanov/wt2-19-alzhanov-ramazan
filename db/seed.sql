BEGIN;

-- 1. Companies (10 rows)
INSERT INTO companies (
    id, name, slug, industry, company_size, city, country_code,
    website, contact_email, description, is_verified
) VALUES
  ('11111111-1111-4111-8111-000000000001', 'Steppe Digital', 'steppe-digital', 'Software Development', '51-200', 'Almaty', 'KZ', 'https://steppedigital.kz', 'hr@steppedigital.kz', 'Product engineering studio building web and mobile platforms.', true),
  ('11111111-1111-4111-8111-000000000002', 'Nomad Labs', 'nomad-labs', 'EdTech', '11-50', 'Astana', 'KZ', 'https://nomadlabs.kz', 'talent@nomadlabs.kz', 'Startup building interactive learning tools for students.', true),
  ('11111111-1111-4111-8111-000000000003', 'QazTech', 'qaztech', 'SaaS', '201-500', 'Almaty', 'KZ', 'https://qaztech.kz', 'jobs@qaztech.kz', 'Cloud business tools for SMEs across Central Asia.', true),
  ('11111111-1111-4111-8111-000000000004', 'Orda Media', 'orda-media', 'Media & Content', '11-50', 'Shymkent', 'KZ', 'https://ordamedia.kz', 'team@ordamedia.kz', 'Digital publishing and brand storytelling agency.', false),
  ('11111111-1111-4111-8111-000000000005', 'Tengri Finance', 'tengri-finance', 'FinTech', '201-500', 'Astana', 'KZ', 'https://tengrifinance.kz', 'careers@tengrifinance.kz', 'Analytics and digital banking solutions for retail clients.', true),
  ('11111111-1111-4111-8111-000000000006', 'Kite Cloud', 'kite-cloud', 'Cloud Services', '51-200', 'Karaganda', 'KZ', 'https://kitecloud.kz', 'hr@kitecloud.kz', 'Managed hosting and customer operations platform.', true),
  ('11111111-1111-4111-8111-000000000007', 'Atlas Systems', 'atlas-systems', 'Enterprise IT', '500+', 'Almaty', 'KZ', 'https://atlassystems.kz', 'recruiting@atlassystems.kz', 'Large-scale integration and quality engineering company.', true),
  ('11111111-1111-4111-8111-000000000008', 'Green Cart', 'green-cart', 'E-commerce', '51-200', 'Aktobe', 'KZ', 'https://greencart.kz', 'jobs@greencart.kz', 'Local grocery delivery and logistics network.', false),
  ('11111111-1111-4111-8111-000000000009', 'BerlinFlow GmbH', 'berlinflow-gmbh', 'FinTech', '51-200', 'Berlin', 'DE', 'https://berlinflow.de', 'jobs@berlinflow.de', 'European workflow automation company hiring remotely.', true),
  ('11111111-1111-4111-8111-000000000010', 'Alatau Robotics', 'alatau-robotics', 'Hardware & IoT', '11-50', 'Astana', 'KZ', 'https://alataurobotics.kz', 'hr@alataurobotics.kz', 'Embedded software and telemetry systems for logistics.', true);

-- 2. Vacancies (12 rows: 8 from A2 + 4 new)
INSERT INTO vacancies (
    id, company_id, title, slug, description, requirements,
    city, country_code, employment, work_format, experience_level,
    salary_from, salary_to, currency, salary_period, is_gross, remote,
    status, deadline, max_applications, applications_count, views_count,
    source, external_id, external_url, published_at, created_at, updated_at
) VALUES
(
    '1f53b544-e54c-4a56-9d8e-6cc971c0e801',
    '11111111-1111-4111-8111-000000000001',
    'Junior Node.js Developer — Student 254721',
    'junior-nodejs-developer-254721',
    'Build REST APIs and maintain PostgreSQL-backed services in a mentoring team.',
    'Node.js, Express, SQL basics, Git workflow.',
    'Almaty', 'KZ', 'full-time', 'remote', 'junior',
    450000, 650000, 'KZT', 'month', true, true,
    'open', '2027-03-15', 25, 3, 142,
    'manual', NULL, NULL, '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z'
  ),
  (
    'b9ac9bc3-32cb-4160-94c5-0cb385283b41',
    '11111111-1111-4111-8111-000000000002',
    'Frontend Developer Intern',
    'frontend-developer-intern-nomad',
    'Assist in building responsive student dashboards and reusable UI components.',
    'HTML, CSS, JavaScript fundamentals, React basics.',
    'Astana', 'KZ', 'internship', 'onsite', 'intern',
    180000, 250000, 'KZT', 'month', true, false,
    'open', '2027-02-20', 20, 2, 98,
    'manual', NULL, NULL, '2026-12-02T10:30:00.000Z', '2026-12-02T10:30:00.000Z', '2026-12-02T10:30:00.000Z'
  ),
  (
    '02fd139a-f292-4435-b793-5c6175c26ec5',
    '11111111-1111-4111-8111-000000000003',
    'Product Designer',
    'product-designer-qaztech',
    'Design end-to-end flows and maintain the B2B design system.',
    'Figma, prototyping, user research experience.',
    'Almaty', 'KZ', 'full-time', 'remote', 'middle',
    600000, 850000, 'KZT', 'month', true, true,
    'open', '2027-04-01', 30, 1, 115,
    'manual', NULL, NULL, '2026-12-03T08:15:00.000Z', '2026-12-03T08:15:00.000Z', '2026-12-03T08:15:00.000Z'
  ),
  (
    '0cc58737-8e2d-425f-9f7d-3913594b41db',
    '11111111-1111-4111-8111-000000000004',
    'Part-time Content Coordinator',
    'part-time-content-coordinator-orda',
    'Coordinate publication calendars and edit articles with partner authors.',
    'Strong writing skills, attention to detail, scheduling tools.',
    'Shymkent', 'KZ', 'part-time', 'onsite', 'junior',
    220000, 320000, 'KZT', 'month', true, false,
    'open', '2027-01-31', 15, 0, 54,
    'manual', NULL, NULL, '2026-12-04T11:00:00.000Z', '2026-12-04T11:00:00.000Z', '2026-12-04T11:00:00.000Z'
  ),
  (
    '4808bd72-3181-4d96-b3b4-37478dc3be31',
    '11111111-1111-4111-8111-000000000005',
    'Data Analyst Intern',
    'data-analyst-intern-tengri',
    'Prepare SQL reports, cohort dashboards, and weekly KPI summaries.',
    'SQL queries, Python basics, spreadsheet modeling.',
    'Astana', 'KZ', 'internship', 'remote', 'intern',
    200000, 280000, 'KZT', 'month', true, true,
    'open', '2027-03-05', 20, 1, 87,
    'manual', NULL, NULL, '2026-12-05T07:45:00.000Z', '2026-12-05T07:45:00.000Z', '2026-12-05T07:45:00.000Z'
  ),
  (
    '0069e96f-0e22-4bfc-b09b-b4369bcd33f2',
    '11111111-1111-4111-8111-000000000006',
    'Customer Success Specialist',
    'customer-success-specialist-kite',
    'Onboard B2B customers and troubleshoot API setup questions.',
    'Clear communication, understanding of HTTP/REST APIs.',
    'Karaganda', 'KZ', 'full-time', 'hybrid', 'junior',
    400000, 560000, 'KZT', 'month', true, false,
    'open', '2027-02-28', 25, 0, 61,
    'manual', NULL, NULL, '2026-12-06T14:10:00.000Z', '2026-12-06T14:10:00.000Z', '2026-12-06T14:10:00.000Z'
  ),
  (
    'eef461ea-3af8-4e4e-94ae-0b0e3c1ab96c',
    '11111111-1111-4111-8111-000000000007',
    'QA Engineer',
    'qa-engineer-atlas',
    'Write automated API regression suites and verify release builds.',
    'Postman, automated testing, bug tracking, REST APIs.',
    'Almaty', 'KZ', 'full-time', 'remote', 'middle',
    500000, 700000, 'KZT', 'month', true, true,
    'open', '2027-05-10', 25, 1, 79,
    'manual', NULL, NULL, '2026-12-07T12:20:00.000Z', '2026-12-07T12:20:00.000Z', '2026-12-07T12:20:00.000Z'
  ),
  (
    '2a3efb54-9242-4614-a42b-9b47a3e18f82',
    '11111111-1111-4111-8111-000000000008',
    'Operations Assistant',
    'operations-assistant-green-cart',
    'Track daily delivery SLAs and coordinate courier schedules.',
    'Analytical mindset, Excel/Sheets, team coordination.',
    'Aktobe', 'KZ', 'part-time', 'onsite', 'junior',
    190000, 270000, 'KZT', 'month', true, false,
    'open', '2027-01-25', 15, 0, 40,
    'manual', NULL, NULL, '2026-12-08T06:35:00.000Z', '2026-12-08T06:35:00.000Z', '2026-12-08T06:35:00.000Z'
  ),
  (
    '22222222-2222-4222-8222-000000000009',
    '11111111-1111-4111-8111-000000000009',
    'Backend Engineer (Node.js / TypeScript)',
    'backend-engineer-nodejs-berlinflow',
    'Develop high-reliability webhook and billing microservices for EU clients.',
    'Node.js, TypeScript, PostgreSQL, Docker.',
    'Berlin', 'DE', 'full-time', 'remote', 'middle',
    3200, 4500, 'EUR', 'month', true, true,
    'open', '2027-04-15', 40, 1, 210,
    'arbeitnow', 'berlinflow-backend-nodejs-01', 'https://www.arbeitnow.com/', '2026-12-10T09:00:00.000Z', '2026-12-10T09:00:00.000Z', '2026-12-10T09:00:00.000Z'
  ),
  (
    '22222222-2222-4222-8222-000000000010',
    '11111111-1111-4111-8111-000000000009',
    'DevOps Intern (Docker & CI)',
    'devops-intern-berlinflow',
    'Help maintain container builds, staging environments, and health checks.',
    'Linux basics, Docker Compose, Git.',
    'Berlin', 'DE', 'internship', 'remote', 'intern',
    1200, 1600, 'EUR', 'month', true, true,
    'open', '2027-05-20', 30, 0, 128,
    'arbeitnow', 'berlinflow-devops-intern-02', 'https://www.arbeitnow.com/', '2026-12-12T11:00:00.000Z', '2026-12-12T11:00:00.000Z', '2026-12-12T11:00:00.000Z'
  ),
  (
    '22222222-2222-4222-8222-000000000011',
    '11111111-1111-4111-8111-000000000010',
    'Go Backend Developer',
    'go-backend-developer-alatau',
    'Design telemetry ingestion services for warehouse robots (low slot limit for testing R6).',
    'Go, PostgreSQL, Docker, REST APIs.',
    'Astana', 'KZ', 'full-time', 'hybrid', 'junior',
    550000, 800000, 'KZT', 'month', true, false,
    'open', '2027-06-01', 2, 1, 93,
    'manual', NULL, NULL, '2026-12-14T15:00:00.000Z', '2026-12-14T15:00:00.000Z', '2026-12-14T15:00:00.000Z'
  ),
  (
    '22222222-2222-4222-8222-000000000012',
    '11111111-1111-4111-8111-000000000001',
    'Middle PostgreSQL Engineer',
    'middle-postgresql-engineer-steppe',
    'Optimize SQL queries, indexing strategies, and schema migrations.',
    'PostgreSQL internals, SQL tuning, Docker.',
    'Almaty', 'KZ', 'full-time', 'remote', 'middle',
    750000, 1050000, 'KZT', 'month', true, true,
    'open', '2027-03-30', 30, 0, 67,
    'manual', NULL, NULL, '2026-12-16T08:30:00.000Z', '2026-12-16T08:30:00.000Z', '2026-12-16T08:30:00.000Z'
  );

-- 3. Skills (14 rows)
INSERT INTO skills (id, name, category) VALUES
  ('33333333-3333-4333-8333-000000000001', 'Node.js', 'framework'),
  ('33333333-3333-4333-8333-000000000002', 'JavaScript', 'language'),
  ('33333333-3333-4333-8333-000000000003', 'TypeScript', 'language'),
  ('33333333-3333-4333-8333-000000000004', 'Express', 'framework'),
  ('33333333-3333-4333-8333-000000000005', 'PostgreSQL', 'database'),
  ('33333333-3333-4333-8333-000000000006', 'SQL', 'database'),
  ('33333333-3333-4333-8333-000000000007', 'Docker', 'devops'),
  ('33333333-3333-4333-8333-000000000008', 'Git', 'devops'),
  ('33333333-3333-4333-8333-000000000009', 'React', 'framework'),
  ('33333333-3333-4333-8333-000000000010', 'Figma', 'design'),
  ('33333333-3333-4333-8333-000000000011', 'Python', 'language'),
  ('33333333-3333-4333-8333-000000000012', 'Go', 'language'),
  ('33333333-3333-4333-8333-000000000013', 'REST API', 'framework'),
  ('33333333-3333-4333-8333-000000000014', 'QA Automation', 'other');

-- 4. Vacancy Skills M:N (30 rows)
INSERT INTO vacancy_skills (vacancy_id, skill_id, is_required) VALUES
  ('1f53b544-e54c-4a56-9d8e-6cc971c0e801', '33333333-3333-4333-8333-000000000001', true),
  ('1f53b544-e54c-4a56-9d8e-6cc971c0e801', '33333333-3333-4333-8333-000000000004', true),
  ('1f53b544-e54c-4a56-9d8e-6cc971c0e801', '33333333-3333-4333-8333-000000000005', true),
  ('1f53b544-e54c-4a56-9d8e-6cc971c0e801', '33333333-3333-4333-8333-000000000008', true),
  ('1f53b544-e54c-4a56-9d8e-6cc971c0e801', '33333333-3333-4333-8333-000000000007', false),
  ('b9ac9bc3-32cb-4160-94c5-0cb385283b41', '33333333-3333-4333-8333-000000000002', true),
  ('b9ac9bc3-32cb-4160-94c5-0cb385283b41', '33333333-3333-4333-8333-000000000009', true),
  ('b9ac9bc3-32cb-4160-94c5-0cb385283b41', '33333333-3333-4333-8333-000000000008', true),
  ('02fd139a-f292-4435-b793-5c6175c26ec5', '33333333-3333-4333-8333-000000000010', true),
  ('0cc58737-8e2d-425f-9f7d-3913594b41db', '33333333-3333-4333-8333-000000000008', false),
  ('4808bd72-3181-4d96-b3b4-37478dc3be31', '33333333-3333-4333-8333-000000000006', true),
  ('4808bd72-3181-4d96-b3b4-37478dc3be31', '33333333-3333-4333-8333-000000000011', true),
  ('4808bd72-3181-4d96-b3b4-37478dc3be31', '33333333-3333-4333-8333-000000000005', false),
  ('0069e96f-0e22-4bfc-b09b-b4369bcd33f2', '33333333-3333-4333-8333-000000000013', false),
  ('eef461ea-3af8-4e4e-94ae-0b0e3c1ab96c', '33333333-3333-4333-8333-000000000014', true),
  ('eef461ea-3af8-4e4e-94ae-0b0e3c1ab96c', '33333333-3333-4333-8333-000000000013', true),
  ('eef461ea-3af8-4e4e-94ae-0b0e3c1ab96c', '33333333-3333-4333-8333-000000000008', true),
  ('2a3efb54-9242-4614-a42b-9b47a3e18f82', '33333333-3333-4333-8333-000000000008', false),
  ('22222222-2222-4222-8222-000000000009', '33333333-3333-4333-8333-000000000001', true),
  ('22222222-2222-4222-8222-000000000009', '33333333-3333-4333-8333-000000000003', true),
  ('22222222-2222-4222-8222-000000000009', '33333333-3333-4333-8333-000000000005', true),
  ('22222222-2222-4222-8222-000000000009', '33333333-3333-4333-8333-000000000007', true),
  ('22222222-2222-4222-8222-000000000010', '33333333-3333-4333-8333-000000000007', true),
  ('22222222-2222-4222-8222-000000000010', '33333333-3333-4333-8333-000000000008', true),
  ('22222222-2222-4222-8222-000000000011', '33333333-3333-4333-8333-000000000012', true),
  ('22222222-2222-4222-8222-000000000011', '33333333-3333-4333-8333-000000000005', true),
  ('22222222-2222-4222-8222-000000000011', '33333333-3333-4333-8333-000000000007', true),
  ('22222222-2222-4222-8222-000000000012', '33333333-3333-4333-8333-000000000005', true),
  ('22222222-2222-4222-8222-000000000012', '33333333-3333-4333-8333-000000000006', true),
  ('22222222-2222-4222-8222-000000000012', '33333333-3333-4333-8333-000000000007', false);

-- 5. Applications (10 rows)
INSERT INTO applications (
  id, vacancy_id, candidate_name, candidate_email, candidate_phone,
  portfolio_url, expected_salary, cover_note, status, created_at, updated_at
) VALUES
  ('44444444-4444-4444-8444-000000000001', '1f53b544-e54c-4a56-9d8e-6cc971c0e801', 'Ramazan Alzhanov', 'ramazan.254721@astanait.edu.kz', '+77001112233', 'https://github.com/RamazanAljaanov', 500000, 'Software Engineering student (ID 254721) building Node.js and PostgreSQL backends.', 'interview', '2026-12-10T10:00:00.000Z', '2026-12-15T14:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000002', '1f53b544-e54c-4a56-9d8e-6cc971c0e801', 'Amina Serikbayeva', 'amina.serik@example.kz', '+77012223344', 'https://github.com/amina-dev', 480000, 'Built REST APIs with Express and PostgreSQL during university projects.', 'screening', '2026-12-11T12:00:00.000Z', '2026-12-13T09:30:00.000Z'),
  ('44444444-4444-4444-8444-000000000003', '1f53b544-e54c-4a56-9d8e-6cc971c0e801', 'Daniyar Kassymov', 'daniyar.k@example.kz', '+77023334455', NULL, 550000, 'Interested in backend engineering and API integration.', 'submitted', '2026-12-18T11:20:00.000Z', '2026-12-18T11:20:00.000Z'),
  ('44444444-4444-4444-8444-000000000004', 'b9ac9bc3-32cb-4160-94c5-0cb385283b41', 'Madina Nurlan', 'madina.n@example.kz', '+77054445566', 'https://github.com/madina-ui', 220000, 'Passionate about accessible UI and React components.', 'offer', '2026-12-08T09:15:00.000Z', '2026-12-20T16:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000005', 'b9ac9bc3-32cb-4160-94c5-0cb385283b41', 'Timur Akhmetov', 'timur.a@example.kz', '+77075556677', NULL, 240000, 'Applying for the frontend internship in Astana.', 'rejected', '2026-12-09T13:00:00.000Z', '2026-12-14T10:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', '02fd139a-f292-4435-b793-5c6175c26ec5', 'Aigerim Tolegen', 'aigerim.t@example.kz', '+77086667788', 'https://behance.net/aigerim-ux', 750000, '4 years designing SaaS workflows and component libraries.', 'hired', '2026-12-05T08:00:00.000Z', '2026-12-22T15:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000007', '4808bd72-3181-4d96-b3b4-37478dc3be31', 'Sanzhar Bekov', 'sanzhar.b@example.kz', '+77017778899', 'https://github.com/sanzhar-data', 250000, 'Comfortable with SQL aggregations and Python notebooks.', 'screening', '2026-12-12T10:40:00.000Z', '2026-12-16T11:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000008', 'eef461ea-3af8-4e4e-94ae-0b0e3c1ab96c', 'Diana Omarova', 'diana.o@example.kz', '+77028889900', NULL, 600000, 'Experienced with Postman collections and API regression testing.', 'withdrawn', '2026-12-11T09:00:00.000Z', '2026-12-17T17:30:00.000Z'),
  ('44444444-4444-4444-8444-000000000009', '22222222-2222-4222-8222-000000000009', 'Nurlan Yerzhanov', 'nurlan.y@example.kz', '+77059990011', 'https://github.com/nurlan-be', 3800, 'Node.js & TypeScript backend developer ready for remote EU timezone.', 'submitted', '2026-12-19T13:15:00.000Z', '2026-12-19T13:15:00.000Z'),
  ('44444444-4444-4444-8444-000000000010', '22222222-2222-4222-8222-000000000011', 'Arman Suleimenov', 'arman.s@example.kz', '+77070001122', 'https://github.com/arman-go', 650000, 'Go developer interested in robotics telemetry.', 'submitted', '2026-12-21T09:00:00.000Z', '2026-12-21T09:00:00.000Z');

-- 6. Application status history (23 rows)
INSERT INTO application_status_history (
  application_id, old_status, new_status, comment, changed_by, created_at
) VALUES
  ('44444444-4444-4444-8444-000000000001', NULL, 'submitted', 'Application received', 'candidate', '2026-12-10T10:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000001', 'submitted', 'screening', 'Strong Node.js coursework', 'hr@steppedigital.kz', '2026-12-12T11:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000001', 'screening', 'interview', 'Technical interview scheduled', 'hr@steppedigital.kz', '2026-12-15T14:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000002', NULL, 'submitted', 'Application received', 'candidate', '2026-12-11T12:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000002', 'submitted', 'screening', 'Reviewing GitHub projects', 'hr@steppedigital.kz', '2026-12-13T09:30:00.000Z'),
  ('44444444-4444-4444-8444-000000000003', NULL, 'submitted', 'Application received', 'candidate', '2026-12-18T11:20:00.000Z'),
  ('44444444-4444-4444-8444-000000000004', NULL, 'submitted', 'Application received', 'candidate', '2026-12-08T09:15:00.000Z'),
  ('44444444-4444-4444-8444-000000000004', 'submitted', 'screening', 'Portfolio passed initial check', 'talent@nomadlabs.kz', '2026-12-10T10:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000004', 'screening', 'interview', 'Passed UI live task', 'talent@nomadlabs.kz', '2026-12-14T15:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000004', 'interview', 'offer', 'Internship offer sent', 'talent@nomadlabs.kz', '2026-12-20T16:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000005', NULL, 'submitted', 'Application received', 'candidate', '2026-12-09T13:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000005', 'submitted', 'rejected', 'Position requires React experience', 'talent@nomadlabs.kz', '2026-12-14T10:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', NULL, 'submitted', 'Application received', 'candidate', '2026-12-05T08:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', 'submitted', 'screening', 'Great SaaS case studies', 'jobs@qaztech.kz', '2026-12-07T09:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', 'screening', 'interview', 'Team interview completed', 'jobs@qaztech.kz', '2026-12-12T13:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', 'interview', 'offer', 'Full-time offer issued', 'jobs@qaztech.kz', '2026-12-18T12:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000006', 'offer', 'hired', 'Offer accepted', 'jobs@qaztech.kz', '2026-12-22T15:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000007', NULL, 'submitted', 'Application received', 'candidate', '2026-12-12T10:40:00.000Z'),
  ('44444444-4444-4444-8444-000000000007', 'submitted', 'screening', 'SQL test link sent', 'careers@tengrifinance.kz', '2026-12-16T11:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000008', NULL, 'submitted', 'Application received', 'candidate', '2026-12-11T09:00:00.000Z'),
  ('44444444-4444-4444-8444-000000000008', 'submitted', 'withdrawn', 'Candidate accepted another offer', 'candidate', '2026-12-17T17:30:00.000Z'),
  ('44444444-4444-4444-8444-000000000009', NULL, 'submitted', 'Application received', 'candidate', '2026-12-19T13:15:00.000Z'),
  ('44444444-4444-4444-8444-000000000010', NULL, 'submitted', 'Application received', 'candidate', '2026-12-21T09:00:00.000Z');

COMMIT;
