import { expect, test } from './fixtures.ts';
import { articleLinkOf, cluesOf, mainHeadingOf, puzzle, resume } from './play.ts';

test('every answer opens to what it is and to its article', async ({ page }) => {
  await resume(page, 'finished', 5);

  for (const { title, description, wikipediaUrl } of puzzle.rounds) {
    await expect(page.getByText(description)).toBeHidden();
    await page.getByText(title, { exact: true }).click();

    await expect(page.getByText(description)).toBeVisible();
    // The one before it has closed.
    await expect(articleLinkOf(page)).toHaveCount(1);
    await expect(articleLinkOf(page)).toHaveAttribute('href', wikipediaUrl);
  }
});

test('the summary leads to the other practice puzzle', async ({ page }) => {
  await resume(page, 'finished', 5);
  await page.getByRole('link', { name: 'Next practice puzzle' }).click();

  await expect(mainHeadingOf(page)).toHaveText('Round 1 of 5');
  await expect(cluesOf(page)).toHaveCount(3);
  await expect(cluesOf(page)).not.toHaveText(puzzle.rounds[0]?.startingClues ?? []);
});
