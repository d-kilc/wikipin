import type { Page } from '@playwright/test';
import { expect, TODAY, test } from './fixtures.ts';
import { buyClue, cluesOf, goOn, mainHeadingOf, nextPuzzle, puzzle, resume } from './play.ts';

const firstCluesOf = ({ rounds }: typeof puzzle) => rounds[0]?.startingClues ?? [];
const totalOf = (page: Page) => page.locator('#total');

test('a finished game cannot be played again on the same day', async ({ page, context }) => {
  await resume(page, 'revealed', 5);
  await goOn(page, 'See your total');
  const total = (await totalOf(page).textContent()) ?? '';
  expect(total).toContain('of 5,000 points');

  const later = await context.newPage();
  await later.goto('/');
  await expect(totalOf(later)).toHaveText(total);
  await expect(later.getByRole('banner')).toContainText('December 29');
  await expect(later.getByText('Next game in 12 hours', { exact: true })).toBeVisible();
  await expect(later.getByRole('button', { name: 'Play again' })).toBeHidden();
});

test.describe('at midnight', () => {
  // These need timers that run ahead, and not only another date.
  test.use({ opensAt: null });

  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date(`${TODAY}T23:58:00`) });
  });

  test('the summary leads to the new game', async ({ page }) => {
    await resume(page, 'finished', 5);
    await expect(page.getByText('Next game in 2 minutes')).toBeVisible();
    await page.clock.runFor('01:00');
    await expect(page.getByText('Next game in 1 minute', { exact: true })).toBeVisible();
    await page.clock.runFor('01:00');

    await page.getByRole('link', { name: 'Play today’s game' }).click();
    await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
    await expect(cluesOf(page)).toHaveText(firstCluesOf(nextPuzzle));
  });

  test('a game that was started can be finished', async ({ page }) => {
    await page.goto('/');
    await buyClue(page);
    await page.clock.fastForward('05:00');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(cluesOf(page)).toHaveCount(4);
    await expect(cluesOf(page).first()).toHaveText(firstCluesOf(puzzle)[0] ?? '');
  });

  test('a game that nobody started makes way for the new one', async ({ page }) => {
    await page.goto('/');
    await expect(cluesOf(page)).toHaveText(firstCluesOf(puzzle));
    await page.clock.fastForward('05:00');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(cluesOf(page)).toHaveText(firstCluesOf(nextPuzzle));
  });
});
