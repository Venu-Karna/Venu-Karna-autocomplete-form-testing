# 4. Detailed Test Cases

These test cases are automated in `tests/ui/tests/autocomplete-form.spec.js` (UI)
and `tests/api/tests/response-contract.spec.js` (API). Each one below links to
where it's automated.

---

### TC-01 — Prefix filtering hides suggestions that don't match

- **Preconditions:** Admin config set to default (prefix-match mode). User is
  logged in and on the Autocomplete Form.
- **Test Steps:**
  1. Click the text input.
  2. Type `process` character by character.
  3. Look at the suggestion list.
- **Expected Result:** All three suggestions disappear, since none of them start
  with `process` (it only shows up mid-string).
- **Test Data:** Input text: `process`
- **Automated in:** `Suggestion Filtering › prefix mode: typing "process" hides all suggestions`

---

### TC-02 — Typing text that matches no suggestion gets rejected on submit

- **Preconditions:** User on the Autocomplete Form, input field empty.
- **Test Steps:**
  1. Type `completely unrelated input` into the input field.
  2. Click **Next**.
- **Expected Result:** The error message ("Error: Invalid input. Please select a
  valid suggestion.") shows up. The success message does not. Nothing gets saved as
  complete.
- **Test Data:** Input text: `completely unrelated input`
- **Automated in:** `Form Submission › free-typed text that does not match any suggestion shows the error message`

---

### TC-03 — Clicking a suggestion fills the input with the exact text

- **Preconditions:** User on the Autocomplete Form, all three suggestions visible.
- **Test Steps:**
  1. Click the suggestion `agile methodology process testing`.
  2. Check the value in the input field.
- **Expected Result:** Input field shows exactly `agile methodology process
  testing` — no truncation, no partial match, no extra spaces.
- **Test Data:** Suggestion clicked: `agile methodology process testing`
- **Automated in:** `Suggestion Selection › clicking a suggestion populates the input field exactly`

---

### TC-04 — Valid selection and submit returns success with a correctly-typed response

- **Preconditions:** User on the Autocomplete Form.
- **Test Steps:**
  1. Click the suggestion `agile methodology`.
  2. Click **Next**.
  3. Check the saved record (GET or the POST response).
- **Expected Result:** HTTP 200. Success message shows. The saved record matches
  the FR-05 schema, and `completed` is the boolean `true`, not the string `"true"`.
- **Test Data:** Suggestion selected: `agile methodology`
- **Automated in:** `Form Submission › valid suggestion selection + Next shows the success message` and `... payload carries a boolean completed flag`

---

### TC-05 — `suggestion_list` only has suggestions that match the submitted text (API)

- **Preconditions:** API reachable, filter mode set to prefix.
- **Test Steps:**
  1. Submit `{ "text": "agile methodology process" }` via `POST /api/responses`.
  2. Check the `suggestion_list` field in the response.
- **Expected Result:** `suggestion_list` equals `"agile methodology process, agile
  methodology process testing"` — the two suggestions that start with the
  submitted text, and nothing else. `agile methodology` should NOT be in there.
- **Test Data:** `text = "agile methodology process"`
- **Automated in:** `API - FR-05 Data Contract › suggestion_list contains only suggestions matching the submitted text`

---

### TC-06 — Server rejects unmatched text, not just the browser (API)

- **Preconditions:** API reachable.
- **Test Steps:**
  1. Send `POST /api/responses` with `{ "text": "not a real suggestion" }`
     directly, skipping the UI.
- **Expected Result:** HTTP 400, not 200. Response body has an error message.
  Nothing gets saved as `completed: true`.
- **Test Data:** `text = "not a real suggestion"`
- **Automated in:** `API - Negative cases › rejects submission when text does not match any suggestion`

---

### TC-07 — `locale` is saved with the full BCP 47 region tag

- **Preconditions:** API reachable. Simulated client locale is `en-IN`.
- **Test Steps:**
  1. Submit a valid suggestion with `locale: "en-IN"` in the request.
  2. Check the saved `locale` field.
- **Expected Result:** Saved `locale` is `en-IN`, matching `^[a-z]{2,3}-[A-Z]{2}$` —
  not just `en`.
- **Test Data:** `locale = "en-IN"`
- **Automated in:** `API - FR-05 Data Contract › locale matches IETF BCP 47 with a region subtag`

---

### TC-08 — Keyboard-only flow: Tab to a suggestion, Enter to select, Enter to submit

- **Preconditions:** User on the Autocomplete Form. No mouse used at any point in
  this test.
- **Test Steps:**
  1. Tab into the input field.
  2. Keep pressing Tab until focus lands on the second suggestion
     (`agile methodology process`).
  3. Press Enter to select it.
  4. Move back to (or stay on) the input, press Enter to submit.
- **Expected Result:** Input shows `agile methodology process` after step 3.
  Success message shows after step 4. No mouse or pointer events needed anywhere.
- **Test Data:** Target suggestion: `agile methodology process`
- **Automated in:** `Tab Navigation` and `Keyboard Interaction` describe blocks

---

### TC-09 — Escape clears the input and brings back all suggestions

- **Preconditions:** User on the Autocomplete Form, with a partial query already
  typed that's narrowed the list.
- **Test Steps:**
  1. Type `agile methodology process` (narrows the list to 2 suggestions).
  2. Press Escape.
- **Expected Result:** Input is cleared. All three suggestions show up again. Any
  error or success message is hidden.
- **Test Data:** Input text before Escape: `agile methodology process`
- **Automated in:** `Keyboard Interaction › Escape clears the input and resets suggestion visibility`

---

### TC-10 — A broken backend response is caught by schema validation (API)

- **Preconditions:** A mock endpoint returning a known-bad response (missing
  fields) is reachable — this checks that the validator itself catches real
  problems, not just the happy path.
- **Test Steps:**
  1. `GET` a response that's missing `account_email`, `suggestion_list`, and
     `completed`.
  2. Run schema validation (Ajv) against the FR-05 schema.
- **Expected Result:** Validation returns `valid: false`, with `required` errors
  naming exactly those three missing fields.
- **Test Data:** Response body missing `account_email`, `suggestion_list`,
  `completed`.
- **Automated in:** `API - Negative cases › flags a response with missing required fields`

---

### TC-11 — Editing a selected suggestion invalidates it

- **Preconditions:** User on the Autocomplete Form.
- **Test Steps:**
  1. Click the suggestion `agile methodology` (input fills in exactly).
  2. Add one extra character (e.g. `!`) to the input.
  3. Click **Next**.
- **Expected Result:** The submission is treated as free text (`agile
  methodology!`), which doesn't match any suggestion — error message shows, not
  success.
- **Test Data:** Input value after editing: `agile methodology!`
- **Automated in:** `Suggestion Selection › selecting a suggestion then editing it invalidates the prior selection`

---

### TC-12 — Match-anywhere mode (FR-03) shows suggestions with the typed text anywhere in them

- **Preconditions:** Admin config switched to match-anywhere mode.
- **Test Steps:**
  1. Type `process` into the input field.
  2. Look at the suggestion list.
- **Expected Result:** All three suggestions stay visible, since all three contain
  `process` somewhere in the string (unlike prefix mode, where they'd all
  disappear — see TC-01).
- **Test Data:** Input text: `process`; config: `filterMode = "anywhere"`
- **Automated in:** `Suggestion Filtering › anywhere mode: typing "process" keeps all three`

---

### TC-13 — A bad timestamp format is caught by schema validation (API)

- **Preconditions:** A mock endpoint returning a known-bad response (a `start_date`
  that isn't ISO-8601) is reachable.
- **Test Steps:**
  1. `GET` a response where `start_date` is `"15/03/2024 10:30 AM"` instead of an
     ISO-8601 timestamp.
  2. Run schema validation (Ajv, `format: "date-time"`) against the FR-05 schema.
- **Expected Result:** Validation returns `valid: false`, with a `format` error on
  `/start_date` specifically.
- **Test Data:** `start_date = "15/03/2024 10:30 AM"`
- **Automated in:** `API - Negative cases › flags a response with an invalid (non-ISO-8601) timestamp format`
