import { expect, test } from './fixtures.ts';
import {
  articleLinkOf,
  buyClue,
  cluesOf,
  confirmOf,
  confirmPin,
  goOn,
  kmBetween,
  mainHeadingOf,
  pinOf,
  pressMap,
  puzzle,
  readPin,
  readResult,
  resume,
  scoreOf,
} from './play.ts';

const numberIn = (text = '') => Number(text.replace(/[^\d.]/g, ''));

test('plays a whole game', async ({ page }) => {
  // Five flights take a while when the computer is busy.
  test.slow();

  await page.goto('/');
  await expect(page).toHaveTitle('Wikipin');
  await expect(page.getByRole('banner')).toContainText('Wikipin');

  const rounds = [
    { across: 0.5, down: 0.4, extraClues: 0, multiplier: 1 },
    { across: 0.8, down: 0.45, extraClues: 1, multiplier: 0.85 },
    { across: 0.55, down: 0.7, extraClues: 2, multiplier: 0.7 },
    { across: 0.2, down: 0.4, extraClues: 3, multiplier: 0.5 },
    { across: 0.6, down: 0.4, extraClues: 0, multiplier: 1 },
  ];
  let total = 0;
  const scoreSoFar = () => `Score ${total.toLocaleString('en')}`;

  for (const [i, { across, down, extraClues, multiplier }] of rounds.entries()) {
    const place = puzzle.rounds[i];
    if (!place) throw new Error('The practice puzzle is too short');

    await expect(mainHeadingOf(page)).toHaveText(`Round ${i + 1} of 5`);
    await expect(scoreOf(page)).toHaveText(scoreSoFar());
    await expect(mainHeadingOf(page)).toHaveAccessibleDescription(
      new RegExp(`^${scoreSoFar()} .*, `),
    );
    await expect(cluesOf(page)).toHaveText(place.startingClues);

    for (let i = 0; i < extraClues; i++) await buyClue(page);
    await pressMap(page, across, down);
    const pin = await readPin(page);
    await confirmPin(page);

    const [distance, score, title] = await readResult(page);
    expect(title).toBe(place.title);
    await expect(articleLinkOf(page)).toHaveAttribute('href', place.wikipediaUrl);

    // The label rounds the pin to a tenth of a degree, which is at most 8 km off.
    const km = numberIn(distance.split('km')[0]);
    expect(Math.abs(km - kmBetween(pin, place))).toBeLessThan(10);

    const points = numberIn(score);
    const expected = 1000 * multiplier * Math.exp(-Math.max(0, km - 25) / 2000);
    expect(Math.abs(points - expected)).toBeLessThanOrEqual(1);
    total += points;
    await expect(scoreOf(page)).toHaveText(scoreSoFar());

    await goOn(page, i === 4 ? 'See your total' : 'Next round');
  }

  await expect(mainHeadingOf(page)).toHaveText('Thanks for Playing!');
  await expect(scoreOf(page)).toBeHidden();
  await expect(mainHeadingOf(page)).toHaveAccessibleDescription(
    `${total.toLocaleString('en')} of 5,000 points`,
  );
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(5);
});

test('a practice puzzle can be played again', async ({ page }) => {
  await resume(page, 'finished', 5, { inPractice: true });
  await goOn(page, 'Play again');

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(pinOf(page)).toBeHidden();
});

test('a refresh keeps the clues, the pin and the result', async ({ page }) => {
  await page.goto('/');
  await buyClue(page);
  await buyClue(page);
  await pressMap(page, 0.6, 0.5);
  const pin = await readPin(page);

  await page.reload();
  await expect(cluesOf(page)).toHaveCount(5);
  await expect(page.getByText('−200 possible points')).toBeVisible();
  await expect(pinOf(page)).toBeVisible();
  expect(await readPin(page)).toEqual(pin);

  await confirmPin(page);
  const result = await readResult(page);

  await page.reload();
  await expect(mainHeadingOf(page)).toContainText('away');
  expect(await readResult(page)).toEqual(result);

  await goOn(page, 'Next round');
  await page.reload();
  await expect(mainHeadingOf(page)).toHaveText('Round 2 of 5');
  await expect(cluesOf(page)).toHaveCount(3);
});

test.describe('a double click presses only one button:', () => {
  test('Confirm pin', async ({ page }) => {
    await page.goto('/');
    await pressMap(page, 0.6, 0.5);
    await confirmOf(page).dblclick();

    await page.waitForTimeout(700);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Pompeii');
  });

  test('Another Hint', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Another Hint' }).dblclick();

    await page.waitForTimeout(700);
    await expect(cluesOf(page)).toHaveCount(4);
  });

  test('See your total', async ({ page }) => {
    await resume(page, 'revealed', 5);
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'See your total' }).dblclick();

    await page.waitForTimeout(700);
    await expect(mainHeadingOf(page)).toHaveText('Thanks for Playing!');
  });

  test('Play again', async ({ page }) => {
    await resume(page, 'finished', 5, { inPractice: true });
    await page.getByRole('button', { name: 'Play again' }).dblclick();

    await page.waitForTimeout(700);
    await expect(cluesOf(page)).toHaveCount(3);
  });
});

test('two different buttons can be pressed right after each other', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.6, 0.5);
  await page.getByRole('button', { name: 'Another Hint' }).click();
  await confirmOf(page).click();
  await expect(mainHeadingOf(page)).toContainText('away');
});

test('a button that is pressed again and again keeps working', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Another Hint' }).evaluate(async (button) => {
    for (let i = 0; i < 4; i++) {
      (button as HTMLElement).click();
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  });
  expect(await cluesOf(page).count()).toBeGreaterThan(4);
});

test('the pin can be moved before it is confirmed', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.3, 0.5);
  const first = await readPin(page);
  await pressMap(page, 0.7, 0.5);

  await expect(pinOf(page)).toHaveCount(1);
  expect((await readPin(page)).lon).toBeGreaterThan(first.lon + 30);
});

test('a double click on the map places the pin, and does not zoom', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.3, 0.5);
  const before = await readPin(page);

  await pressMap(page, 0.7, 0.5, 2);
  await page.waitForTimeout(600);
  expect((await readPin(page)).lon).toBeGreaterThan(before.lon + 30);

  await pressMap(page, 0.3, 0.5);
  expect(await readPin(page)).toEqual(before);
});
