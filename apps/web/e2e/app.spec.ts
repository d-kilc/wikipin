import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.ts';

test('shows the name of the game', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Mapfishing');
  await expect(page.getByRole('heading', { level: 1, name: 'Mapfishing' })).toBeVisible();
});

test('fits the screen without scrolling sideways', async ({ page }) => {
  await page.goto('/');

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}
