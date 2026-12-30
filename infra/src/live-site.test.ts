import { expect, test } from 'vitest';
import { HEADERS } from './edge.ts';
import { problemsOf } from './live-site.ts';

const address = 'https://site.example.com';
const bucket = 'files';
const page = '<script type="module" src="/assets/index-abc.js"></script>';

type Answer = { status: number; headers?: Record<string, string>; body?: string };

/** A site that does everything right, apart from the answers in `changes`. */
const siteWith = (changes: Record<string, Partial<Answer>> = {}) => {
  const file = (type: string, body: string, caching = 'no-cache'): Answer => ({
    status: 200,
    headers: {
      ...HEADERS,
      'content-type': type,
      'cache-control': caching,
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
    },
    body,
  });
  const answers: Record<string, Answer> = {
    [`${address}/`]: file('text/html', page),
    [`${address}/?list-type=2`]: file('text/html', page),
    [`${address}/about`]: file('text/html', 'About'),
    [`${address}/puzzles/practice-1.json`]: file('application/json', '{}'),
    [`${address}/assets/index-abc.js`]: file(
      'text/javascript',
      '',
      'public, max-age=31536000, immutable',
    ),
    [`${address}/nothing-here`]: { status: 404 },
    'http://site.example.com': { status: 301, headers: { location: `${address}/` } },
    'https://files.s3.us-east-1.amazonaws.com/index.html': { status: 403 },
  };

  return async (url: string | URL | Request) => {
    const answer = answers[String(url)];
    if (!answer) throw new Error(`Nobody should ask for ${url}`);
    const { status, headers, body } = { ...answer, ...changes[String(url)] };
    return new Response(body ?? null, { status, headers });
  };
};

test('finds nothing wrong with a site that works', async () => {
  expect(await problemsOf({ address, bucket, page }, siteWith())).toEqual([]);
});

test.each<[string, Record<string, Partial<Answer>>, RegExp]>([
  ['is down', { [`${address}/`]: { status: 503 } }, /^\/ status: got 503/],
  [
    'has no headers',
    { [`${address}/about`]: { headers: {} } },
    /content-security-policy: got null/,
  ],
  ['is an older one', { [`${address}/`]: { body: 'old' } }, /just built: got false/],
  ['lists its files', { [`${address}/?list-type=2`]: { body: '<Contents>' } }, /list-type/],
  ['shows the game anywhere', { [`${address}/nothing-here`]: { status: 200 } }, /wrong address/],
  ['works unencrypted', { 'http://site.example.com': { status: 200 } }, /Without encryption/],
  [
    'has an open bucket',
    { 'https://files.s3.us-east-1.amazonaws.com/index.html': { status: 200 } },
    /Straight from the bucket: got 200/,
  ],
])('notices when the site %s', async (_, changes, problem) => {
  const problems = await problemsOf({ address, bucket, page }, siteWith(changes));
  expect(problems.join('\n')).toMatch(problem);
});
