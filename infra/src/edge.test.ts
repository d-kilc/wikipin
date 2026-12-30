import { runInNewContext } from 'node:vm';
import { SECURITY_HEADERS } from '@wikipin/web/headers';
import { describe, expect, test } from 'vitest';
import { DOMAIN, puzzleCode, requestCode, responseCode } from './edge.ts';

/** Runs the code the way CloudFront does: on its own, with one call to `handler`. */
const run = (code: string, event: object) => runInNewContext(`${code}\nhandler(event)`, { event });

describe('the address of a file', () => {
  const headers = { host: { value: DOMAIN } };
  const fileFor = (uri: string) => run(requestCode, { request: { uri, headers } }).uri;

  test.each([
    ['/', '/'],
    ['/about', '/about.html'],
    ['/a/page', '/a/page.html'],
    ['/a.folder/page', '/a.folder/page.html'],
  ])('%s leads to %s', (address, file) => {
    expect(fileFor(address)).toBe(file);
  });

  test.each([
    '/index.html',
    '/about.html',
    '/practice/1.json',
    '/assets/index-CILtp1nq.js',
    '/about/',
  ])('%s stays as it is', (address) => {
    expect(fileFor(address)).toBe(address);
  });

  test('the rest of the request is left alone', () => {
    const querystring = { a: { value: '1' } };
    const request = { method: 'GET', uri: '/about', querystring, headers };
    expect(run(requestCode, { request })).toEqual({ ...request, uri: '/about.html' });
  });
});

describe.each(['www.wikipin.app', 'd123.cloudfront.net'])('at %s', (host) => {
  const ask = (uri: string, querystring = {}) => {
    const request = { uri, querystring, headers: { host: { value: host } } };
    return { request, answer: run(requestCode, { request }) };
  };

  test.each([
    ['/', {}, 'https://wikipin.app/'],
    ['/about', {}, 'https://wikipin.app/about'],
    ['/', { practice: { value: '1' } }, 'https://wikipin.app/?practice=1'],
    ['/', { a: { value: '1' }, b: { value: '%20' } }, 'https://wikipin.app/?a=1&b=%20'],
    ['//evil.example/', {}, 'https://wikipin.app//evil.example/'],
  ])('%s %j leads to the real address', (uri, querystring, location) => {
    const { answer } = ask(uri, querystring);
    expect(answer.statusCode).toBe(301);
    expect(answer.headers.location.value).toBe(location);
  });

  // A page that was open during the move still needs its map.
  test.each(['/assets/WorldMap-abc.js', '/practice/1.json'])('%s is still there', (uri) => {
    const { request, answer } = ask(uri);
    expect(answer).toBe(request);
  });
});

describe('the headers of an answer', () => {
  const answer = (headers: Record<string, { value: string }> = {}) =>
    run(responseCode, { response: { statusCode: 200, headers } });

  test('include every security rule', () => {
    const { headers } = answer();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name], name).toEqual({ value });
    }
  });

  test('keep search engines away until the launch', () => {
    expect(answer().headers['x-robots-tag']).toEqual({ value: 'noindex' });
  });

  test('keep what the file itself says', () => {
    const type = { value: 'text/html' };
    const result = answer({ 'content-type': type });
    expect(result.headers['content-type']).toEqual(type);
    expect(result.statusCode).toBe(200);
  });
});

describe('the puzzle of a day', () => {
  /** Noon in London. In Kiribati, 14 hours ahead, it is already March 2. */
  const NOON = '2027-03-01T12:00:00Z';

  const isOpen = (uri: string, now = NOON) => {
    class Clock extends Date {
      static override now = () => Date.parse(now);
    }
    const request = { uri };
    const answer = runInNewContext(`${puzzleCode}\nhandler(event)`, {
      event: { request },
      Date: Clock,
    });
    if (answer === request) return true;
    expect(answer.statusCode).toBe(404);
    return false;
  };

  test.each(['2026-12-31', '2027-03-01', '2027-03-02'])('%s is open', (day) => {
    expect(isOpen(`/puzzles/${day}.json`)).toBe(true);
  });

  test.each(['2027-03-03', '2027-03-04', '2028-01-01', '9999-12-31'])('%s is closed', (day) => {
    expect(isOpen(`/puzzles/${day}.json`)).toBe(false);
  });

  test('it opens when the day begins in the first time zone', () => {
    const address = '/puzzles/2027-03-03.json';
    expect(isOpen(address, '2027-03-02T09:59:59.999Z')).toBe(false);
    expect(isOpen(address, '2027-03-02T10:00:00.000Z')).toBe(true);
  });

  test.each([
    '/puzzles/',
    '/puzzles/2027-03-01',
    '/puzzles/2027-03-01.json/',
    '/puzzles/2027-03-01.json\n',
    '/puzzles/2027-03-01.json.json',
    '/puzzles//2027-03-01.json',
    '/puzzles/./2027-03-01.json',
    '/puzzles/2027-03-01.json/../2027-03-03.json',
    '/puzzles/%32027-03-03.json',
    '/puzzles/2027-03-03%2Ejson',
    '/puzzles/2027%2D03%2D03.json',
    '/puzzles/2027-3-1.json',
    '/puzzles/2027-03-01.JSON',
    '/Puzzles/2027-03-01.json',
    '/x/puzzles/2027-03-01.json',
  ])('%j is refused', (address) => {
    expect(isOpen(address)).toBe(false);
  });
});

test('all fit the 10 KB that CloudFront allows', () => {
  for (const code of [requestCode, puzzleCode, responseCode]) {
    expect(Buffer.byteLength(code)).toBeLessThan(10_240);
  }
});
