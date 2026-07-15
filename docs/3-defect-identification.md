# 3. Defect Identification — Sample Response vs. FR-05

## Sample response under review

```json
{
  "account_id": "98765",
  "account_email": "test123@gmail.com",
  "start_date": "2024-03-15T10:30:00Z",
  "end_date": "2024-03-15T10:32:00Z",
  "locale": "en",
  "text": "agile methodology",
  "suggestion_list": "agile methodology, agile methodology process, agile methodology process testing",
  "completed": "true"
}
```

Context: this was captured after selecting **"agile methodology"** — the first and
shortest suggestion in the list.

## Confirmed defects

| # | Field | Issue | Severity | Why |
|---|-------|-------|----------|--------------|
| 1 | `completed` | Value is the string `"true"`, not the boolean `true` | **Critical** | FR-05 asks for a "Boolean representing the status." A stringified boolean breaks `completed === true` checks, and worse, `"false"` is also truthy as a string, so a response that's actually incomplete could still read as complete downstream. This one's clear-cut — `"true"` and `true` are different JSON types no matter how you read the rest of the requirement. |
| 2 | `locale` | `"en"` instead of `"en-IN"` | **Critical** | The test environment is Chrome on Windows 10, physically in India (IST). FR-05 gives `en-IN` as the example format — language plus region. Just `"en"` drops the region, so this user can't be told apart from an `en-US` or `en-GB` user later on. |
| 3 | `start_date` / `end_date` | Valid ISO-8601 timestamps, but in UTC (`Z`) instead of the user's local time | **High** | Both values are properly formatted and parseable — nothing wrong with the format itself. The issue is the timezone: FR-05 asks for local time, and local time here is IST (UTC+05:30), not UTC. `Z` means zero offset, which is a different timezone than the user's. These values don't satisfy FR-05 as written, even though they're valid timestamps. The fix is to either carry the `+05:30` offset (e.g. `2024-03-15T16:00:00+05:30`) or otherwise make it unambiguously local. |
| 4 | `suggestion_list` formatting | Comma-space separated (`"a, b, c"`) instead of just comma-separated (`"a,b,c"`) | **Low** | FR-05 says "comma-separated string." The extra space is a small formatting thing, not a data-loss issue — but worth checking with whoever consumes this field, since a plain `split(',')` would leave a leading space on each item. |
| 5 | `account_id` | Comes back as a string (`"98765"`), and FR-05 doesn't say what type it should be | **Low / Informational** | Worth asking the backend team if this should be numeric instead. Not calling this a confirmed defect — a string ID is a perfectly normal design choice too. |

## Ambiguous — not a confirmed defect

| Field | What's observed | Why it's ambiguous |
|-------|-------------|--------------------------------------|
| `suggestion_list` | Has all three suggestions (`"agile methodology, agile methodology process, agile methodology process testing"`) after the user selected `"agile methodology"` | FR-05 says this field should hold "suggestions matching the value entered/selected." Here's the catch: `agile methodology` is itself a prefix of all three suggestions. Under the default prefix-match rule (FR-02), all three genuinely match that input — so getting all three back is actually consistent with FR-05 for this specific case, not automatically wrong. One response alone can't tell you whether the backend correctly computed "all three match" or whether it just always returns the full list no matter what you type. Those two behaviors look identical from this single example. **What would settle it:** submit a value that should narrow the results, like `agile methodology process`, which only two of the three suggestions start with, and check whether `suggestion_list` actually shrinks. That's exactly what the test `suggestion_list contains only suggestions matching the submitted text` checks in `tests/api/tests/response-contract.spec.js` — it's a follow-up check, not proof the original sample response is broken. Until that data exists for the real system, this stays an open question for the backend team, not a confirmed defect. |

## Not a defect

`text: "agile methodology"` correctly reflects what the user selected, and matches
FR-05's definition of the `text` field ("Text given by the user in the input
field"). No issue here.
