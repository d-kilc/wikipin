import { HEADERS } from './edge.ts';

interface Site {
  /** Such as "https://example.com". */
  address: string;
  bucket: string;
  /** The page of the game, as it was just built. */
  page: string;
}

/** What AWS adds to our own headers. */
const HEADERS_FROM_AWS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
};

/** Looks at the site from outside, like a visitor, and returns everything that is wrong. */
export async function problemsOf({ address, bucket, page }: Site, get = fetch): Promise<string[]> {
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
  await checkFile('/puzzles/practice-1.json', 'application/json', 'no-cache');

  const script = /src="(\/assets\/[^"]+\.js)"/.exec(page)?.[1];
  if (script) {
    await checkFile(script, 'text/javascript', 'public, max-age=31536000, immutable');
  } else {
    problems.push('The page has no script');
  }

  expect('A wrong address', (await ask('/nothing-here')).status, 404);
  // CloudFront may list the files in the bucket. Visitors may not.
  expect('/?list-type=2 is the game', (await (await ask('/?list-type=2')).text()) === page, true);

  const insecure = await get(address.replace('https:', 'http:'), { redirect: 'manual' });
  expect('Without encryption', insecure.status, 301);
  expect('Without encryption, leads to', insecure.headers.get('location'), `${address}/`);

  const direct = await get(`https://${bucket}.s3.us-east-1.amazonaws.com/index.html`);
  expect('Straight from the bucket', direct.status, 403);

  return problems;
}
