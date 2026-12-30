import { HEADERS } from './edge.ts';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface Site {
  /** Such as "https://example.com". */
  address: string;
  /** They all lead to the real one. */
  otherAddresses: string[];
  bucket: string;
  /** The one with the daily puzzles. */
  puzzleBucket: string;
  /** The page of the game, as it was just built. */
  page: string;
  now?: Date;
}

/** What AWS adds to our own headers. */
const HEADERS_FROM_AWS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
};

/** Looks at the site from outside, like a visitor, and returns everything that is wrong. */
export async function problemsOf(
  { address, otherAddresses, bucket, puzzleBucket, page, now = new Date() }: Site,
  get = fetch,
): Promise<string[]> {
  const problems: string[] = [];
  const expect = (what: string, actual: unknown, wanted: unknown) => {
    if (actual !== wanted) problems.push(`${what}: got ${actual}, and not ${wanted}`);
  };
  const ask = (path: string) => get(new URL(path, address), { redirect: 'manual' });
  const checkFile = async (path: string, type: string, caching: string) => {
    const answer = await ask(path);
    expect(`${path} status`, answer.status, 200);
    expect(`${path} type`, answer.headers.get('content-type')?.split(';')[0], type);
    expect(`${path} caching`, answer.headers.get('cache-control'), caching);
    for (const [name, value] of Object.entries({ ...HEADERS, ...HEADERS_FROM_AWS })) {
      expect(`${path} ${name}`, answer.headers.get(name), value);
    }
    return answer.text();
  };

  const game = await checkFile('/', 'text/html', 'no-cache');
  expect('/ is what was just built', game === page, true);
  await checkFile('/about', 'text/html', 'no-cache');
  await checkFile('/practice/1.json', 'application/json', 'no-cache');

  const dayIn = (days: number) =>
    new Date(now.getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
  await checkFile(`/puzzles/${dayIn(0)}.json`, 'application/json', 'public, max-age=3600');
  // It is uploaded already, but its day hasn't begun anywhere on Earth. The first address is the
  // real one, and the others are disguised.
  const future = `puzzles/${dayIn(3)}.json`;
  for (const path of [future, future.replaceAll('-', '%2D'), future.replace('/', '%2F')]) {
    expect(`A future puzzle at /${path}`, (await ask(`/${path}`)).status, 404);
  }

  const script = /src="(\/assets\/[^"]+\.js)"/.exec(page)?.[1];
  if (script) {
    await checkFile(script, 'text/javascript', 'public, max-age=31536000, immutable');
  } else {
    problems.push('The page has no script');
  }

  expect('A wrong address', (await ask('/nothing-here')).status, 404);
  // CloudFront may list the files in the bucket. Visitors may not.
  expect('/?list-type=2 is the game', (await (await ask('/?list-type=2')).text()) === page, true);

  const checkMove = async (what: string, from: string) => {
    const answer = await get(from, { redirect: 'manual' });
    expect(what, answer.status, 301);
    expect(`${what}, leads to`, answer.headers.get('location'), `${address}/`);
  };
  await checkMove('Without encryption', address.replace('https:', 'http:'));
  for (const other of otherAddresses) await checkMove(other, `${other}/`);

  for (const [name, file] of [
    [bucket, 'index.html'],
    [puzzleBucket, future],
  ]) {
    const direct = await get(`https://${name}.s3.us-east-1.amazonaws.com/${file}`);
    expect(`${file}, straight from the bucket`, direct.status, 403);
  }

  return problems;
}
