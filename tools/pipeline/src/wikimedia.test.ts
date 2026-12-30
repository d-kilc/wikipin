import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { connect } from './wikimedia.ts';

const PAGE = 'https://en.wikipedia.org/w/api.php?titles=Pompeii';

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'wikimedia-'));
});
afterEach(() => rmSync(folder, { recursive: true }));

/** Wikimedia, with a clock that only moves when somebody waits. */
function pretend(...answers: Response[]) {
  const asked: { url: string; at: number; agent: string | null }[] = [];
  let now = 1000;
  let open = 0;
  const wikimedia = connect(folder, {
    now: () => now,
    wait: async (ms) => {
      now += ms;
    },
    fetch: async (url, options) => {
      if (open++ > 0) throw new Error('Two requests at the same time');
      asked.push({
        url: `${url}`,
        at: now,
        agent: new Headers(options?.headers).get('user-agent'),
      });
      await Promise.resolve();
      open--;
      return answers.shift() ?? Response.json({ number: asked.length });
    },
  });
  return { wikimedia, asked };
}

describe('connect', () => {
  it('says who is asking', async () => {
    const { wikimedia, asked } = pretend();
    await wikimedia.ask(PAGE);
    expect(asked[0]?.agent).toMatch(/^\w+\/[\d.]+ \(\S+@\S+\)$/);
  });

  it('sends one request at a time, and fewer than 100 a minute', async () => {
    const { wikimedia, asked } = pretend();
    await Promise.all(Array.from({ length: 120 }, (_, i) => wikimedia.ask(`${PAGE}&i=${i}`)));

    const start = asked[0]?.at ?? 0;
    expect(asked.filter(({ at }) => at < start + 60_000).length).toBeLessThan(100);
  });

  it('never asks the same thing twice, not even the next day', async () => {
    const first = pretend();
    expect(await first.wikimedia.ask(PAGE)).toEqual({ number: 1 });
    expect(await first.wikimedia.ask(PAGE)).toEqual({ number: 1 });

    const nextDay = pretend();
    expect(await nextDay.wikimedia.ask(PAGE)).toEqual({ number: 1 });
    expect([first.asked.length, nextDay.asked.length]).toEqual([1, 0]);
  });

  it('waits as long as it is told to', async () => {
    const busy = new Response('', { status: 429, headers: { 'retry-after': '30' } });
    const { wikimedia, asked } = pretend(busy);

    expect(await wikimedia.ask(PAGE)).toEqual({ number: 2 });
    expect((asked[1]?.at ?? 0) - (asked[0]?.at ?? 0)).toBeGreaterThanOrEqual(30_000);
  });

  it('waits longer each time when it is not told how long', async () => {
    const down = () => new Response('', { status: 503 });
    const { wikimedia, asked } = pretend(down(), down());
    await wikimedia.ask(PAGE);

    const [first = 0, second = 0, third = 0] = asked.map(({ at }) => at);
    expect(second - first).toBeGreaterThanOrEqual(5000);
    expect(third - second).toBeGreaterThanOrEqual(10_000);
  });

  it('tries again when Wikipedia answers that its servers are behind', async () => {
    const { wikimedia, asked } = pretend(Response.json({ error: { code: 'maxlag' } }));
    expect(await wikimedia.ask(PAGE)).toEqual({ number: 2 });
    expect(asked.length).toBe(2);
  });

  it('gives up after a few tries, and does not save the failure', async () => {
    const { wikimedia, asked } = pretend(
      ...Array.from({ length: 9 }, () => new Response('', { status: 503 })),
    );
    await expect(wikimedia.ask(PAGE)).rejects.toThrow('503');
    expect(asked.length).toBeLessThan(9);
    expect(readdirSync(folder)).toEqual([]);
  });

  it('does not save a refusal', async () => {
    const { wikimedia } = pretend(Response.json({ error: { code: 'badvalue', info: 'No.' } }));
    await expect(wikimedia.ask(PAGE)).rejects.toThrow('badvalue');
    expect(readdirSync(folder)).toEqual([]);
  });

  it('does not save an answer that ends in the middle', async () => {
    const { wikimedia, asked } = pretend(new Response('{"results": [{"name"'));
    await expect(wikimedia.ask(PAGE)).rejects.toThrow('incomplete answer');
    expect(asked.length).toBe(1);
    expect(readdirSync(folder)).toEqual([]);
  });

  it('goes on after a request that failed', async () => {
    const { wikimedia } = pretend(new Response('', { status: 404 }));
    await expect(wikimedia.ask(PAGE)).rejects.toThrow('404');
    expect(await wikimedia.ask(PAGE)).toEqual({ number: 2 });
  });
});
