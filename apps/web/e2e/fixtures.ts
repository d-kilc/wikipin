import { test as base, expect } from '@playwright/test';

interface Fixtures {
  /** Matches the errors that a test causes on purpose. */
  expectedErrors: RegExp | undefined;
  quietPage: undefined;
}

/**
 * Use this `test` instead of Playwright's own. After every test it also checks that the page
 * contacted no other site, Wikipedia included, and logged no errors.
 */
export const test = base.extend<Fixtures>({
  expectedErrors: [undefined, { option: true }],

  quietPage: [
    async ({ context, baseURL, expectedErrors }, use) => {
      const otherSites: string[] = [];
      const errors: string[] = [];

      context.on('request', (request) => {
        const { protocol, origin } = new URL(request.url());
        if (protocol.startsWith('http') && origin !== baseURL) otherSites.push(request.url());
      });
      context.on('weberror', (error) => errors.push(error.error().message));
      context.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await context.addInitScript(() => {
        const log = console.error;
        // Firefox would pass on only the word "Error", without what went wrong.
        console.error = (...parts) =>
          log(...parts.map((part) => (part instanceof Error ? part.message : part)));

        // As soon as a page is being left, Safari's engine drops its downloads. The map then logs
        // errors that nobody will see.
        addEventListener('beforeunload', () => {
          console.error = () => {};
        });
      });

      await use(undefined);

      const surprises = errors.filter((error) => !expectedErrors?.test(error));
      // Soft, so that one problem doesn't hide the other.
      expect.soft(otherSites, 'requests to other sites').toEqual([]);
      expect.soft(surprises, 'errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
