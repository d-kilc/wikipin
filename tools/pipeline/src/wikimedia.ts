import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Wikimedia wants to know whom it can write to if a program causes trouble. */
const USER_AGENT = 'PuzzlePipeline/0.1 (devcullen@proton.me)';
/** Between the starts of two requests. Wikimedia allows 200 a minute, and this makes 85. */
const PAUSE_MS = 700;
const MOST_TRIES = 6;
const BUSY = [429, 502, 503, 504];
const BUSY_CODES = ['maxlag', 'ratelimited'];

export interface Wikimedia {
  /** Gets the JSON at an address. Whatever has been asked before comes from the disk. */
  ask: (url: string) => Promise<unknown>;
}

/** What a test replaces. */
interface World {
  fetch: typeof fetch;
  now: () => number;
  wait: (ms: number) => Promise<void>;
}

const realWorld: World = {
  fetch,
  now: Date.now,
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/**
 * Asks Wikipedia and Wikidata by their rules: one request at a time, with pauses, and with more
 * patience when they are busy. Every answer is kept in the folder.
 * See https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits.
 */
export function connect(folder: string, { fetch, now, wait }: World = realWorld): Wikimedia {
  mkdirSync(folder, { recursive: true });
  let lastStart = Number.NEGATIVE_INFINITY;
  let queue: Promise<unknown> = Promise.resolve();

  const askOnce = async (url: string) => {
    await wait(Math.max(0, lastStart + PAUSE_MS - now()));
    lastStart = now();
    const headers = { 'User-Agent': USER_AGENT, Accept: 'application/json' };
    return fetch(url, { headers, signal: AbortSignal.timeout(90_000) });
  };

  const askUntilAnswered = async (url: string): Promise<unknown> => {
    for (let tries = 1; ; tries++) {
      const response = await askOnce(url);
      const answer = response.ok ? await readAnswer(response) : null;
      const code = answer?.error?.code;
      if (response.ok && !code) return answer;

      const isBusy = BUSY.includes(response.status) || BUSY_CODES.includes(code ?? '');
      if (!isBusy || tries === MOST_TRIES) {
        throw new Error(`${code ?? response.status} from ${new URL(url).hostname}`);
      }
      const seconds = Number(response.headers.get('retry-after')) || 5 * 2 ** (tries - 1);
      await wait(seconds * 1000);
    }
  };

  const ask = async (url: string): Promise<unknown> => {
    const file = join(folder, `${createHash('sha256').update(url).digest('hex')}.json`);
    const saved = read(file);
    if (saved !== undefined) return saved;

    const answer = await askUntilAnswered(url);
    // Under its real name only once it is complete, in case the program is stopped halfway.
    writeFileSync(`${file}.new`, JSON.stringify(answer));
    renameSync(`${file}.new`, file);
    return answer;
  };

  return {
    ask: (url) => {
      const answer = queue.then(() => ask(url));
      queue = answer.catch(() => {});
      return answer;
    },
  };
}

/** Wikidata starts to answer before it is done, so a question that takes too long ends in the middle. */
async function readAnswer(response: Response): Promise<{ error?: { code: string } }> {
  try {
    return (await response.json()) as { error?: { code: string } };
  } catch {
    return { error: { code: 'incomplete answer' } };
  }
}

function read(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}
