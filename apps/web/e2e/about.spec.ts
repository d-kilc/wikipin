import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.ts';
import { aboutOf, helpOf, mainHeadingOf, pinOf, pressMap, resume, setTextSize } from './play.ts';

test('leads from the game to its sources and back, without losing the round', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.6, 0.5);
  await aboutOf(page).click();

  await expect(page.getByRole('heading', { level: 1, name: 'About Wikiplace' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the game' }).click();
  await expect(pinOf(page)).toBeVisible();
});

test('leads back to a practice game, and not to the one of today', async ({ page }) => {
  await resume(page, 'finished', 5, { inPractice: true });
  await aboutOf(page).click();
  await page.getByRole('link', { name: 'Back to the game' }).click();

  await expect(page).toHaveURL('/?practice=1');
  await expect(mainHeadingOf(page)).toHaveText('Thanks for Playing!');
});

test('the way back stays in sight', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about');
  await page.getByRole('link', { name: 'devcullen' }).scrollIntoViewIfNeeded();

  await expect(page.getByRole('link', { name: 'Back to the game' })).toBeInViewport({ ratio: 1 });
});

test('its button is next to "How to play", also on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const [help, about, title] = [
    await helpOf(page).boundingBox(),
    await aboutOf(page).boundingBox(),
    await mainHeadingOf(page).boundingBox(),
  ];
  if (!help || !about || !title) throw new Error('Something is missing in the header');

  expect(about.y).toBe(help.y);
  expect(about.x).toBeGreaterThan(help.x);
  expect(help.x).toBeGreaterThan(title.x + title.width);
});

test('credits everyone whose work the game uses', async ({ page }) => {
  await page.goto('/about');

  await expect(page.getByRole('main')).toContainText(
    'isn’t affiliated with or endorsed by the Wikimedia Foundation',
  );
  for (const [name, address] of Object.entries({
    Wikipedia: 'https://en.wikipedia.org/',
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
    Wikidata: 'https://www.wikidata.org/',
    OpenFreeMap: 'https://openfreemap.org/',
    OpenMapTiles: 'https://www.openmaptiles.org/',
    OpenStreetMap: 'https://www.openstreetmap.org/copyright',
  })) {
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', address);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the credits are still there', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('link', { name: 'Wikipedia', exact: true })).toBeVisible();
  });
});

test('an address that does not exist is not the game', async ({ request }) => {
  expect((await request.get('/nothing-here')).status()).toBe(404);
});

for (const address of ['/about', '/404']) {
  test(`${address} is accessible and fits a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(address);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);

    await setTextSize(page, '200%');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);

    const button = page.getByRole('link', { name: /the game$/ });
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport({ ratio: 1 });
  });
}
