import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { type LatLon, type Puzzle, parsePuzzle } from '@wikipin/core';
import { TODAY } from './fixtures.ts';

const read = (name: string): Puzzle =>
  parsePuzzle(
    JSON.parse(readFileSync(new URL(`../public/practice/${name}.json`, import.meta.url), 'utf8')),
  );

/** Today's puzzle, and tomorrow's. */
export const puzzle = read('1');
export const nextPuzzle = read('2');

export const mapOf = (page: Page) => page.getByRole('application', { name: 'World map' });
export const pinOf = (page: Page) => page.getByRole('img', { name: /^Your pin/ });
export const cluesOf = (page: Page) =>
  page.getByRole('region', { name: 'Clues' }).getByRole('listitem');
export const aboutOf = (page: Page) => page.getByRole('link', { name: 'About Wikipin' });
export const helpOf = (page: Page) => page.getByRole('button', { name: 'How to play' });
export const confirmOf = (page: Page) => page.getByRole('button', { name: 'Confirm pin' });
export const mainHeadingOf = (page: Page) => page.getByRole('heading', { level: 1 });

/** The points of all rounds so far, at the top of the screen. */
export const scoreOf = (page: Page) => page.getByRole('banner').getByText(/^Score/);

/** The pop-up on the map with one of the five answers. */
export const answerOf = (page: Page) => page.getByRole('dialog');
export const roundOf = (page: Page, title: string) =>
  page.getByRole('listitem').getByRole('button', { name: title });

export const articleLinkOf = (page: Page) =>
  page.getByRole('link', { name: 'Read more on Wikipedia' });

/** Can the player see every line of this, or do the buttons or the edge of the page hide one? */
export const isInSight = (element: Element) =>
  Array.from(element.getClientRects()).every(({ left, top, bottom }) =>
    [top + 1, bottom - 1].every((y) => element.contains(document.elementFromPoint(left + 1, y))),
  );

/** Like a browser's own setting for larger text. The site refuses added style sheets. */
export const setTextSize = (page: Page, size: string) =>
  page.evaluate((fontSize) => {
    document.documentElement.style.fontSize = fontSize;
  }, size);

type Clip = { x: number; y: number; width: number; height: number };

/** Clicks or taps the map. `across` and `down` go from 0 to 1. */
export async function pressMap(page: Page, across: number, down: number, times: 1 | 2 = 1) {
  // Large text can push it out of sight.
  await mapOf(page).scrollIntoViewIfNeeded();
  const box = await mapOf(page).boundingBox();
  if (!box) throw new Error('The map is not on the page');
  await pressAt(page, box.x + box.width * across, box.y + box.height * down, times);
  await expect(pinOf(page)).toBeVisible();
}

async function pressAt(page: Page, x: number, y: number, times: 1 | 2 = 1) {
  const isTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (!isTouch) await page.mouse.click(x, y, { clickCount: times });
  else for (let i = 0; i < times; i++) await page.touchscreen.tap(x, y);
}

/** Where the real place of a round is on the page, at the end of a game. */
export async function spotOf(page: Page, round: number) {
  const box = await page.locator('.flight-end').nth(round).boundingBox();
  if (!box) throw new Error('The place is not on the map');
  return { x: box.x, y: box.y };
}

/** Clicks or taps the real place of a round, or this many pixels to the right of it. */
export async function pressPlace(page: Page, round: number, right = 0) {
  const { x, y } = await spotOf(page, round);
  await pressAt(page, x + right, y);
}

/** How much of the map's middle line is sea, between two points on it. All go from 0 to 1. */
export async function seaBetween(page: Page, from: number, to: number): Promise<number> {
  const box = await mapOf(page).boundingBox();
  if (!box) throw new Error('The map is not on the page');
  const line = {
    x: box.x + box.width * from,
    y: box.y + box.height / 2,
    width: Math.max(1, box.width * (to - from)),
    height: 1,
  };
  const blues = (await pixelsOf(page, line)).filter((_, i) => i % 4 === 2);
  return blues.filter((blue) => blue < 80).length / blues.length;
}

