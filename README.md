# Worklane — Assignment 2, Variant 19

Worklane is a server-rendered job board for **Job Board and Internships**. It supports vacancy CRUD, keyword search, employment filtering and sorting, alongside the A1 net-salary calculator.

## Requirements and run

- Node.js 24 or newer
- Express 5 and EJS are the only runtime dependencies

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` to choose another port; it defaults to `3000`. For automatic restarts use `npm run dev`. Run the test suite with `npm test`.

Vacancies are persisted in `data/vacancies.json`. The repository reads and writes this JSON file with `fs/promises`; no database or external service is used in A2.

## Architecture

| Layer | Location | Responsibility |
|---|---|---|
| App and server | `app.js`, `server.js` | Configure/export the Express app separately from the listener |
| Routers | `routes/` | Declare page, vacancy, calculator and JSON routes |
| Controllers | `controllers/` | Share vacancy service behavior between HTML and JSON responses |
| Service | `services/items.service.js` | Search, filtering, sorting and domain rules |
| Repository | `models/items.repository.js` | Serialize access to the vacancy JSON file |
| Middleware | `middlewares/` | Request logger, schema validator, item loader, 404 and central error handler |
| Views and assets | `views/`, `public/` | Escaped EJS pages, shared header/footer, responsive CSS and client-side checks |
| A1 calculator | `lib/calculator.js` | Unchanged salary calculation logic |

Middleware order in `app.js` is parsers and static assets, request logger, routers, not-found handler, and central error handler. Express 5 forwards rejected async route promises to the error handler.

## Vacancy fields and validation

Each vacancy has a UUID `id`, `createdAt`, and `updatedAt`, in addition to:

| Field | Type and constraints |
|---|---|
| `title` | String, 2–120 characters |
| `company` | String, 2–120 characters |
| `city` | String, 2–80 characters |
| `employment` | `full-time`, `part-time`, or `internship` |
| `salaryFrom` | Number, 0–999,999,999 |
| `salaryTo` | Number, 0–999,999,999 |
| `remote` | Boolean |
| `deadline` | Future date (`YYYY-MM-DD`) |

The shared `VACANCY_SCHEMA` is used by both create and update routes. The validator converts form values to their domain types, reports every invalid field, and preserves submitted values on the 400 response.

**Service-layer rule:** `salaryTo` must be greater than or equal to `salaryFrom`. A violation returns HTTP 409 and the form identifies the `salaryTo` field. The same rule is checked for both create and update.

## HTML pages

| Method | Path | Purpose and response |
|---|---|---|
| `GET` | `/` | Home page and links to vacancies and calculator |
| `GET` | `/vacancies` | Vacancy list with `q`, `employment`, `sort`, and `order` |
| `GET` | `/vacancies/new` | Empty vacancy form |
| `POST` | `/vacancies` | Create; `303` to the new vacancy or `400` form with errors and values |
| `GET` | `/vacancies/:id` | Vacancy details; `404` page when missing |
| `GET` | `/vacancies/:id/edit` | Filled edit form; `404` when missing |
| `POST` | `/vacancies/:id` | Update; `303` to details or `400` form with errors |
| `POST` | `/vacancies/:id/delete` | Delete after browser confirmation; `303` to the list |
| `GET` | `/calculator?grossSalary=...` | A1 salary calculator; invalid input returns `400` |
| `GET` | `/about` | Student, variant and domain information |

Successful create, update and delete requests use Post/Redirect/Get. The vacancy list retains search, filter and sort selections after submission. Supported sort keys are `title`, `company`, `city`, `employment`, `salaryFrom`, `salaryTo`, and `deadline`; `order` is `asc` or `desc`. Unsupported filters, sort keys, orders, or repeated values return `400`.

Example: `/vacancies?q=analyst&employment=internship&sort=salaryFrom&order=desc`.

## JSON endpoints

These are read-only vacancy endpoints plus the retained calculator endpoint:

| Method | Path | Success and errors |
|---|---|---|
| `GET` | `/api/vacancies` | JSON array; supports the same search, filter and sort query as the HTML list; invalid query returns `400` |
| `GET` | `/api/vacancies/:id` | JSON vacancy; missing item returns `404` with `{ "error": "NotFound", "message": "…" }` |
| `GET` | `/api/calculate?grossSalary=...` | A1 calculator result; invalid input returns `400` JSON |

For example, `/api/vacancies?employment=part-time&sort=deadline&order=asc` returns a JSON array. Unknown `/api/...` paths return JSON `404`; other unknown paths render the HTML error page.

## A1 salary calculator

The Variant 19 calculator remains available at `/calculator`, and `/api/calculate` returns the JSON result. `lib/calculator.js` is unchanged. The configured pension, medical-insurance, income-tax rates and standard deduction remain in `config.js`. A1 calculator unit tests continue to run under `npm test`.

## Screenshots

- Home: [a2-home.png](docs/screenshots/a2-home.png)
- Vacancy list filtered to internships: [a2-vacancies-filtered.png](docs/screenshots/a2-vacancies-filtered.png)
- Create form with salary-range validation errors and retained values: [a2-form-errors.png](docs/screenshots/a2-form-errors.png)
- Vacancy details: [a2-vacancy-detail.png](docs/screenshots/a2-vacancy-detail.png)
- Custom 404 page: [a2-not-found.png](docs/screenshots/a2-not-found.png)
- XSS check — `<script>alert(1)</script>` is displayed as escaped text: [a2-xss-escaped.png](docs/screenshots/a2-xss-escaped.png)
- A1 calculator estimate: [a2-calculator.png](docs/screenshots/a2-calculator.png)

The XSS check was exercised by creating a vacancy with the script-like title in an isolated temporary data file, then verifying that the response contains escaped markup and no executable script.

## Student identity

The shared footer on every HTML page and one seed vacancy include **Ramazan Alzhanov · Student ID 254721**.

## AI usage

See [AI_USAGE.md](AI_USAGE.md) for the disclosure of AI assistance.


-------------------------------------------------------------------------------------------------------------------------


# Worklane — Job Board and Internships (`wt2-19-alzhanov-ramazan`)

Full-stack Node.js web application and JSON REST API for **Variant 19: Job Board and Internships** (including the A1 **Job Offer and Net Salary Calculator**), built for the Web Technologies (Back-end) course at Astana IT University.

- **Author:** Ramazan Alzhanov
- **Student ID:** 254721
- **Variant:** 19
- **Branch (Assignment 3):** `a3`


## Database Design (A3 — R1)

### ER Diagram

```mermaid
erDiagram
    COMPANIES {
        uuid id PK
        text name UK
        text slug UK
        text industry
        text company_size
        text city
        char_2 country_code
        text website
        text contact_email
        text description
        text logo_url
        boolean is_verified
        timestamptz created_at
        timestamptz updated_at
    }

    VACANCIES {
        uuid id PK
        uuid company_id FK
        text title
        text slug UK
        text description
        text requirements
        text city
        char_2 country_code
        text employment
        text work_format
        text experience_level
        integer salary_from
        integer salary_to
        char_3 currency
        text salary_period
        boolean is_gross
        boolean remote
        text status
        date deadline
        integer max_applications
        integer applications_count
        integer views_count
        text source
        text external_id UK
        text external_url
        timestamptz published_at
        timestamptz created_at
        timestamptz updated_at
    }

    APPLICATIONS {
        uuid id PK
        uuid vacancy_id FK
        text candidate_name
        text candidate_email
        text candidate_phone
        text resume_url
        text portfolio_url
        integer expected_salary
        text cover_note
        text status
        text reviewer_note
        timestamptz created_at
        timestamptz updated_at
    }

    SKILLS {
        uuid id PK
        text name UK
        text category
        timestamptz created_at
    }

    VACANCY_SKILLS {
        uuid vacancy_id FK "composite PK"
        uuid skill_id FK "composite PK"
        boolean is_required
        timestamptz created_at
    }

    APPLICATION_STATUS_HISTORY {
        uuid id PK
        uuid application_id FK
        text old_status
        text new_status
        text comment
        text changed_by
        timestamptz created_at
    }

    COMPANIES ||--o{ VACANCIES : "1:N posts"
    VACANCIES ||--o{ APPLICATIONS : "1:N receives"
    VACANCIES ||--o{ VACANCY_SKILLS : "1:N tagged"
    SKILLS ||--o{ VACANCY_SKILLS : "1:N used in"
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : "1:N logs"
```

### Relationships & Constraints

- **`companies` → `vacancies` (`1:N`):** a company posts multiple vacancies; each vacancy belongs to one company.
- **`vacancies` ↔ `skills` via `vacancy_skills` (`M:N`):** a true many-to-many junction table with composite `PRIMARY KEY (vacancy_id, skill_id)` and attribute `is_required`.
- **`vacancies` → `applications` (`1:N`, also candidate-to-vacancy link):** `UNIQUE (vacancy_id, candidate_email)` prevents duplicate applications from the same candidate to the same vacancy while allowing one candidate to apply to many vacancies.
- **`applications` → `application_status_history` (`1:N`):** ATS audit trail storing every status transition (`NULL → submitted → screening → interview → offer → hired / rejected / withdrawn`).
- **A2 compatibility:** existing fields (`title`, `city`, `employment`, `salary_from`, `salary_to`, `remote`, `deadline`) and UUID keys are preserved; new columns have defaults or allow `NULL`.

### ON DELETE Policies

- `vacancies.company_id → companies.id`: **`ON DELETE RESTRICT`** — protects company vacancies from accidental cascading deletion.
- `applications.vacancy_id → vacancies.id`: **`ON DELETE RESTRICT`** — preserves candidate applications and yields `409 Conflict` when trying to delete a vacancy with existing applications.
- `vacancy_skills.vacancy_id`, `vacancy_skills.skill_id`: **`ON DELETE CASCADE`** — removes junction tag rows automatically if a skill or an unapplied vacancy is deleted.
- `application_status_history.application_id → applications.id`: **`ON DELETE CASCADE`** — history rows belong strictly to their parent application.

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5.3.0 (ES modules), EJS server-side rendering
- **Database:** PostgreSQL 16 (`postgres:16-alpine` in Docker container `wt2_jobs_db`) via `pg.Pool`
- **External API:** ExchangeRate-API (`open.er-api.com`) using global `fetch`, `AbortSignal.timeout`, and an in-memory `Map` cache (10-minute TTL)
- **Testing:** Built-in `node:test` runner and Postman collection with automated assertions

## Environment Variables

Copy `.env.example` to `.env` before starting Docker or the Node.js server. Never commit `.env` to Git.

| Variable | Example Value | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port for the Express server |
| `POSTGRES_USER` | `postgres` | PostgreSQL user passed to `compose.yaml` |
| `POSTGRES_PASSWORD` | `change_me` | PostgreSQL password passed to `compose.yaml` |
| `POSTGRES_DB` | `wt2_jobs` | Database name passed to `compose.yaml` |
| `DATABASE_URL` | `postgresql://postgres:change_me@localhost:5433/wt2_jobs` | Connection string used by `db/pool.js` (`localhost:5433` maps to container port `5432`) |
| `FX_API_BASE_URL` | `https://open.er-api.com/v6/latest` | Base URL for the R8 external exchange-rate API |
| `FX_API_TIMEOUT_MS` | `5000` | Request timeout in milliseconds for `AbortSignal.timeout` |
| `FX_CACHE_TTL_MS` | `600000` | Cache TTL in milliseconds (10 minutes) for the in-memory `Map` |

> Replace `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, and the credentials in `DATABASE_URL` with the exact values configured in your local `.env`.

## Getting Started

### 1. Start PostgreSQL in Docker

Make sure Docker Desktop is running, then start the PostgreSQL container from the project root:

```powershell
docker compose up -d
docker ps
```

The container is named `wt2_jobs_db` and exposes PostgreSQL on `localhost:5433` (`5433:5432` in `compose.yaml`) to avoid conflicts with a local PostgreSQL installation on port `5432`.

To stop the database container:

```powershell
docker compose down
```

### 2. Install Dependencies and Run the Server

```powershell
npm install
npm start
```

The app starts at `http://localhost:3000`. Pressing `Ctrl+C` triggers graceful shutdown and closes the shared PostgreSQL pool (`PostgreSQL pool closed.`).

## Web Pages (SSR)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Home page |
| `GET` | `/about` | Project & student details (Variant 19, Student ID 254721) |
| `GET` | `/calculator` | Net salary calculator (A1) |
| `GET` | `/vacancies` | Vacancy list with search (`q`), filter (`employment`), `sort`, and `order` |
| `GET` | `/vacancies/new` | Create vacancy form |
| `POST` | `/vacancies` | Create vacancy (`303` redirect) |
| `GET` | `/vacancies/:id` | Vacancy details page |
| `GET` | `/vacancies/:id/edit` | Edit vacancy form |
| `POST` | `/vacancies/:id` | Update vacancy (`303` redirect) |
| `POST` | `/vacancies/:id/delete` | Delete vacancy (`303` redirect) |

## REST API Endpoints (R5–R8 & A1)

All API endpoints are mounted under `/api` and return JSON (except `204 No Content` deletes). Database errors are mapped to HTTP status codes in `lib/errors.js` (`23505` / referenced `23503` → `409 Conflict`, `22P02` / `23514` / `23502` / `22001` / `22003` / `22007` → `400 Bad Request`).

### Vacancies & Vacancy Skills (R5)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/vacancies` | List vacancies (`?q=`, `?employment=full-time\|part-time\|internship`, `?sort=`, `?order=asc\|desc`) |
| `POST` | `/api/vacancies` | Create vacancy (`201`). Accepts `companyId` or `company` name |
| `GET` | `/api/vacancies/:id` | Get vacancy (`200`). Supports `?include=external` (R8) for server-side currency conversion |
| `PUT` | `/api/vacancies/:id` | Update vacancy (`200`) |
| `DELETE` | `/api/vacancies/:id` | Delete vacancy (`204`, or `409` if referenced by applications) |
| `GET` | `/api/vacancies/:id/skills` | List skills attached to a vacancy |
| `POST` | `/api/vacancies/:id/skills` | Attach a skill (`{ "skillId": "...", "isRequired": true }`, `201`) |
| `DELETE` | `/api/vacancies/:id/skills/:skillId` | Detach a skill (`204`) |

### Companies & Skills (R5)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/companies` | List companies with `vacanciesCount` (`?q=`, `?city=`) |
| `POST` | `/api/companies` | Create company (`201`) |
| `GET` | `/api/companies/:id` | Get company by ID |
| `PUT` | `/api/companies/:id` | Update company |
| `DELETE` | `/api/companies/:id` | Delete company (`204`, or `409` if referenced by vacancies) |
| `GET` | `/api/skills` | List skills catalog (`?category=`) |
| `POST` | `/api/skills` | Create skill (`201`) |
| `DELETE` | `/api/skills/:id` | Delete skill (`204`) |

### Applications & Transactional Workflow (R6)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/vacancies/:id/applications` | List applications for a vacancy |
| `POST` | `/api/vacancies/:id/applications` | Submit application in a single transaction (`201`, `SELECT ... FOR UPDATE`, checks `status = 'open'` and `max_applications`, increments `applications_count`, inserts initial `application_status_history` row) |
| `GET` | `/api/applications` | List all applications (`?vacancyId=`, `?status=`, `?email=`) |
| `GET` | `/api/applications/:id` | Get application with full `history` array |
| `PATCH` | `/api/applications/:id/status` | Transition status atomically (`FOR UPDATE`, appends history row, rejects invalid transitions with `409`) |
| `DELETE` | `/api/applications/:id` | Delete application and decrement `applications_count` atomically (`204`) |

Allowed status transitions:
- `submitted` → `screening`, `interview`, `rejected`, `withdrawn`
- `screening` → `interview`, `offer`, `rejected`, `withdrawn`
- `interview` → `offer`, `hired`, `rejected`, `withdrawn`
- `offer` → `hired`, `rejected`, `withdrawn`
- `hired`, `rejected`, `withdrawn` → terminal states

### Analytical Report (R7)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/reports/summary` | Aggregated `JOIN` / `GROUP BY` report: `overview`, `byCompany`, `applicationsByStatus`, `topSkills`, and `byCity` |

### External Exchange-Rate API (R8)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/external/rates?from=EUR&to=KZT&amount=3200` | Converts amount on the server using `open.er-api.com`, returns ≤ 10 fields including `rate`, `convertedAmount`, `cached`, and `elapsedMs` |
| `GET` | `/api/vacancies/:id?include=external` | Enriches a vacancy response with `external` server-converted salary range (`EUR`/`USD` → `KZT`, `KZT` → `USD`) |

Error mapping for R8:
- Invalid user input (`from`, `to`, `amount`, or `include`) → `400 Bad Request` before calling the external API
- Unsupported currency / upstream `404` → `404 Not Found`
- Upstream `5xx`, unreachable host, or invalid JSON → `502 Bad Gateway`
- Timeout (`AbortSignal.timeout`) → `504 Gateway Timeout`

Caching: successful responses are cached in memory (`Map`) keyed by base currency for `FX_CACHE_TTL_MS` (default 10 minutes). Server logs print `[fx-cache] MISS <CURRENCY>` on the first request and `[fx-cache] HIT <CURRENCY>` on cached hits.

### Calculator (A1 Compatibility)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/calculate?grossSalary=100000` | Calculates net salary and deductions (preserves A1 output and error shapes) |

## Postman Collection (R9)

Files are located in `postman/`:

- **Collection:** `postman/variant-19.postman_collection.json`
- **Environment:** `postman/local.postman_environment.json` (sets `baseUrl` = `http://localhost:3000`)

How to run:
1. Open Postman → **Import** and import both files from `postman/`.
2. Select the environment **WT2 Variant 19 - Local** in the top-right selector.
3. Run folders **`1. CRUD & Domain Endpoints`**, **`2. Negative Tests (R9)`**, and **`3. Cleanup (204)`** in order via Collection Runner. Created IDs are chained via collection variables (`createdCompanyId`, `createdSkillId`, `createdVacancyId`, `createdApplicationId`).
4. To test folder **`4. External Gateway Failure`** (`502`/`504`), temporarily set `FX_API_BASE_URL=http://127.0.0.1:59999/invalid` in `.env`, restart the server, run the request, and restore `FX_API_BASE_URL=https://open.er-api.com/v6/latest`.

## Automated Tests

```powershell
npm test
```

Runs `node --test` (**36/36 tests passing**), covering:
- A1 calculator and HTTP utilities (`tests/calculator.test.js`, `tests/http-utils.test.js`, `tests/validate.middleware.test.js`)
- Vacancy service rules (`tests/items.service.test.js`)
- API and SSR routes with an in-memory repository (`tests/api.routes.test.js`, `tests/server.test.js`)
- PostgreSQL repository parameterized queries, `FOR UPDATE`, rollback, and `client.release()` via a fake pool (`tests/items.repository.test.js`)
- Exchange-rate client caching and `400` / `404` / `502` / `504` mapping (`tests/exchange-rate.client.test.js`)

## Project Structure

```text
wt2-19-alzhanov-ramazan/
├── app.js
├── compose.yaml
├── config.js
├── server.js
├── .env.example
├── controllers/
│   ├── calculator.controller.js
│   ├── items.controller.js
│   ├── jobboard.controller.js
│   └── pages.controller.js
├── db/
│   ├── pool.js
│   └── seed.sql
├── lib/
│   └── errors.js
├── middlewares/
│   ├── error-handler.js
│   ├── load-item.js
│   └── validate.js
├── models/
│   ├── applications.repository.js
│   ├── companies.repository.js
│   ├── items.repository.js
│   ├── reports.repository.js
│   └── skills.repository.js
├── postman/
│   ├── local.postman_environment.json
│   └── variant-19.postman_collection.json
├── routes/
│   ├── api.routes.js
│   ├── calculator.routes.js
│   ├── items.routes.js
│   └── pages.routes.js
├── services/
│   ├── exchange-rate.client.js
│   ├── items.service.js
│   └── jobboard.service.js
├── tests/
│   ├── api.routes.test.js
│   ├── calculator.test.js
│   ├── exchange-rate.client.test.js
│   ├── http-utils.test.js
│   ├── items.repository.test.js
│   ├── items.service.test.js
│   ├── server.test.js
│   └── validate.middleware.test.js
├── views/
├── AI_USAGE.md
└── README.md
```
