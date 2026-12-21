import { expect, test } from '@playwright/test';

test('the built page loads and stays on its own server', async ({ page, baseURL }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('request', (request) => {
    if (!request.url().startsWith(`${baseURL}/`)) problems.push(`Request to ${request.url()}`);
  });

  await page.goto('/');
  await expect(page.locator('#game')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/page.png' });

  expect(problems).toEqual([]);
});
