import { test as base, expect } from '@playwright/test';

/**
 * Use this `test` instead of Playwright's own. After every test it also checks that the page
 * contacted no other site, Wikipedia included, and logged no errors.
 */
export const test = base.extend<{ quietPage: undefined }>({
  quietPage: [
    async ({ context, baseURL }, use) => {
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

      await use(undefined);

      // Soft, so that one problem doesn't hide the other.
      expect.soft(otherSites, 'requests to other sites').toEqual([]);
      expect.soft(errors, 'errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
