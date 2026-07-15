# 1. Requirement Analysis

## Scope

The system under test is a single-page Autocomplete Form, reached after login, at
`https://test.com/autocomplete-form`. It has:

- A text input (`#input-field`)
- A static list of three suggestions (`.suggestions li`), all sharing the prefix
  `agile methodology`
- A `Next` button that sends the response to a REST API
- Error and success messages shown on the page
- A backend data contract (FR-05) that describes what gets saved

Login and admin config are out of scope. But one admin setting does matter here:
whether filtering is prefix-match or match-anywhere (FR-02/FR-03), since it changes
what the user actually sees.

## Ambiguities and assumptions found while reading the brief

A few things in the spec aren't fully spelled out. Rather than guess quietly, here's
what was assumed and why. These assumptions shape the risk ranking and the test
design later on.

1. **What counts as a "valid" submission (FR-04).** The brief says a successful
   submission returns HTTP 200, and a bad one shows the error message — but it never
   says what makes input valid in the first place. Based on the suggestion list and
   the error text ("select a valid suggestion"), the assumption here is: the typed
   text has to exactly match one of the three suggestions. Anything else gets
   rejected. This is tested directly in TC-02 and TC-06.
2. **"Local time" vs. the sample response's UTC timestamps.** FR-05 asks for
   `start_date`/`end_date` in the user's local time, but the sample response uses
   `Z`-suffixed UTC timestamps. Those values are valid, well-formed ISO-8601
   timestamps — nothing wrong with the format. The problem is the timezone: `Z`
   means UTC, not the user's local time (IST, UTC+05:30). This is treated as a
   confirmed issue, not just an assumption — see `3-defect-identification.md`.
3. **What `suggestion_list` means.** "Comma-separated string of suggestions
   matching the value entered/selected" is read here as: whichever suggestions were
   still visible at the moment the user selected or submitted. Worth noting though —
   the sample response alone can't prove this field is wrong. The value selected in
   that example, `agile methodology`, is a prefix of all three suggestions, so
   getting all three back is actually consistent with this reading of FR-05. See the
   write-up in `3-defect-identification.md` for the full reasoning and what would
   need to be checked to settle it either way.
4. **Case sensitivity.** Not mentioned anywhere for FR-02/FR-03. Assumed
   case-insensitive, since that's the usual default for this kind of UX, and flagged
   as something to verify rather than just assume in production.
5. **Locale precision.** The example given, `en-IN`, has a region in it. Since the
   test environment is Chrome, English, on a Windows 10 machine physically located
   in India, the locale saved should be the full `en-IN`, not just `en`.
6. **Editing a selected suggestion.** Not covered in the brief. Assumed that once
   the input text no longer matches the selected suggestion exactly, it goes back to
   being free text, and free text that doesn't match anything fails FR-04
   validation. This has its own test case.

## Data the UI can't show you

Some of FR-05 depends on things you can't see just by looking at the page:
`account_id`/`account_email` come from the login session, `start_date` gets
captured on page load, and `locale` comes from the browser or OS. UI testing can
confirm what's displayed, but checking what's actually saved needs the API tests
too — that's why this repo has both suites.

## Additional Quality Considerations

The functional requirements don't mention accessibility or performance at all, but
both matter for a real release, so they're worth noting here even though they're
outside the automation in this submission.

**Accessibility**

- **Keyboard-only navigation.** The form needs to work without a mouse — reaching
  the input, moving through the suggestions, and getting to `Next`, all in a
  sensible order. Covered by the Tab Navigation and Keyboard Interaction tests in
  the UI suite.
- **Focus visibility.** Whatever has keyboard focus — the input, a suggestion, the
  button — needs a visible outline so a keyboard user knows where they are. The
  reference app has a visible focus outline on suggestions; a production build
  should check this against the actual design system rather than just rely on the
  browser default.
- **Label association.** The `<label for="input-field">` and `id="input-field"`
  pairing in the given HTML is correct and should stay that way — screen readers
  need it to announce what the field is for.
- **Screen reader support.** The suggestions are plain `<li>` elements with no role
  telling a screen reader they're selectable options, and the error/success
  messages have no `aria-live` region to announce when they appear. A real build
  should add ARIA roles (`role="listbox"` / `role="option"`) and
  `aria-live="polite"` on the messages, so this isn't only usable by sighted users.

**Performance**

- **Suggestion filtering speed.** Filtering is assumed to happen client-side
  against a small, fixed list, so speed isn't a concern at this scale. If a
  production version calls the server on every keystroke, debouncing and a clear
  response-time target become real requirements.
- **Form submission speed.** FR-04 doesn't say anything about how long submission
  should take, or what the UI should show while waiting (a loading state on `Next`,
  for example). Worth raising with product/design before this goes live.
- **Scaling to a large suggestion list.** The example only has three suggestions,
  but a real list will likely be much bigger. Both filter modes get slower as the
  list grows, and match-anywhere (FR-03) doesn't benefit from prefix indexing the
  way prefix-match (FR-02) does. If the real suggestion set is large, FR-03 may need
  proper search infrastructure instead of a simple scan.
