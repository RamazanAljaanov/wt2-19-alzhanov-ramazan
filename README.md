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


# Worklane — Assignment 3, Variant 19

Worklane is a server-rendered job board for **Job Board and Internships**. It supports vacancy CRUD, keyword search, employment filtering and sorting, alongside the A1 net-salary calculator.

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

