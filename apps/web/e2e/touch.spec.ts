import { expect, test } from './fixtures.ts';
import { pinOf, pressMap, readPin } from './play.ts';

test('a finger on the pin reaches the map behind it', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.5, 0.6);
  const pin = await readPin(page);
  const box = await pinOf(page).boundingBox();
  if (!box) throw new Error('The pin is not on the page');

  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 3);
  await expect.poll(async () => (await readPin(page)).lat).toBeGreaterThan(pin.lat + 10);
});
