import { readFileSync } from 'node:fs';
import { DOMAIN } from './edge.ts';
import { problemsOf } from './live-site.ts';

// Run after every upload: SITE_ADDRESS=https://… SITE_BUCKET=… PUZZLE_BUCKET=… pnpm check-live
const { SITE_ADDRESS, SITE_BUCKET, PUZZLE_BUCKET } = process.env;
if (!SITE_ADDRESS || !SITE_BUCKET || !PUZZLE_BUCKET) {
  throw new Error('Set SITE_ADDRESS, SITE_BUCKET and PUZZLE_BUCKET');
}

const page = readFileSync(new URL('../../apps/web/dist/index.html', import.meta.url), 'utf8');
const problems = await problemsOf({
  address: SITE_ADDRESS,
  otherAddresses: [`https://www.${DOMAIN}`, 'https://d2hs8tyh1ip5pc.cloudfront.net'],
  bucket: SITE_BUCKET,
  puzzleBucket: PUZZLE_BUCKET,
  page,
});

for (const problem of problems) console.error(`✘ ${problem}`);
if (problems.length === 0) console.log(`✓ ${SITE_ADDRESS} works and is locked down`);
process.exitCode = problems.length > 0 ? 1 : 0;