/** The red, green, blue and opacity of every pixel in one part of the page. */
async function pixelsOf(page: Page, clip: Clip): Promise<number[]> {
  const picture = await page.screenshot({ clip });

  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context?.drawImage(image, 0, 0);
    return Array.from(context?.getImageData(0, 0, image.width, image.height).data ?? []);
  }, picture.toString('base64'));
}

/** How much white there is on the part of the map where the test world has a name. */
export async function whiteInTheAtlantic(page: Page): Promise<number> {
  const box = await mapOf(page).boundingBox();
  if (!box) throw new Error('The map is not on the page');
  const middle = {
    x: box.x + box.width * 0.2,
    y: box.y + box.height * 0.45,
    width: box.width * 0.3,
    height: box.height * 0.25,
  };
  const pixels = await pixelsOf(page, middle);
  // The brightest borders have 141 of 255 in red, so only a name has more. How much more depends on
  // the computer: Linux draws thin letters fainter than a Mac does.
  return pixels.filter((_, i) => i % 4 === 0).filter((red) => red > 150).length;
}

/** How many pixels apart the first two answers are on the map. It doubles with every step closer. */
export async function gapBetweenAnswers(page: Page): Promise<number> {
  const [a, b] = [await spotOf(page, 0), await spotOf(page, 1)];
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

/** Reads where the pin is from the label that screen readers use. */
export async function readPin(page: Page): Promise<LatLon> {
  const label = (await pinOf(page).getAttribute('aria-label')) ?? '';
  const [, lat, south, lon, west] =
    label.match(/([\d.]+)° (?:north|(south)), ([\d.]+)° (?:east|(west))/) ?? [];
  if (!lat || !lon) throw new Error(`Can't read a position from "${label}"`);
  return { lat: Number(lat) * (south ? -1 : 1), lon: Number(lon) * (west ? -1 : 1) };
}

/** How far away the pin was, how many points that gave, and what the place is. */
export const readResult = (page: Page) =>
  Promise.all([
    mainHeadingOf(page).innerText(),
    page.getByText(/^[\d,]+\s*points?$/).innerText(),
    page.getByRole('heading', { level: 2 }).innerText(),
  ]);

/** Presses a button at the speed of a person. It would ignore anything faster: see `Actions.tsx`. */
async function press(page: Page, name: string) {
  await page.waitForTimeout(600);
  await page.getByRole('button', { name }).click();
}

export async function buyClue(page: Page) {
  await expect(cluesOf(page).first()).toBeVisible();
  const count = await cluesOf(page).count();
  await press(page, 'Another Hint');
  await expect(cluesOf(page)).toHaveCount(count + 1);
}

export async function confirmPin(page: Page) {
  await press(page, 'Confirm pin');
  await expect(mainHeadingOf(page)).toContainText('away');
}

/** Leaves a screen for the next one. */
export const goOn = (page: Page, button: 'Next round' | 'See your total' | 'Play again') =>
  press(page, button);

/** What the browser has saved once the player has guessed this often, always at 40° north, 30° east. */
export function saveOf(phase: 'revealed' | 'finished', rounds: number): string {
  const guesses = puzzle.rounds
    .slice(0, rounds)
    .map(({ id }) => ({ id, lat: 40, lon: 30, extraClues: 0 }));
  return JSON.stringify({ version: 1, phase, guesses, current: null });
}

/** Opens today's game, or the same puzzle as practice, as if the player had already come this far. */
export async function resume(
  page: Page,
  phase: 'revealed' | 'finished',
  rounds: number,
  { inPractice = false } = {},
) {
  await page.addInitScript(
    ([name = '', save = '']) => localStorage.setItem(`wikipin:${name}`, save),
    [inPractice ? 'practice-1' : TODAY, saveOf(phase, rounds)],
  );
  await page.goto(inPractice ? '/?practice=1' : '/');
  await expect(mainHeadingOf(page)).toContainText(phase === 'revealed' ? 'away' : 'Thanks');
}

/** The distance over the surface of the Earth, worked out separately from the game's own code. */
export function kmBetween(a: LatLon, b: LatLon): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const cosine =
    Math.sin(rad(a.lat)) * Math.sin(rad(b.lat)) +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(a.lon - b.lon));
  return 6371 * Math.acos(Math.min(1, cosine));
}
