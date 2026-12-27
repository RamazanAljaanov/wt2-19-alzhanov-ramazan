# AI Usage Disclosure

## Assignment 1 carryover

The original A1 disclosure recorded the use of OpenAI Codex for coding help and Google Gemini for planning and structure. It also credited the student with the A1 calculator, validation, storage, server, interface, testing, documentation, and repository work described in the original disclosure.

## Assignment 2

**AI tool:** GitHub Copilot (Copilot app coding agent).

Copilot assisted with applying the assignment specification, implementing the Express 5/EJS MVC structure, vacancy persistence and service rules, validation and error middleware, HTML and JSON routes, views and responsive styling, tests, and this documentation. The A1 calculator implementation in `lib/calculator.js` was retained unchanged.

The project direction specified Variant 19, the vacancy fields and salary-range rule, and that the web interface be completed after the backend. The implementation was verified with the Node.js built-in test suite and browser review of the rendered pages, validation errors, and escaped user content. The XSS demonstration used an isolated temporary data file. No external API or additional runtime dependency was introduced beyond Express and EJS.



## Assignment 3 — PostgreSQL, Transactions, External API, and Postman

- **Date:** December 2026
- **Tool:** Gemini
- **How AI was used:**
  - Assisted with planning and writing PostgreSQL integration code (`db/pool.js`, graceful shutdown, `mapDbError` error mapping, and parameterized SQL repositories for vacancies, companies, skills, applications, and `JOIN`/`GROUP BY` summary reports).
  - Helped implement transactional application submission and status transitions (`SELECT ... FOR UPDATE`, `BEGIN`/`COMMIT`/`ROLLBACK`, `applications_count` sync, and `application_status_history` logging).
  - Helped troubleshoot Postman request configuration (`form-data` vs `raw JSON`, UUID placeholders, and `409` max-applications checks) and PowerShell path issues.
  - Assisted with migrating A2 unit/route tests (`tests/api.routes.test.js`, `tests/items.repository.test.js`, `tests/server.test.js`) from JSON files to in-memory and fake-pool tests.
  - Generated the R8 exchange-rate API client (`services/exchange-rate.client.js`) with `AbortSignal.timeout`, `Map` caching, and `400`/`404`/`502`/`504` error mapping, plus `tests/exchange-rate.client.test.js`.
  - Helped draft the R9 Postman collection (`postman/variant-19.postman_collection.json`), local environment (`postman/local.postman_environment.json`), and documentation updates for `README.md`.
- **Verification and ownership:**
  - Configured Docker Desktop, `.env`, and `compose.yaml` locally and verified container connectivity with both Node.js and pgAdmin.
  - Manually executed positive and negative API tests in Postman (including `201`/`200`/`204`, `400`, `404`, `409` limit/duplicate/referenced delete, and `502` with an unreachable `FX_API_BASE_URL`).
  - Verified R8 caching logs (`[fx-cache] MISS` → `HIT`) and response speed improvement across repeated requests.
  - Ran `npm test` locally (**36/36 passing**) and committed each stage separately on branch `a3`.
