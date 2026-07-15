# 8. Architecture Discussion

## Why Playwright (JS)

Playwright-first with a JS/TS stack is my usual choice, and it fits this assignment
well too — keyboard interaction, checking DOM state (the `.hidden` class toggling
on suggestions), and API testing are all things Playwright handles natively through
its `Page`/`Locator` API and its built-in request context. No need for a second HTTP
library just for the API tests. Using one framework for both UI and API also keeps
setup simple — `playwright test --project=ui` or `--project=api`.

## Why a local mock server instead of testing against https://test.com/autocomplete-form

The URL in the brief, `https://test.com/autocomplete-form`, isn't a real, working
site — `test.com` is a placeholder used to describe where the form would live, not
an actual deployed app with a backend behind it. Pointing Playwright at that URL
wouldn't give you a runnable suite. It would either fail to resolve or hit some
unrelated site that has nothing to do with this spec.

That leaves two options:

1. Write test scripts that describe what should happen, but that have never
   actually been run against anything.
2. Build a small, honest reference version of the HTML and the FR-01 to FR-05
   contract, and run the tests against that for real.

I went with option 2. It's a stronger deliverable — running the suite actually
caught two real bugs in the generated tests (see `7-ai-reflection.md`), and it
gives whoever reviews this something they can clone and run, not just read. The
mock server implements FR-05 correctly on the happy path — a real boolean
`completed`, a proper `en-IN` locale, a `suggestion_list` that's actually scoped
right. The known bugs from the sample response only show up on dedicated
`/api/responses-malformed/*` endpoints, used by the negative tests, so the normal
flow doesn't accidentally bake in known bugs as if they were correct behavior. To
be clear: this mock server is a test harness, not a claim about how the real
production system works. See the README's note on the mock server for how to point
this suite at a real environment later (just change `baseURL` in
`playwright.config.js` and remove the `webServer` block).

## Page Object Model (POM)

`AutocompleteFormPage` holds every locator and interaction — typing, clicking a
suggestion, selecting by keyboard, submitting, reading which suggestions are
visible — behind named methods. Tests read like plain descriptions of behavior
(`form.clickSuggestion(...)`, `form.submitViaEnterKey()`) instead of a pile of raw
selectors. It also means if the real app's markup ends up different from the HTML
in the brief, only `AutocompleteFormPage.js` needs to change, not every test.

## Keeping FR-02 and FR-03 separate in tests

Filter mode (prefix vs. match-anywhere) is admin-configurable, and admin config is
out of scope to build — but its effect on the form isn't out of scope to test. So
the mock server has a small `POST /api/config` endpoint just for this. Each test
that needs a specific mode sets it explicitly instead of assuming a default, so
tests don't depend on running order or leak state into each other. That matters
here since `playwright.config.js` runs tests in parallel by default.

## Why Ajv instead of checking each field by hand

The FR-05 contract lives in one JSON Schema file
(`tests/api/schemas/response-schema.json`), checked with Ajv, instead of a long list
of `expect(body.x).toBe(...)` lines. This gives one clear definition of what a
valid response looks like, used by both the positive and negative tests, and it
gives you a proper list of errors (`validate.errors`) you can check against — so a
negative test can confirm it's failing for the right reason (missing `completed`,
not some unrelated field).

## What a real production version would need

- A real backend, not a mock. This mock server only exists to make the assignment
  runnable — it's not a proposal for how production should work.
- More browsers in `playwright.config.js` (Firefox, WebKit) — currently just
  Chromium, matching the test environment described in the brief.
- A proper BCP 47 validator instead of the regex used here. The current pattern
  covers the common `language-REGION` case (`en-IN`), but not the full spec (script
  subtags, variants, and so on).
- Visual regression checks and something like axe-core for accessibility, on top of
  the keyboard-navigation tests already in this suite.
- CI setup (GitHub Actions or similar) running `npm ci && npx playwright install
  --with-deps && npm test` on every pull request. Left out of this submission on
  purpose, but it's the obvious next step for this repo.
