import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';
const isCI = Boolean(process.env.CI);
const [desktopOnly, phoneOnly] = [/(keyboard|mouse)\.spec/, /touch\.spec/];
/** Real phones pack in up to nine times the pixels. Without a graphics card, that takes too long. */
const light = { deviceScaleFactor: 1 };

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  // Enough for all of them on a laptop. GitHub splits them over two computers.
  globalTimeout: 10 * 60 * 1000,
  // No retries. A test that only passes sometimes is a bug to fix, not to hide.
  retries: 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',

  use: { baseURL: url, trace: 'retain-on-failure' },

  projects: [
    { name: 'desktop-chrome', use: devices['Desktop Chrome'], testIgnore: phoneOnly },
    {
      name: 'desktop-firefox',
      // On GitHub, Firefox can only draw the map in a real window. See ci.yml.
      use: { ...devices['Desktop Firefox'], headless: !isCI },
      testIgnore: phoneOnly,
    },
    { name: 'phone-chrome', use: { ...devices['Pixel 7'], ...light }, testIgnore: desktopOnly },
    { name: 'phone-safari', use: { ...devices['iPhone 15'], ...light }, testIgnore: desktopOnly },
  ],

  // Test the built site, which is what players get, and never one left over from earlier.
  webServer: {
    command: 'pnpm build && pnpm preview',
    url,
    reuseExistingServer: false,
  },
});
