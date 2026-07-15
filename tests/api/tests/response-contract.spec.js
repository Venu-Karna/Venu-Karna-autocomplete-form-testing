// @ts-check
const { test, expect } = require('@playwright/test');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const schema = require('../schemas/response-schema.json');

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

test.describe('API - FR-05 Data Contract', () => {
  test.beforeEach(async ({ request }) => {
    await request.post('/api/config', { data: { filterMode: 'prefix' } });
  });

  test('POST /api/responses with a valid suggestion returns 200 and a schema-valid body', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: {
        text: 'agile methodology',
        account_id: '98765',
        account_email: 'test123@gmail.com',
        start_date: '2026-07-13T10:30:00+05:30',
        locale: 'en-IN',
      },
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    const valid = validate(body);
    expect(valid, JSON.stringify(validate.errors)).toBe(true);
  });

  test('completed is a real boolean, not a stringified boolean', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology' },
    });
    const body = await res.json();
    expect(typeof body.completed).toBe('boolean');
    expect(body.completed).not.toBe('true'); // guards the exact bug seen in the sample response
  });

  test('locale matches IETF BCP 47 with a region subtag (e.g. en-IN)', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology', locale: 'en-IN' },
    });
    const body = await res.json();
    expect(body.locale).toMatch(/^[a-z]{2,3}-[A-Z]{2}$/);
    expect(body.locale).toBe('en-IN');
  });

  test('start_date and end_date are valid, parseable timestamps', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology' },
    });
    const body = await res.json();
    expect(new Date(body.start_date).toString()).not.toBe('Invalid Date');
    expect(new Date(body.end_date).toString()).not.toBe('Invalid Date');
  });

  test('end_date is not earlier than start_date', async ({ request }) => {
    const startDate = new Date(Date.now() - 5000).toISOString(); // "reached the form" 5s ago
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology', start_date: startDate },
    });
    const body = await res.json();
    expect(new Date(body.end_date).getTime()).toBeGreaterThanOrEqual(new Date(body.start_date).getTime());
  });

  test('suggestion_list contains only suggestions matching the submitted text, not the full list', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology process' }, // should match 2 of 3 in prefix mode
    });
    const body = await res.json();
    const items = body.suggestion_list.split(',').map((s) => s.trim());

    expect(items).toEqual([
      'agile methodology process',
      'agile methodology process testing',
    ]);
    expect(items).not.toContain('agile methodology'); // does not start with the full submitted text
  });

  test('suggestion_list is still correctly scoped (not the full static list) when anywhere mode is active', async ({ request }) => {
    // NOTE: FR-05's suggestion_list is computed against the final submitted text, which
    // must itself be one of the three valid suggestions (FR-04). Because every suggestion
    // in this dataset is a prefix of the next, "starts with" and "contains" produce the
    // same match set for any *valid, complete* submission - so this test asserts the
    // mode switch doesn't cause suggestion_list to regress to "all suggestions regardless
    // of match" (the exact FR-05 discrepancy found in the assignment's sample response).
    // Partial-query differences between prefix/anywhere modes are covered in the UI suite.
    await request.post('/api/config', { data: { filterMode: 'anywhere' } });
    const res = await request.post('/api/responses', {
      data: { text: 'agile methodology process' },
    });
    const body = await res.json();
    const items = body.suggestion_list.split(',').map((s) => s.trim());

    expect(items).toEqual([
      'agile methodology process',
      'agile methodology process testing',
    ]);
    expect(items).not.toContain('agile methodology'); // must not include the non-matching suggestion
  });
});

test.describe('API - Negative / malformed response cases', () => {
  test('rejects submission when text does not match any suggestion (400, not 200)', async ({ request }) => {
    const res = await request.post('/api/responses', {
      data: { text: 'not a real suggestion' },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/Invalid input/);
  });

  test('rejects submission with missing text field', async ({ request }) => {
    const res = await request.post('/api/responses', { data: {} });
    expect(res.status()).toBe(400);
  });

  test('flags a response with missing required fields (contract violation)', async ({ request }) => {
    const res = await request.get('/api/responses-malformed/missing-fields');
    const body = await res.json();
    const valid = validate(body);

    expect(valid).toBe(false);
    const missing = validate.errors.filter((e) => e.keyword === 'required').map((e) => e.params.missingProperty);
    expect(missing).toEqual(expect.arrayContaining(['account_email', 'suggestion_list', 'completed']));
  });

  test('flags a response with wrong data types / format violations (reproduces the assignment sample bug)', async ({ request }) => {
    const res = await request.get('/api/responses-malformed/wrong-types');
    const body = await res.json();
    const valid = validate(body);

    expect(valid).toBe(false);
    const messages = validate.errors.map((e) => `${e.instancePath} ${e.message}`);
    // completed should be boolean, and locale should carry a region subtag
    expect(messages.some((m) => m.includes('completed'))).toBe(true);
    expect(messages.some((m) => m.includes('locale'))).toBe(true);
  });

  test('flags a response with an invalid (non-ISO-8601) timestamp format', async ({ request }) => {
    const res = await request.get('/api/responses-malformed/invalid-timestamp');
    const body = await res.json();
    const valid = validate(body);

    expect(valid).toBe(false);
    const formatErrors = validate.errors.filter((e) => e.keyword === 'format');
    expect(formatErrors.some((e) => e.instancePath === '/start_date')).toBe(true);
  });
});
