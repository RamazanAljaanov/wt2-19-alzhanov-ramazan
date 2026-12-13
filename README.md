# Assignment 1 — Variant 19: Job Board and Internships

## Project domain

Variant 19's A1 calculator is a net-salary estimator for candidates comparing **Job Board and Internships** offers. It estimates monthly take-home pay after pension contributions, medical insurance, and income tax for full-time, part-time, or internship roles. The variant's main resource is `Vacancy`, but vacancy listings and applications are assigned to later course layers; they are intentionally not added to this A1 calculator.

## Requirements and installation

- Node.js 24 LTS or newer
- No third-party runtime dependencies

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Start the development server with automatic restarts using `npm run dev`. Run tests with `npm test`.

The server creates `data/history.json` with an empty JSON array when the file is missing. `data/seed.json` contains the owner name and student ID alongside a sample calculation record; it is never imported into calculation history.

## Environment variables

`PORT` sets the HTTP server port and defaults to `3000`; it must be an integer from `0` through `65535`. `.env.example` provides a sample setting. The app does not load `.env` automatically: set the variable in the shell before `npm start`, or use Node's `--env-file` option with a copied `.env` file.

```powershell
$env:PORT = "8080"; npm start
```

```sh
PORT=8080 npm start
```

## Variant 19 requirements and project decisions

**Variant card requirements:** Variant 19 A1 is a take-home-pay calculator for job and internship offers; vacancy CRUD is left for its later assignment layer. Pension is 10% of gross salary, medical insurance is 2%, and income tax is 10% of `max(gross salary - pension - medical insurance - standard deduction, 0)`. The card requires the standard deduction to come from `config.js` but does not state its amount. Therefore, **0.00 is the project's configuration default**, not a value specified by the variant card; it is not a form or query input. Gross salary accepts non-negative amounts up to 10,000,000 with up to two decimals, and the same bounds are expressed in the browser and enforced strictly by the server. Calculation intermediates retain full precision and only returned amounts are rounded to cents.

**Project decision:** The result UI labels income tax as **“Налог не начислен”** when the calculated `incomeTax` is exactly zero, and **“Налог начислен”** when `incomeTax` is greater than zero. The badge uses both distinct colors and visible text (and is announced as a status). This is an application presentation choice, not a salary category or rule specified by the Variant 19 card. No currency is inferred.

## Routes

| Method | Path | Purpose and response |
|---|---|---|
| `GET` | `/` | Job-offer salary calculator, latest result, and newest 10 history entries as HTML |
| `GET` | `/style.css` | Responsive stylesheet |
| `GET` | `/app.js` | Matching client-side gross-salary validation |
| `POST` | `/calculate` | URL-encoded form; HTML `200` on success, HTML `400` with field errors and retained input, `413` over 10 KiB |
| `GET` | `/api/calculate?grossSalary=...` | JSON `{ input, result, calculatedAt }`; validation errors return `400` with `{ error: "ValidationError", details }` |
| `GET` | `/api/history?limit=1..100` | Direct JSON array, newest first; default limit is 20 |
| `DELETE` | `/api/history` | Clear history; `204` with no response body |
| `GET` | `/about` | Project domain, variant, and student identity |

A successful form result shows **Calculate again** and **Last 10 calculations** links. The HTML page lists only the newest 10 entries; the JSON history endpoint retains its default limit of 20.

Malformed request targets return a controlled `400`; unknown routes return `404` (JSON for `/api/...`, HTML otherwise). A known route with an unsupported method returns `405` with an `Allow` header. Each completed request is logged as one plain-text line: `<ISO timestamp> <method> <path> <status> <elapsed>ms`. Calculation history records use exactly `{ id, input, result, createdAt }`; writes are serialized and up to 100 newest records are retained.

## Evidence screenshots

These screenshots were captured from the running application:

- Desktop job-offer calculator form: [calculator-form.png](docs/screenshots/calculator-form.png)
- Successful take-home-pay estimate: [successful-result.png](docs/screenshots/successful-result.png)
- Form validation response (`400`): [validation-error.png](docs/screenshots/validation-error.png)
- API calculation JSON response in the browser: [api-calculation.png](docs/screenshots/api-calculation.png)
- API request and `200 OK` JSON response in Postman's Lightweight API Client: [postman-api-calculation.png](docs/screenshots/postman-api-calculation.png)
- Responsive layout at a 360px viewport: [mobile-360.png](docs/screenshots/mobile-360.png)

The Postman screenshot records a real request to `/api/calculate?grossSalary=850000` and its successful JSON response. A browser check at 360 CSS pixels confirmed the form uses one column without horizontal overflow.

The student name and Student ID are shown in the page footer and `/about`, and in the separate seed owner record.

## Seed record

`data/seed.json` labels the sample record owner separately from the nested calculation record. The nested record retains the required `{ id, input, result, createdAt }` shape. It is illustrative and is not copied into `data/history.json`.

## AI usage

See [AI_USAGE.md](AI_USAGE.md) for the disclosure of AI assistance.
