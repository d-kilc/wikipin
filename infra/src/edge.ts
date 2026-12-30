import { readFileSync } from 'node:fs';
import { SECURITY_HEADERS } from '@wikipin/web/headers';

/** Where the site is. Every other address leads there. */
export const DOMAIN = 'wikipin.app';

/** The code of the CloudFront Functions. They can't import anything, so it has to be complete. */
const read = (name: string) => readFileSync(new URL(`../edge/${name}`, import.meta.url), 'utf8');

export const requestCode = `const DOMAIN = ${JSON.stringify(DOMAIN)};\n\n${read('request.js')}`;
export const puzzleCode = read('puzzle.js');

/** Search engines stay away until the launch. They have to be able to load a page to see this. */
export const HEADERS = { ...SECURITY_HEADERS, 'x-robots-tag': 'noindex' };

export const responseCode = `const HEADERS = ${JSON.stringify(HEADERS, null, 2)};\n\n${read('response.js')}`;
