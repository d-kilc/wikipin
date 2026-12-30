import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'core', root: './packages/core', include: ['src/**/*.test.ts'] } },
      { test: { name: 'infra', root: './infra', include: ['src/**/*.test.ts'] } },
      { test: { name: 'pipeline', root: './tools/pipeline', include: ['src/**/*.test.ts'] } },
      { test: { name: 'web', root: './apps/web', include: ['{src,vite}/**/*.test.{ts,tsx}'] } },
    ],
  },
});
