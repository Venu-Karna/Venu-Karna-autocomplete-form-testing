// @ts-check
const { test, expect } = require('@playwright/test');
const { AutocompleteFormPage } = require('../pages/AutocompleteFormPage');

test.describe('Autocomplete Form - UI', () => {
  let form;

  test.beforeEach(async ({ page, request }) => {
    // Ensure a deterministic starting config (prefix mode) for most tests
    await request.post('/api/config', { data: { filterMode: 'prefix' } });
    form = new AutocompleteFormPage(page);
    await form.goto();
  });

  test.describe('Tab Navigation', () => {
    test('moves focus through label -> input -> suggestions -> button in DOM order', async ({ page }) => {
      await page.locator('body').click(); // reset any default focus
      await form.input.focus();
      await expect(form.input).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(form.suggestionItems.first()).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(form.suggestionItems.nth(1)).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(form.suggestionItems.nth(2)).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(form.nextButton).toBeFocused();
    });

    test('Shift+Tab moves focus backward', async ({ page }) => {
      await form.nextButton.focus();
      await page.keyboard.press('Shift+Tab');
      await expect(form.suggestionItems.nth(2)).toBeFocused();
    });
  });

  test.describe('Keyboard Interaction', () => {
    test('Enter on a focused suggestion selects it', async () => {
      await form.selectSuggestionByKeyboard('agile methodology process');
      await expect(form.input).toHaveValue('agile methodology process');
    });

    test('Enter in the input field submits the form', async () => {
      await form.typeText('agile methodology');
      await form.submitViaEnterKey();
      await expect(form.successContainer).toHaveClass(/visible/);
    });

    test('Escape clears the input and resets suggestion visibility', async () => {
      await form.typeText('agile methodology process');
      expect(await form.visibleSuggestionTexts()).toHaveLength(2);

      await form.pressEscape();
      await expect(form.input).toHaveValue('');
      expect(await form.visibleSuggestionTexts()).toHaveLength(3);
    });
  });

  test.describe('Suggestion Filtering', () => {
    test('prefix mode: typing "agile method" keeps all three (all share that prefix)', async () => {
      await form.typeTextSlowly('agile method');
      const visible = await form.visibleSuggestionTexts();
      expect(visible).toHaveLength(3);
    });

    test('prefix mode: typing "process" hides all suggestions (none start with it)', async () => {
      await form.typeTextSlowly('process');
      const visible = await form.visibleSuggestionTexts();
      expect(visible).toHaveLength(0);
    });

    test('prefix mode: typing "agile methodology process" narrows to two matches', async () => {
      await form.typeTextSlowly('agile methodology process');
      const visible = await form.visibleSuggestionTexts();
      expect(visible).toEqual([
        'agile methodology process',
        'agile methodology process testing',
      ]);
    });

    test('anywhere mode: typing "process" keeps all three (substring match)', async ({ page, request }) => {
      await request.post('/api/config', { data: { filterMode: 'anywhere' } });
      await page.reload();
      await form.typeTextSlowly('process');
      const visible = await form.visibleSuggestionTexts();
      expect(visible).toHaveLength(3);
    });

    test('clearing the input restores all suggestions', async () => {
      await form.typeTextSlowly('process');
      expect(await form.visibleSuggestionTexts()).toHaveLength(0);
      await form.typeText('');
      expect(await form.visibleSuggestionTexts()).toHaveLength(3);
    });
  });

  test.describe('Suggestion Selection', () => {
    test('clicking a suggestion populates the input field exactly', async () => {
      await form.clickSuggestion('agile methodology process testing');
      await expect(form.input).toHaveValue('agile methodology process testing');
    });

    test('selecting a suggestion then editing it invalidates the prior selection', async () => {
      await form.clickSuggestion('agile methodology');
      await form.input.pressSequentially('!');
      await form.submitViaButton();
      // "agile methodology!" is not a valid suggestion -> should error, not succeed
      await expect(form.errorMessage).toHaveClass(/visible/);
    });
  });

  test.describe('Form Submission', () => {
    test('valid suggestion selection + Next shows the success message', async () => {
      await form.clickSuggestion('agile methodology');
      await form.submitViaButton();
      await expect(form.successContainer).toHaveClass(/visible/);
      await expect(form.errorMessage).not.toHaveClass(/visible/);
    });

    test('free-typed text that does not match any suggestion shows the error message', async () => {
      await form.typeText('completely unrelated input');
      await form.submitViaButton();
      await expect(form.errorMessage).toHaveClass(/visible/);
      await expect(form.successContainer).not.toHaveClass(/visible/);
    });

    test('submitting an empty field shows the error message', async () => {
      await form.submitViaButton();
      await expect(form.errorMessage).toHaveClass(/visible/);
    });

    test('successful submission payload carries a boolean completed flag', async () => {
      await form.clickSuggestion('agile methodology');
      await form.submitViaButton();
      const payload = await form.lastSubmissionPayload();
      expect(typeof payload.completed).toBe('boolean');
      expect(payload.completed).toBe(true);
    });
  });
});
