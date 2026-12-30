import { expect, test } from 'vitest';
import { HEADERS } from './edge.ts';
import { problemsOf } from './live-site.ts';

const address = 'https://site.example.com';
const bucket = 'files';
const puzzleBucket = 'days';
const now = new Date('2027-02-27T12:00:00Z');
const page = '<script type="module" src="/assets/index-abc.js"></script>';
const oldAddress = 'https://old.example.com';
const site = { address, otherAddresses: [oldAddress], bucket, puzzleBucket, page, now };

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
    [`${address}/practice/1.json`]: file('application/json', '{}'),
    [`${address}/puzzles/2027-02-27.json`]: file('application/json', '{}', 'public, max-age=3600'),
    [`${address}/puzzles/2027-03-02.json`]: { status: 404 },
    [`${address}/puzzles/2027%2D03%2D02.json`]: { status: 404 },
    [`${address}/puzzles%2F2027-03-02.json`]: { status: 404 },
    [`${address}/assets/index-abc.js`]: file(
      'text/javascript',
      '',
      'public, max-age=31536000, immutable',
    ),
    [`${address}/nothing-here`]: { status: 404 },
    'http://site.example.com': { status: 301, headers: { location: `${address}/` } },
    [`${oldAddress}/`]: { status: 301, headers: { location: `${address}/` } },
    'https://files.s3.us-east-1.amazonaws.com/index.html': { status: 403 },
    'https://days.s3.us-east-1.amazonaws.com/puzzles/2027-03-02.json': { status: 403 },
  };

  return async (url: string | URL | Request) => {
    const answer = answers[String(url)];
    if (!answer) throw new Error(`Nobody should ask for ${url}`);
    const { status, headers, body } = { ...answer, ...changes[String(url)] };
    return new Response(body ?? null, { status, headers });
  };
};

test('finds nothing wrong with a site that works', async () => {
  expect(await problemsOf(site, siteWith())).toEqual([]);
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
    'is still at an old address',
    { [`${oldAddress}/`]: { status: 200 } },
    /https:\/\/old.example.com: got 200/,
  ],
  [
    'has an open bucket',
    { 'https://files.s3.us-east-1.amazonaws.com/index.html': { status: 200 } },
    /index.html, straight from the bucket: got 200/,
  ],
  [
    'has no puzzle today',
    { [`${address}/puzzles/2027-02-27.json`]: { status: 403 } },
    /2027-02-27.json status: got 403/,
  ],
  [
    'hands out a future puzzle',
    { [`${address}/puzzles/2027-03-02.json`]: { status: 200 } },
    /A future puzzle at .*2027-03-02.json: got 200/,
  ],
  [
    'hands out a future puzzle at a disguised address',
    { [`${address}/puzzles/2027%2D03%2D02.json`]: { status: 200 } },
    /A future puzzle at .*2027%2D03%2D02.json: got 200/,
  ],
  [
    'has an open bucket of puzzles',
    { 'https://days.s3.us-east-1.amazonaws.com/puzzles/2027-03-02.json': { status: 200 } },
    /2027-03-02.json, straight from the bucket: got 200/,
  ],
])('notices when the site %s', async (_, changes, problem) => {
  const problems = await problemsOf(site, siteWith(changes));
  expect(problems.join('\n')).toMatch(problem);
});
