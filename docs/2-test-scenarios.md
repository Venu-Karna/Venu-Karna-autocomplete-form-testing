# 2. Top 10 Test Scenarios (Ranked by Risk)

| # | Scenario | Risk | Why this rank |
|---|----------|------|-----------|
| 1 | Saved `completed` field is a real boolean, not a string | **Critical** | Any code doing `if (completed)` will treat the string `"false"` as true, since a non-empty string is always truthy. This kind of bug corrupts data quietly, with nothing visible in the UI to catch it. |
| 2 | Invalid or unmatched text gets rejected on the server, not just hidden in the browser | **Critical** | If validation only lives client-side, a direct API call could save unvalidated text and break the FR-04 rule, along with anything downstream that assumes "a valid suggestion was selected." |
| 3 | `suggestion_list` only contains suggestions that actually matched, not the full static list | **Critical** | FR-05 requires this, and it's not just cosmetic — if it's wrong, anyone using `suggestion_list` to measure how well filtering works gets the same meaningless data every time. The one sample response reviewed here doesn't prove it either way (see `3-defect-identification.md`), which is exactly why it needs its own dedicated test rather than a guess based on one example. |
| 4 | `locale` is saved in full BCP 47 form (`en-IN`), not just `en` | **Critical** | Locale drives things like currency formatting and regional reporting downstream. Dropping `en-IN` to `en` quietly merges different markets — a US English user and an Indian English user become indistinguishable. |
| 5 | Prefix-match filtering (FR-02, the default) shows and hides suggestions correctly as the user types | **High** | This is the default behavior everyone hits. If filtering itself is broken, the form is unusable for every user, regardless of config. |
| 6 | Clicking a suggestion fills the input with the exact suggestion text | **High** | This is the main path for completing the form (FR-01). If the wrong or partial text lands in the input, every submission after that is wrong, even though the UI looks fine. |
| 7 | Match-anywhere filtering (FR-03) only kicks in when the admin config is on, and doesn't leak into default behavior | **High** | Since this is admin-configurable, a bug here changes behavior for everyone on that config, with no code deploy needed. Easy to miss if testing only covers the default config. |
| 8 | Editing a selected suggestion clears the previous valid selection | **Medium** | Edge case between FR-01 and FR-04. If someone clicks a suggestion, then adds one character, the app could still treat it as "selected" instead of re-checking the new text. |
| 9 | Keyboard-only flow works end to end (Tab to a suggestion, Enter to select, Enter to submit, Escape to clear) | **Medium** | This matters for accessibility and for real users relying on assistive tech. It doesn't corrupt any data if it fails, but it does lock out a whole group of users. |
| 10 | Timestamps (`start_date`, `end_date`) are actually in local time, not silently UTC | **Medium** | Lower than the others because the values are still valid and in the right order (end after start) — this is a spec mismatch, not lost data, and it's a straightforward fix once someone notices. |

**How this ranking works:** bugs that silently corrupt data (wrong types, wrong
locale, a suggestion list that looks filtered but isn't) rank above bugs that are
functionally broken but obvious (filtering not working — anyone would notice right
away). Those, in turn, rank above accessibility gaps and format-only mismatches that
don't actually lose any data.
