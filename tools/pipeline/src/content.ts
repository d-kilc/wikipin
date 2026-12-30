/** The private folder. Git ignores it here, because it is a private repo of its own. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type Puzzle, parsePuzzle } from '@wikipin/core';
import type { Areas } from './areas.ts';
import type { Candidate } from './candidates.ts';

const CONTENT = fileURLToPath(new URL('../../../content/', import.meta.url));

/** Every answer from Wikipedia and Wikidata, so that nothing is asked twice. */
export const RAW = `${CONTENT}raw`;

/** What the last collecting found. */
export interface Collected {
  /** The day it was collected, because Wikipedia changes. */
  date: string;
  areas: Areas;
  places: Candidate[];
}

export const readCollected = (): Collected => readJson('places.json') as Collected;
export const writeCollected = (collected: Collected) => writeJson('places.json', collected);

/** The Wikidata IDs of places that were no fun, or that somebody already knows. */
export const readLeaveOut = () => new Set(readJson('leave-out.json') as string[]);
export const writeLeaveOut = (ids: ReadonlySet<string>) => writeJson('leave-out.json', [...ids]);

/** All puzzles in a folder, the first day first. */
export function readPuzzles(folder: string): Puzzle[] {
  mkdirSync(`${CONTENT}${folder}`, { recursive: true });
  return readdirSync(`${CONTENT}${folder}`)
    .filter((name) => name.endsWith('.json'))
    .toSorted()
    .map((name) => parsePuzzle(readJson(`${folder}/${name}`)));
}

export function writePuzzle(folder: string, name: string, puzzle: Puzzle) {
  mkdirSync(`${CONTENT}${folder}`, { recursive: true });
  writeJson(`${folder}/${name}.json`, puzzle);
}

/** Sends every change to the private repo on GitHub, where the daily upload gets its puzzles. */
export function push(message: string) {
  // Without a repo in there, Git would take the public one around it.
  if (!existsSync(`${CONTENT}.git`))
    return console.log('Not sent: content/ is no repo of its own.');
  const git = (...args: string[]) => execFileSync('git', ['-C', CONTENT, ...args]);
  git('add', '--all');
  if (git('status', '--porcelain').length > 0) git('commit', '--quiet', `--message=${message}`);
  try {
    // Also when nothing is new, because an earlier try may have failed.
    git('push', '--quiet');
  } catch {
    console.error('Saved here, but not sent to GitHub. Try again with: git -C content push');
    process.exitCode = 1;
  }
}

const readJson = (name: string): unknown => JSON.parse(readFileSync(`${CONTENT}${name}`, 'utf8'));

const writeJson = (name: string, data: unknown) =>
  writeFileSync(`${CONTENT}${name}`, `${JSON.stringify(data, null, 1)}\n`);
