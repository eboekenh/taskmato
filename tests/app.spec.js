const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const GEMINI = 'https://generativelanguage.googleapis.com/**';
const TEST_KEY = 'test-key';

// Gemini is always mocked: no test needs a real key or costs quota.
async function mockGemini(page, status = 200) {
  const requests = [];
  await page.route(GEMINI, async (route) => {
    requests.push(route.request());
    const subtasks = [{ task: 'Open the folder', minutes: 5 }, { task: 'Sort the papers', minutes: 20 }];
    await route.fulfill({
      status,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      json: { candidates: [{ content: { parts: [{ text: JSON.stringify(subtasks) }] } }] },
    });
  });
  return requests;
}

async function saveKey(page) {
  await page.locator('#key-input').fill(TEST_KEY);
  await page.locator('#key-form button[type=submit]').click();
}

async function breakDown(page, text = 'Do my taxes') {
  await page.locator('#task-input').fill(text);
  await page.locator('#breakdown-btn').click();
}

test('without a key the page asks for one and sends nothing', async ({ page }) => {
  const requests = await mockGemini(page);
  await page.goto('/');
  await breakDown(page);
  await expect(page.locator('#task-message')).toContainText('Save your Gemini API key first');
  await expect(page.locator('#key-input')).toBeFocused();
  expect(requests).toHaveLength(0);
});

test('a task is broken down with the key of the visitor', async ({ page }) => {
  const requests = await mockGemini(page);
  await page.goto('/');
  await saveKey(page);
  await breakDown(page);
  await expect(page.locator('.task-item')).toHaveCount(2);
  await expect(page.locator('.task-item').first()).toContainText('Open the folder');
  const sent = requests.find((request) => request.method() === 'POST');
  expect(sent.headers()['x-goog-api-key']).toBe(TEST_KEY);
  expect(sent.url()).not.toContain(TEST_KEY);
});

test('the key survives a reload, is never shown and can be removed', async ({ page }) => {
  await page.goto('/');
  await saveKey(page);
  await page.reload();
  await expect(page.locator('#key-status')).toHaveText('Key saved in this browser.');
  await expect(page.locator('#key-input')).toHaveValue('');
  await page.locator('#key-remove-btn').click();
  await expect(page.locator('#key-status')).toHaveText('No key saved yet.');
  expect(await page.evaluate(() => localStorage.getItem('taskmato_gemini_key'))).toBeNull();
});

for (const [status, message] of [[400, 'did not accept this key'], [429, 'usage limit'], [500, 'Please try again']]) {
  test(`a ${status} answer is explained and the task text is kept`, async ({ page }) => {
    await mockGemini(page, status);
    await page.goto('/');
    await saveKey(page);
    await breakDown(page);
    await expect(page.locator('#task-message')).toContainText(message);
    await expect(page.locator('#task-input')).toHaveValue('Do my taxes');
    await expect(page.locator('#breakdown-btn')).toBeEnabled();
  });
}

test('the timer runs without a key and calls no AI service', async ({ page }) => {
  const requests = await mockGemini(page);
  await page.clock.install();
  await page.goto('/');
  await page.locator('#start-btn').click();
  await page.clock.runFor('25:01');
  await expect(page.locator('#total-sessions-count')).toHaveText('1');
  await expect(page.locator('#timer-display')).toHaveText('05:00');
  expect(requests).toHaveLength(0);
});

test('a running timer continues after a reload', async ({ page }) => {
  await page.goto('/');
  await page.locator('#start-btn').click();
  await expect(page.locator('#timer-display')).toHaveText(/24:5\d/);
  await page.reload();
  await expect(page.locator('#timer-display')).toHaveText(/24:[45]\d/);
});

test('every text exists in all three languages', async ({ page }) => {
  await page.goto('/');
  const missing = await page.evaluate(() => {
    const keys = [...new Set(Object.values(translations).flatMap(Object.keys))];
    return keys.flatMap((key) => Object.keys(translations).filter((lang) => !translations[lang][key]).map((lang) => `${lang}.${key}`));
  });
  expect(missing).toEqual([]);
  await page.locator('#lang-de').click();
  await expect(page.locator('#key-status')).toHaveText('Noch kein Schlüssel gespeichert.');
});

test('no sideways scrolling at 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  await page.locator('#lang-de').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('no WCAG 2 A/AA violations', async ({ page }) => {
  await page.goto('/');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
});
