// @ts-check

class AutocompleteFormPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.input = page.locator('#input-field');
    this.suggestionsList = page.locator('#suggestions-list');
    this.suggestionItems = page.locator('#suggestions-list li');
    this.nextButton = page.locator('#next-button');
    this.errorMessage = page.locator('#error-message');
    this.successContainer = page.locator('#success-container');
  }

  async goto() {
    await this.page.goto('/');
  }

  /** Suggestions currently rendered without the "hidden" class */
  async visibleSuggestionTexts() {
    const items = await this.suggestionItems.all();
    const visible = [];
    for (const item of items) {
      const classAttr = (await item.getAttribute('class')) || '';
      if (!classAttr.includes('hidden')) {
        visible.push((await item.textContent())?.trim());
      }
    }
    return visible;
  }

  async typeText(text) {
    await this.input.click();
    await this.input.fill(text);
  }

  async typeTextSlowly(text) {
    // Useful for verifying live-filtering as each keystroke lands
    await this.input.click();
    await this.input.pressSequentially(text, { delay: 30 });
  }

  async clickSuggestion(text) {
    await this.page.locator('#suggestions-list li', { hasText: text }).click();
  }

  async selectSuggestionByKeyboard(text) {
    const item = this.page.locator(`#suggestions-list li[data-value="${text}"]`);
    await item.focus();
    await this.page.keyboard.press('Enter');
  }

  async submitViaButton() {
    await this.nextButton.click();
  }

  async submitViaEnterKey() {
    await this.input.press('Enter');
  }

  async pressEscape() {
    await this.input.press('Escape');
  }

  async isSuccessVisible() {
    return this.successContainer.evaluate((el) => el.classList.contains('visible'));
  }

  async isErrorVisible() {
    return this.errorMessage.evaluate((el) => el.classList.contains('visible'));
  }

  async lastSubmissionPayload() {
    return this.page.evaluate(() => window.__lastSubmission);
  }
}

module.exports = { AutocompleteFormPage };
