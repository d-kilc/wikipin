import { expect, test } from './fixtures.ts';
import {
  confirmPin,
  goOn,
  labelsOf,
  mainHeadingOf,
  mapOf,
  pinOf,
  pressMap,
  resume,
  whiteInTheAtlantic,
} from './play.ts';

test('shows names only when the player asks for them', async ({ page }) => {
  await page.goto('/');
  await expect(mapOf(page)).toBeVisible();
  await expect(labelsOf(page)).not.toBeChecked();
  expect(await whiteInTheAtlantic(page)).toBe(0);

  await labelsOf(page).click();
  await expect(labelsOf(page)).toBeChecked();
  await expect.poll(() => whiteInTheAtlantic(page)).toBeGreaterThan(20);

  await labelsOf(page).click();
  await expect(labelsOf(page)).not.toBeChecked();
  await expect.poll(() => whiteInTheAtlantic(page)).toBe(0);

  // It lies on the map, but pressing it isn't a guess.
  await expect(pinOf(page)).toBeHidden();
});

test('remembers the choice', async ({ page }) => {
  await page.goto('/');
  await labelsOf(page).click();
  await page.reload();

  await expect(labelsOf(page)).toBeChecked();
  await expect.poll(() => whiteInTheAtlantic(page)).toBeGreaterThan(20);
});

test('says on the summary that a round had labels', async ({ page }) => {
  await resume(page, 'revealed', 4);
  await goOn(page, 'Next round');
  await labelsOf(page).click();
  await pressMap(page, 0.5, 0.5);
  await confirmPin(page);
  // What counts is the moment of the guess, and not what the player looks at later.
  await labelsOf(page).click();
  await goOn(page, 'See your total');

  await expect(mainHeadingOf(page)).toHaveAccessibleDescription(/of 5,000 points, with labels$/);
});

test('says nothing about labels when there were none', async ({ page }) => {
  await resume(page, 'finished', 5);
  await labelsOf(page).click();

  await expect(mainHeadingOf(page)).toHaveAccessibleDescription(/of 5,000 points$/);
});

test('the switch stays clear of the credits, however large the text is', async ({ page }) => {
  await page.goto('/');
  const switchBox = () => labelsOf(page).boundingBox();
  const creditsBox = () => page.locator('.maplibregl-ctrl-attrib').boundingBox();

  for (const size of ['100%', '200%']) {
    await page.addStyleTag({ content: `html { font-size: ${size} }` });
    const [labels, credits] = [await switchBox(), await creditsBox()];
    if (!labels || !credits) throw new Error('The switch or the credits are missing');
    expect(labels.y + labels.height, size).toBeLessThanOrEqual(credits.y);
  }
});
