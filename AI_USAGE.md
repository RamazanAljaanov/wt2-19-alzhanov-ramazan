# AI Usage Disclosure

## Assignment 1 carryover

The original A1 disclosure recorded the use of OpenAI Codex for coding help and Google Gemini for planning and structure. It also credited the student with the A1 calculator, validation, storage, server, interface, testing, documentation, and repository work described in the original disclosure.

## Assignment 2

**AI tool:** GitHub Copilot (Copilot app coding agent).

Copilot assisted with applying the assignment specification, implementing the Express 5/EJS MVC structure, vacancy persistence and service rules, validation and error middleware, HTML and JSON routes, views and responsive styling, tests, and this documentation. The A1 calculator implementation in `lib/calculator.js` was retained unchanged.

The project direction specified Variant 19, the vacancy fields and salary-range rule, and that the web interface be completed after the backend. The implementation was verified with the Node.js built-in test suite and browser review of the rendered pages, validation errors, and escaped user content. The XSS demonstration used an isolated temporary data file. No external API or additional runtime dependency was introduced beyond Express and EJS.
