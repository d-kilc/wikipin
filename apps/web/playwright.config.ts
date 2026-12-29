import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';
const isCI = Boolean(process.env.CI);
const noKeyboard = '**/keyboard.spec.ts';
/** Real phones pack in up to nine times the pixels. Without a graphics card, that takes too long. */
const light = { deviceScaleFactor: 1 };

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  globalTimeout: 5 * 60 * 1000,
  // No retries. A test that only passes sometimes is a bug to fix, not to hide.
  retries: 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',

  use: { baseURL: url, trace: 'retain-on-failure' },

  projects: [
    { name: 'desktop-chrome', use: devices['Desktop Chrome'] },
    // On GitHub, Firefox can only draw the map in a real window. See ci.yml.
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], headless: !isCI } },
    { name: 'phone-chrome', use: { ...devices['Pixel 7'], ...light }, testIgnore: noKeyboard },
    { name: 'phone-safari', use: { ...devices['iPhone 15'], ...light }, testIgnore: noKeyboard },
  ],

  // Test the built site, which is what players get, and never one left over from earlier.
  webServer: {
    command: 'pnpm build && pnpm preview',
    url,
    reuseExistingServer: false,
  },
});
