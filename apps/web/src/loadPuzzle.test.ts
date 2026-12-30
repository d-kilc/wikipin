import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPuzzle } from './loadPuzzle.ts';

const FILE = '/practice/1.json';
const practice = readFileSync(new URL(`../public${FILE}`, import.meta.url), 'utf8');
const open = () => new AbortController().signal;

const answerWith = (body: string, status = 200) =>
  vi.stubGlobal('fetch', async () => new Response(body, { status }));

/** Like a dead connection: only the signal ends it. */
const neverAnswer = () =>
  vi.stubGlobal(
    'fetch',
    (_: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => {
        if (signal.aborted) reject(signal.reason);
        signal.addEventListener('abort', () => reject(signal.reason));
      }),
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('loadPuzzle', () => {
  it('gives back the puzzle', async () => {
    answerWith(practice);

    expect((await loadPuzzle(FILE, open())).rounds[0]?.title).toBe('Pompeii');
  });

  it.each([
    ['a missing file', 'Not found', 404],
    ['a page instead of a puzzle', '<!doctype html>', 200],
    ['a puzzle without rounds', '{"schemaVersion":1,"number":1,"rounds":[]}', 200],
  ])('refuses %s', async (_, body, status) => {
    answerWith(body, status);

    await expect(loadPuzzle(FILE, open())).rejects.toThrow();
  });

  it('gives up after ten seconds', async () => {
    neverAnswer();
    const clock = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal);
    const loading = loadPuzzle(FILE, open());

    expect(timeout).toHaveBeenCalledWith(10_000);
    clock.abort(new Error('Time is up'));
    await expect(loading).rejects.toThrow('Time is up');
  });

  it('stops when nobody needs the puzzle any more', async () => {
    neverAnswer();
    const cancel = new AbortController();
    const loading = loadPuzzle(FILE, cancel.signal);

    cancel.abort(new Error('Cancelled'));
    await expect(loading).rejects.toThrow('Cancelled');
  });
});
