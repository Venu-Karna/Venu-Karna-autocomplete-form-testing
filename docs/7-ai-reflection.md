# 7. AI Reflection

The assignment brief allows AI tools, so I used one throughout — Claude, from
Anthropic. Everything below is what it was used for, what I changed, and where it
fell short.

## Tools Used

Claude (Anthropic), used through the chat interface for requirement analysis, test
design, writing the Playwright and API test code, and drafting these docs. No other
AI tool was used.

## Usage Areas

- Brainstorming and drafting the requirement analysis — working through what
  counts as a "valid" FR-04 submission, what "local time" means for
  `start_date`/`end_date`, and so on.
- Comparing the sample API response against FR-05, field by field, to find
  discrepancies.
- Writing the first drafts of the UI tests (Playwright, Page Object Model) and the
  API tests (Playwright's request context plus Ajv for schema checks).
- Building a small mock server and front-end so the tests would run against
  something real, since `https://test.com/autocomplete-form` isn't a real endpoint.
- Drafting and reviewing this documentation.

Every one of these outputs got reviewed, corrected, or rewritten before it made it
into this repo — none of it went in as-is.

## Modifications Made

The clearest proof of this: I actually ran the generated test suite, and two tests
failed the first time. Both got fixed after looking at why, not just re-generated:

1. **The `end_date is not earlier than start_date` test used a hardcoded future
   date** (`2026-07-13T10:30:00+05:30`). When I ran it, the server's real "now"
   for `end_date` came out earlier than that hardcoded value, so the test failed
   for a silly reason — it was checking against a fixed date instead of something
   relative to when the test actually runs. Fixed by changing `start_date` to
   `new Date(Date.now() - 5000).toISOString()`. This is a pattern worth watching
   for with AI-generated test data: hardcoded dates look fine until you actually run
   the test.

2. **The "anywhere mode" filtering test didn't make sense as written.** It sent
   `text: "process"` — a partial string, not a full suggestion — and expected a
   `suggestion_list` back. But per FR-04, only text that exactly matches one of the
   three suggestions is valid, so `"process"` alone gets rejected with a 400, and
   `body.suggestion_list` came back `undefined`, which threw an error in the test
   itself. I rewrote it to submit a complete, valid suggestion
   (`"agile methodology process"`) under anywhere-mode config instead, and check
   that `suggestion_list` stays correctly scoped rather than falling back to the
   full list — that's the real risk worth testing here. This also made something
   clear that's now called out in the requirement analysis: since every suggestion
   in this dataset shares the same prefix, prefix-mode and anywhere-mode give
   identical results for any complete, valid submission. The two modes only differ
   while the user is still typing, which is a UI thing, not something you can see
   in the saved API data.

3. **Cleaned up some test names for clarity.** An early draft had a test called
   something like "suggestions filter correctly," without saying which mode. Split
   into separate, clearly-named cases (TC-01 and TC-12) so a failure tells you
   straight away which filter mode broke.

4. **The first draft of the defect report called `suggestion_list` a confirmed
   Critical defect. That wasn't right, and got corrected.** The reasoning at first
   was: "the field should only have matching suggestions, all three show up, so
   it's a bug." Looking again at FR-05 against the actual value selected
   (`agile methodology`, which is a prefix of all three suggestions), that doesn't
   hold up — getting all three back is exactly what you'd expect from FR-02's
   default prefix-match rule for that input. One response can't tell you whether the
   backend correctly matched all three, or whether it just always returns
   everything. I downgraded this from a confirmed defect to a clearly-labeled
   ambiguity in `3-defect-identification.md`, with the reasoning written out and a
   concrete way to check it properly. This is a good example of jumping to "this
   looks wrong" without checking whether the specific input could legitimately
   produce that output.

5. **The first draft of the top-10 risk scenarios read like generic QA
   boilerplate** — things like "verify the form works correctly" or "check error
   handling," without saying which requirement or why it mattered. Rewrote each one
   to name the actual FR and give a real reason for its rank (for example, why a
   type bug in `completed` ranks above a filter that's visibly broken — see the
   ranking note in `2-test-scenarios.md`). Generic scenarios aren't wrong exactly,
   they just don't tell you much on their own.

## AI Limitations

The first draft of the API suite mixed up two different things: what happens while
the user is still typing (client-side, before submitting) and what actually gets
saved on submission. It wrote a test that tried to prove "anywhere mode" and
"prefix mode" behave differently by sending a partial string straight to the save
endpoint — but the two modes only actually differ during typing. By the time
something reaches the API as a submission, it has to be a complete, valid
suggestion, and for this dataset prefix-match and substring-match give the same
result at that point, since every suggestion shares a prefix. The AI didn't catch
this on its own — it took actually running the test, seeing the error, and working
out why the field was undefined (a rejected submission, not a bug) before the real
issue was clear.

A second, separate gap showed up in the analysis, not the code. The first pass at
the defect report was more confident than it should have been. It called
`suggestion_list` a "Critical" defect straight away, when one sample response
genuinely can't tell you whether that's a bug or correct behavior for that
particular input. This didn't get caught by asking the AI to double-check its own
work — it took a second pass, going through FR-05 line by line against the specific
value involved, to spot the gap and downgrade it to an ambiguity (see point 4
above). Both of these come down to the same thing: AI output can sound confident
and look finished — a test that runs, a defect that reads convincingly — without
actually holding up once you check the specific case. Neither issue was serious,
and both got caught before this went into the final submission, but neither would
have been caught without actually reviewing the output critically instead of taking
it at face value.
