import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { cluesOf, helpOf, isInSight, mapOf, pinOf, resume } from './play.ts';

const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'How to play' });
const closeOf = (page: Page) => dialogOf(page).getByRole('button', { name: 'Got it' });

test('how to play opens over the clues, and closes with its button', async ({ page }) => {
  await page.goto('/');
  await helpOf(page).click();
  await expect(dialogOf(page)).toContainText('up to 1,000');
  await closeOf(page).click();
  await expect(dialogOf(page)).toBeHidden();
});

test('how to play opens over a result, and closes with Escape', async ({ page }) => {
  await resume(page, 'revealed', 1);
  await helpOf(page).focus();
  await page.keyboard.press('Enter');
  await expect(dialogOf(page).getByRole('heading', { level: 2 })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialogOf(page)).toBeHidden();
  await expect(helpOf(page)).toBeFocused();
});

test('how to play opens over the summary, and closes with a press outside', async ({ page }) => {
  await resume(page, 'finished', 5);
  await helpOf(page).click();
  // Its words are part of it. Everything around it is not.
  await dialogOf(page).getByText('Read the clues').click();
  await expect(dialogOf(page)).toBeVisible();

  await page.mouse.click(5, 5);
  await expect(dialogOf(page)).toBeHidden();
});

test('a double click on "Got it" does nothing to the game', async ({ page }) => {
  // Here "Another Hint" is partly behind it.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();
  await helpOf(page).click();
  const button = await closeOf(page).boundingBox();
  const hint = await page.locator('.panel .button').first().boundingBox();
  if (!button || !hint) throw new Error('A button is missing');
  const top = Math.max(button.y, hint.y);
  const bottom = Math.min(button.y + button.height, hint.y + hint.height);
  expect(bottom - top).toBeGreaterThan(5);

  const [x, y] = [button.x + button.width / 2, (top + bottom) / 2];
  // Both presses in one go. On a busy computer, two separate ones can be too far apart to count.
  await page.mouse.dblclick(x, y);
  await expect(dialogOf(page)).toBeHidden();
  await expect(cluesOf(page)).toHaveCount(3);
  await expect(pinOf(page)).toBeHidden();
});

test('how to play has no accessibility problems', async ({ page }) => {
  await page.goto('/');
  await helpOf(page).click();

  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze();
  expect(violations).toEqual([]);
});

for (const { phone, text, ...size } of [
  { phone: 'a small phone', text: '100%', width: 320, height: 533 },
  { phone: 'a small phone with double-size text', text: '200%', width: 320, height: 568 },
  { phone: 'a phone on its side', text: '100%', width: 740, height: 340 },
  { phone: 'a small phone on its side', text: '100%', width: 568, height: 320 },
]) {
  test(`how to play can be read from start to end on ${phone}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.addStyleTag({ content: `html { font-size: ${text}; }` });
    await helpOf(page).click();

    const title = dialogOf(page).getByRole('heading', { level: 2 });
    await expect.poll(() => title.evaluate(isInSight)).toBe(true);
    await dialogOf(page).evaluate((dialog) => dialog.scrollTo(0, dialog.scrollHeight));
    const end = dialogOf(page).getByRole('link', { name: 'About the game' });
    await expect.poll(() => end.evaluate(isInSight)).toBe(true);
    await expect(closeOf(page)).toBeInViewport({ ratio: 1 });

    const overflow = await dialogOf(page).evaluate((it) => it.scrollWidth - it.clientWidth);
    expect(overflow).toBe(0);
  });
}
