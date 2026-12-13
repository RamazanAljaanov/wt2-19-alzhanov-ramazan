# AI Usage Disclosure

**AI Tools Used:** OpenAI Codex - help for with code, Google Gemini - help for plan and structure etc.

## AI Work Side
- **Planning & Structure:** Assisted in breaking down Assignment 1 requirements for Variant 19 (Job Board and Internships — Net Salary Calculator) and organizing the modular project structure
- **Technical Reference:** Provided reference patterns for streaming request body reading (10 KB payload limit) and HTTP error handling (`400`, `404`, `405`, `413`).
- 

## My Work Side
- **Repository & Git Workflow:** Initialized the `wt2-19-alzhanov` repository, configured `package.json` with zero runtime dependencies, organized meaningful commits on branch `a1`, and prepared the merge into `main` with tag `a1-final`.
- **Core Logic & Server Integration:** Implemented, reviewed, and debugged the pure calculator (`lib/calculator.js`), server-side validation (`lib/validate.js`), async JSON file storage with a write queue (`lib/storage.js`), and HTTP routing (`server.js`).
- **UI, Manual Testing & Documentation:** Built and styled the responsive frontend (`public/index.html`, `public/about.html`, `public/style.css`, `public/app.js`), tested all web routes and API endpoints in Postman and the browser (including 360px mobile layout), captured screenshots, and wrote `README.md`.
- **Testing:** test scenarios for `tests/calculator.test.js`, `tests/http-utils.test.js`, and `tests/server.test.js` using Node.js built-in `node:test` and `node:assert`, including boundary cases for zero taxable income and high-income brackets.