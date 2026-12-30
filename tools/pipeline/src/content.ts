/** The private folder. Git ignores it here, because it is a private repo of its own. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type Puzzle, parsePuzzle } from '@wikiplace/core';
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

/** All puzzles in a folder, the first day first. */
export function readPuzzles(folder: string): Puzzle[] {
  mkdirSync(`${CONTENT}${folder}`, { recursive: true });
  return readdirSync(`${CONTENT}${folder}`)
    .filter((name) => name.endsWith('.json'))
    .toSorted()
    .map((name) => parsePuzzle(readJson(`${folder}/${name}`)));
}

export const writePuzzle = (folder: string, name: string, puzzle: Puzzle) =>
  writeJson(`${folder}/${name}.json`, puzzle);

const readJson = (name: string): unknown => JSON.parse(readFileSync(`${CONTENT}${name}`, 'utf8'));

const writeJson = (name: string, data: unknown) =>
  writeFileSync(`${CONTENT}${name}`, `${JSON.stringify(data, null, 1)}\n`);
