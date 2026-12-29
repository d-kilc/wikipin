import { expect, test } from './fixtures.ts';
import { pinOf, pressMap, readPin, resume } from './play.ts';

test('a finger on the pin reaches the map behind it', async ({ page }) => {
  await page.goto('/');
  await pressMap(page, 0.5, 0.6);
  const pin = await readPin(page);
  const box = await pinOf(page).boundingBox();
  if (!box) throw new Error('The pin is not on the page');

  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 3);
  await expect.poll(async () => (await readPin(page)).lat).toBeGreaterThan(pin.lat + 10);
});

test.describe('the results', () => {
  test('go to the share menu', async ({ page }) => {
    await page.addInitScript(() => {
      const share = async ({ text = '' }: ShareData) => {
        document.documentElement.dataset.sent = text;
      };
      Object.defineProperties(navigator, {
        canShare: { value: () => true },
        share: { value: share },
      });
    });
    await resume(page, 'finished', 5);
    await page.getByRole('button', { name: 'Share results' }).tap();

    await expect(page.locator('html')).toHaveAttribute('data-sent', /^Wikiplace December 29: /);
  });

  for (const [reason, error] of Object.entries({
    'the player closes the share menu': 'AbortError',
    'the share menu is already opening': 'InvalidStateError',
  })) {
    test(`are not copied when ${reason}`, async ({ page }) => {
      await page.addInitScript((name) => {
        const share = async () => {
          document.documentElement.dataset.asked = 'yes';
          throw new DOMException('', name);
        };
        const writeText = async () => {
          document.documentElement.dataset.copied = 'yes';
        };
        Object.defineProperties(navigator, {
          canShare: { value: () => true },
          share: { value: share },
          clipboard: { value: { writeText } },
        });
      }, error);
      await resume(page, 'finished', 5);
      await page.getByRole('button', { name: 'Share results' }).tap();

      await expect(page.locator('html')).toHaveAttribute('data-asked', 'yes');
      await expect(page.getByRole('button', { name: 'Share results' })).toBeVisible();
      await expect(page.locator('html')).not.toHaveAttribute('data-copied');
    });
  }
});
