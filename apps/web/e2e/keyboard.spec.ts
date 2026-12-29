import { expect, test } from './fixtures.ts';
import { mainHeadingOf, mapOf, pinOf, readPin } from './play.ts';

test('can be played with only the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();

  const tabTo = async (name: string) => {
    const wanted = page.getByRole('button', { name });
    for (let presses = 0; presses < 12; presses++) {
      if (await wanted.evaluate((button) => button === document.activeElement)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`Tab never got to "${name}"`);
  };
  /** Not faster than a person, because the buttons ignore that. */
  const pressEnter = async () => {
    await page.waitForTimeout(600);
    await page.keyboard.press('Enter');
  };

  for (let round = 1; round <= 5; round++) {
    await expect(mainHeadingOf(page)).toHaveText(`Round ${round} of 5`);
    if (round > 1) await expect(mainHeadingOf(page)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(mapOf(page)).toBeFocused();
    await expect(page.getByText('Arrow keys move')).toBeVisible();
    for (let i = 0; i < round; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(pinOf(page)).toBeVisible();

    await tabTo('Confirm pin');
    await pressEnter();
    await expect(mainHeadingOf(page)).toContainText('away');
    await expect(mainHeadingOf(page)).toBeFocused();

    await tabTo(round === 5 ? 'See your total' : 'Next round');
    await pressEnter();
  }

  await expect(mainHeadingOf(page)).toContainText('of 5,000 points');
  await expect(mainHeadingOf(page)).toBeFocused();
});

test('the arrow keys reach the far north without zooming in', async ({ page }) => {
  await page.goto('/');
  await mapOf(page).focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');

  expect((await readPin(page)).lat).toBeGreaterThan(75);
});
