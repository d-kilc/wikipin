import { type Puzzle, parsePuzzle } from '@wikiplace/core';

const PATIENCE_MS = 10_000;

/** Downloads and checks a puzzle. Gives up after ten seconds, so a dead connection doesn't hang. */
export async function loadPuzzle(name: string, cancelled: AbortSignal): Promise<Puzzle> {
  const response = await fetch(`/puzzles/${name}.json`, {
    signal: AbortSignal.any([cancelled, AbortSignal.timeout(PATIENCE_MS)]),
  });
  if (!response.ok) throw new Error(`Asked for ${name} and got status ${response.status}`);

  return parsePuzzle(await response.json());
}
