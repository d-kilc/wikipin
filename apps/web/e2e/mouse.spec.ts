import { expect, test } from './fixtures.ts';
import { gapBetweenAnswers, mapOf, pinOf, pressMap, readPin, resume, spotOf } from './play.ts';

test('the pin can be dragged', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.4, 0.5);
  const before = await readPin(page);

  await pinOf(page).hover();
  await page.mouse.down();
  const box = await pinOf(page).boundingBox();
  if (!box) throw new Error('The pin is not on the page');
  await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();

  const after = await readPin(page);
  expect(after.lon).toBeGreaterThan(before.lon + 20);
  expect(Math.abs(after.lat - before.lat)).toBeLessThan(1);
});

test('a click on the pin leaves it where it is', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.4, 0.5);
  const before = await readPin(page);

  await pinOf(page).click();
  await page.waitForTimeout(100);
  expect(await readPin(page)).toEqual(before);
});

test('the pin can be let go outside the map', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.4, 0.5);
  const before = await readPin(page);

  await pinOf(page).hover();
  await page.mouse.down();
  await page.mouse.move(700, 300, { steps: 5 });
  await page.mouse.move(1200, 300, { steps: 5 });
  await page.mouse.up();
  expect((await readPin(page)).lon).toBeGreaterThan(before.lon + 60);

  const box = await pinOf(page).boundingBox();
  await page.mouse.move(300, 300, { steps: 5 });
  expect(await pinOf(page).boundingBox()).toEqual(box);
});

test('the map stays where the wheel moved it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await mapOf(page).hover();
  const before = await gapBetweenAnswers(page);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(600);
  const zoomedIn = await gapBetweenAnswers(page);
  expect(zoomedIn).toBeGreaterThan(before);

  await page.setViewportSize({ width: 1000, height: 560 });
  await page.waitForTimeout(300);
  expect(await gapBetweenAnswers(page)).toBe(zoomedIn);
});

test('the mouse shows which places can be opened', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resume(page, 'finished', 5);
  await expect(mapOf(page)).toBeVisible();
  const cursorAt = async (x: number, y: number) => {
    await page.mouse.move(x, y);
    return mapOf(page).evaluate((map) => getComputedStyle(map).cursor);
  };

  const { x, y } = await spotOf(page, 2);
  expect(await cursorAt(x, y)).toBe('pointer');
  expect(await cursorAt(x + 60, y)).toBe('grab');
});

test('a computer copies the results, even if it has a share menu', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true });
  });
  await resume(page, 'finished', 5);

  await expect(page.getByRole('button', { name: 'Copy results' })).toBeVisible();
});
