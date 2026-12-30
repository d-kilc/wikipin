import { runInNewContext } from 'node:vm';
import { SECURITY_HEADERS } from '@wikiplace/web/headers';
import { describe, expect, test } from 'vitest';
import { requestCode, responseCode } from './edge.ts';

/** Runs the code the way CloudFront does: on its own, with one call to `handler`. */
const run = (code: string, event: object) => runInNewContext(`${code}\nhandler(event)`, { event });

describe('the address of a file', () => {
  const fileFor = (uri: string) => run(requestCode, { request: { uri } }).uri;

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
    '/puzzles/practice-1.json',
    '/assets/index-CILtp1nq.js',
    '/about/',
  ])('%s stays as it is', (address) => {
    expect(fileFor(address)).toBe(address);
  });

  test('the rest of the request is left alone', () => {
    const request = { method: 'GET', uri: '/about', querystring: { a: { value: '1' } } };
    expect(run(requestCode, { request })).toEqual({ ...request, uri: '/about.html' });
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

test('both fit the 10 KB that CloudFront allows', () => {
  for (const code of [requestCode, responseCode]) {
    expect(Buffer.byteLength(code)).toBeLessThan(10_240);
  }
});
