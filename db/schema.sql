-- Clean rebuild for local development and clean-clone setup
DROP TABLE IF EXISTS application_status_history CASCADE;
DROP TABLE IF EXISTS vacancy_skills CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS vacancies CASCADE;
DROP TABLE IF EXISTS skills CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- 1. Companies (employers)
CREATE TABLE companies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 2 AND 150),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    industry text NOT NULL DEFAULT 'IT & Software',
    company_size text NOT NULL DEFAULT '11-50'
    CHECK (company_size IN ('1-10', '11-50', '51-200', '201-500', '500+')),
    city text NOT NULL,
    country_code char(2) NOT NULL DEFAULT 'KZ'
    CHECK (country_code ~ '^[A-Z]{2}$'),
    website text,
    contact_email text,
    description text,
    logo_url text,
    is_verified boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Vacancies (main resource — preserves all A2 fields)
CREATE TABLE vacancies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description text,
    requirements text,
    city text NOT NULL,
    country_code char(2) NOT NULL DEFAULT 'KZ'
    CHECK (country_code ~ '^[A-Z]{2}$'),
    employment text NOT NULL
    CHECK (employment IN ('full-time', 'part-time', 'internship')),
    work_format text NOT NULL DEFAULT 'onsite'
    CHECK (work_format IN ('onsite', 'hybrid', 'remote')),
    experience_level text NOT NULL DEFAULT 'junior'
    CHECK (experience_level IN ('intern', 'junior', 'middle', 'senior', 'lead')),
    salary_from integer NOT NULL CHECK (salary_from >= 0),
    salary_to integer NOT NULL CHECK (salary_to >= salary_from),
    currency char(3) NOT NULL DEFAULT 'KZT'
    CHECK (currency IN ('KZT', 'EUR', 'USD')),
    salary_period text NOT NULL DEFAULT 'month'
    CHECK (salary_period IN ('month', 'year', 'hour')),
    is_gross boolean NOT NULL DEFAULT true,
    remote boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('draft', 'open', 'paused', 'closed')),
    deadline date NOT NULL,
    max_applications integer NOT NULL DEFAULT 50 CHECK (max_applications >= 1),
    applications_count integer NOT NULL DEFAULT 0 CHECK (applications_count >= 0),
    views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
    source text NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'arbeitnow')),
    external_id text UNIQUE,
    external_url text,
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT chk_vacancies_work_format_remote CHECK (
    (remote = true AND work_format = 'remote') OR
    (remote = false AND work_format IN ('onsite', 'hybrid'))
),
    CONSTRAINT chk_vacancies_applications_limit CHECK (
    applications_count <= max_applications
)
);

-- 3. Applications (candidate pipeline, links vacancies <-> candidates)
CREATE TABLE applications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    vacancy_id uuid NOT NULL REFERENCES vacancies(id) ON DELETE RESTRICT,
    candidate_name text NOT NULL CHECK (char_length(trim(candidate_name)) BETWEEN 2 AND 120),
    candidate_email text NOT NULL
    CHECK (candidate_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    candidate_phone text,
    resume_url text,
    portfolio_url text,
    expected_salary integer CHECK (expected_salary IS NULL OR expected_salary >= 0),
    cover_note text,
    status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn')),
    reviewer_note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT uq_applications_vacancy_email UNIQUE (vacancy_id, candidate_email)
);

-- 4. Skills catalog
CREATE TABLE skills (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
    category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('language', 'framework', 'database', 'devops', 'design', 'analytics', 'soft', 'other')),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Junction table: M:N vacancies <-> skills
CREATE TABLE vacancy_skills (
    vacancy_id uuid NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
    skill_id uuid NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    is_required boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (vacancy_id, skill_id)
);

-- 6. Audit trail for application status transitions
CREATE TABLE application_status_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    old_status text
    CHECK (old_status IS NULL OR old_status IN ('submitted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn')),
    new_status text NOT NULL
    CHECK (new_status IN ('submitted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn')),
    comment text,
    changed_by text NOT NULL DEFAULT 'system',
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes on every foreign key
CREATE INDEX idx_vacancies_company_id ON vacancies (company_id);
CREATE INDEX idx_applications_vacancy_id ON applications (vacancy_id);
CREATE INDEX idx_vacancy_skills_skill_id ON vacancy_skills (skill_id);
CREATE INDEX idx_app_status_history_application_id ON application_status_history (application_id);

-- Indexes for search, filtering and sorting
CREATE INDEX idx_companies_city ON companies (city);
CREATE INDEX idx_vacancies_title ON vacancies (title);
CREATE INDEX idx_vacancies_city ON vacancies (city);
CREATE INDEX idx_vacancies_employment ON vacancies (employment);
CREATE INDEX idx_vacancies_status ON vacancies (status);
CREATE INDEX idx_vacancies_created_at ON vacancies (created_at DESC);
CREATE INDEX idx_applications_status ON applications (status);
CREATE INDEX idx_applications_created_at ON applications (created_at DESC);
