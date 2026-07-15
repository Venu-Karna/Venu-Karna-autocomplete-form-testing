# Autocomplete Form — QA Automation Assignment

This repo has the test strategy, docs, and automation (UI + API) for the
Autocomplete Form described in the assignment brief.

## What's in this repo

```
├── README.md                        ← you are here
├── docs/
│   ├── 1-requirement-analysis.md    ← ambiguities, assumptions, scope
│   ├── 2-test-scenarios.md          ← top 10 scenarios, ranked by risk
│   ├── 3-defect-identification.md   ← sample response vs. FR-05, discrepancy table
│   ├── 4-test-cases.md              ← 13 detailed test cases (UI + API)
│   ├── 7-ai-reflection.md           ← AI tool usage, modifications, limitations
│   └── 8-architecture-discussion.md ← why this stack/structure
├── mock-server/                     ← reference implementation so tests are
│   │                                   actually runnable (see note below)
│   ├── server.js
│   └── public/ (index.html, app.js)
├── tests/
│   ├── ui/
│   │   ├── pages/AutocompleteFormPage.js   ← Page Object Model
│   │   ├── tests/autocomplete-form.spec.js
│   │   └── config/environment.js
│   └── api/
│       ├── schemas/response-schema.json    ← FR-05 contract as JSON Schema
│       └── tests/response-contract.spec.js
├── prompts/                         ← prompt(s) used with the AI tool
├── transcript/                      ← AI conversation transcript
├── playwright.config.js
└── package.json
```

## A note on the mock server

`https://test.com/autocomplete-form` from the assignment doesn't go anywhere real —
it's a placeholder URL. So instead of writing test scripts that only look right on
paper, this repo has a small local server (`mock-server/`) that implements the HTML
structure and the FR-01 to FR-05 contract from the brief. That way the whole suite
can actually be installed and run, not just read. See `docs/8-architecture-discussion.md`
for more on why, and `docs/3-defect-identification.md` for how the mock reproduces
the sample response's known bugs only in dedicated negative-test endpoints, not in
the normal happy-path flow.

**To point this suite at a real environment instead:** change `baseURL` in
`playwright.config.js` and remove the `webServer` block (it currently auto-starts
`mock-server/server.js` before tests run).

## Prerequisites

- Node.js 18 or later
- npm (comes with Node.js)
- Internet access to `registry.npmjs.org` for installing packages, and to
  `cdn.playwright.dev` if you need to download a browser binary (see Limitations
  below)

## Installation

```bash
npm install
npx playwright install chromium   # UI suite needs a browser binary
```

> If your network blocks outbound access, `npx playwright install` may fail to
> download the browser binary. The API suite (`npm run test:api`) doesn't need a
> browser at all and runs fine either way — this was confirmed while building this
> submission.

## Running the Mock Server

Playwright starts the mock app for you before any test run, so you don't need to
start it manually. If you want to run it on its own (to try the form in a browser):

```bash
npm run start:mock
# then open http://localhost:4173
```

## Running UI Tests

```bash
npm run test:ui       # headless Chromium
npm run test:headed   # same tests, visible browser — good for debugging
npm run report        # open the last HTML report
```

## Running API Tests

```bash
npm run test:api      # schema and contract checks, no browser needed
```

## Running Everything

```bash
npm test               # both the ui and api projects
```

All of the commands above start the mock app (`node mock-server/server.js`) on
`http://localhost:4173` automatically, and reuse it if it's already running.

## Dependencies

- `@playwright/test` — runs the UI and API tests
- `express` — the mock reference server
- `ajv` / `ajv-formats` — checks the FR-05 data contract against a JSON Schema

## Assumptions

Full reasoning is in `docs/1-requirement-analysis.md`. Short version:

- A "valid" FR-04 submission is text that exactly matches one of the three
  suggestions. Anything else gets rejected.
- FR-02/FR-03 filtering is treated as case-insensitive, since the brief doesn't say
  either way.
- The `locale` field should be the full BCP 47 tag with a region, e.g. `en-IN`, to
  match the test environment (India, IST).
- Editing a suggestion after selecting it clears that selection, and the edited text
  goes through FR-04 validation again.

## Limitations

- The UI suite (Chromium) couldn't be run in the sandbox used to build this
  submission, because it blocks outbound access to the Playwright browser-binary
  CDN. The test code itself is complete — run it with
  `npx playwright install chromium && npm run test:ui` in a normal network.
- The API suite (`npm run test:api`) was run against the mock server while building
  this: **12 of 12 tests passed** (see `docs/7-ai-reflection.md` for two bugs that
  came up and got fixed along the way).
- The BCP 47 locale check is a regex for the common `language-REGION` case (like
  `en-IN`), not the full BCP 47 spec (script subtags, variants, etc.) — noted as a
  scope limit in `docs/8-architecture-discussion.md`.
- There's no real backend at `https://test.com/autocomplete-form`. All automation
  runs against the local mock server built for this submission (see the note above
  and `docs/8-architecture-discussion.md`).

## Where to find each assignment deliverable

| Assignment task | Location |
|---|---|
| Top 10 test scenarios, ranked | `docs/2-test-scenarios.md` |
| FR-05 discrepancy analysis | `docs/3-defect-identification.md` |
| Detailed test cases (8+ required) | `docs/4-test-cases.md` (13 provided) |
| Playwright UI scripts (POM) | `tests/ui/` |
| API automation scripts | `tests/api/` |
| AI usage reflection | `docs/7-ai-reflection.md` |
| Prompt file(s) | `prompts/` |
| AI conversation transcript | `transcript/` |
