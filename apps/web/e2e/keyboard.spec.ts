import { expect, MAP_SERVER, test } from './fixtures.ts';
import {
  aboutOf,
  answerOf,
  articleLinkOf,
  cluesOf,
  helpOf,
  mainHeadingOf,
  mapOf,
  pinOf,
  readPin,
  resume,
  roundOf,
} from './play.ts';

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
    if (round > 1) {
      await expect(mainHeadingOf(page)).toBeFocused();
    } else {
      await page.keyboard.press('Tab');
      await expect(helpOf(page)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(aboutOf(page)).toBeFocused();
    }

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

  await expect(mainHeadingOf(page)).toHaveText('Thanks for Playing!');
  await expect(mainHeadingOf(page)).toBeFocused();
});

test('an answer takes the keyboard, and gives it back', async ({ page }) => {
  await resume(page, 'finished', 5);
  const round = roundOf(page, 'Robben Island');
  await round.focus();

  await page.keyboard.press('Enter');
  await expect(answerOf(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(articleLinkOf(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(answerOf(page)).toHaveCount(0);
  await expect(round).toBeFocused();

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(round).toBeFocused();
});

test('holding Enter presses a button only once', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Another Hint' }).focus();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.down('Enter');
    await page.waitForTimeout(60);
  }
  await page.keyboard.up('Enter');
  await expect(cluesOf(page)).toHaveCount(4);
});

test('the arrow keys reach the far north without zooming in', async ({ page }) => {
  await page.goto('/');
  await mapOf(page).focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');

  expect((await readPin(page)).lat).toBeGreaterThan(75);
});

test('the crosshair keeps its pace across the date line', async ({ page }) => {
  await page.goto('/');
  await mapOf(page).focus();
  const goEast = async (steps: number) => {
    for (let i = 0; i < steps; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    return (await readPin(page)).lon;
  };

  const first = await goEast(1);
  const step = ((await goEast(10)) - first) / 10;
  const expected = first + 30 * step - 360;
  expect(Math.abs((await goEast(20)) - expected)).toBeLessThan(1);
});

test('the crosshair starts at the pin, even across the date line', async ({ page }) => {
  await page.goto('/');
  await mapOf(page).focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const pin = await readPin(page);
  expect(pin.lon).toBeLessThan(0);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(mapOf(page)).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await readPin(page)).toEqual(pin);
});

test('screen readers hear that the pin was placed', async ({ page }) => {
  await page.goto('/');
  await mapOf(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');

  await page.waitForTimeout(700);
  await expect(page.getByRole('status')).toContainText('Pin placed');
});

test('"Place your pin on the map" leads there', async ({ page }) => {
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();
  await page.getByRole('button', { name: 'Place your pin on the map' }).focus();

  // Held down a little too long. The map mustn't take that for a pin.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(mapOf(page)).toBeFocused();
  await expect(page.locator('.crosshair')).toBeVisible();
  await expect(pinOf(page)).toBeHidden();

  await page.keyboard.press('Enter');
  await expect(pinOf(page)).toBeVisible();
});

test.describe('on the first visit', () => {
  test.use({ isFirstVisit: true });

  test('"Next" keeps the keyboard, also while the map is loading', async ({ page }) => {
    let loadMap = () => {};
    const isTime = new Promise<void>((resolve) => {
      loadMap = resolve;
    });
    await page.route(`${MAP_SERVER}/**`, async (route) => {
      await isTime;
      await route.fallback();
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Next', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Place your pin' })).toBeVisible();

    loadMap();
    await expect(mapOf(page)).toBeVisible();
    await page.waitForTimeout(600);
    await page.keyboard.press('Enter');
    await expect(mapOf(page)).toBeFocused();
  });
});
