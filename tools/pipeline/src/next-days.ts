/**
 * Runs on GitHub every day. Puts the puzzles that belong online into the folder "online", and fails
 * when some are missing. GitHub then writes to the owner, about two weeks before players notice.
 */
import { readPuzzles, writePuzzle } from './content.ts';
import { daysToUpload } from './plan.ts';

const puzzles = new Map(readPuzzles('puzzles').map((puzzle) => [puzzle.date, puzzle]));
const wanted = daysToUpload(new Date());
let ready = 0;

for (const day of wanted) {
  const puzzle = puzzles.get(day);
  if (!puzzle) continue;
  writePuzzle('online', day, puzzle);
  ready++;
}

console.log(`${ready} of ${wanted.length} days are ready.`);
if (ready < wanted.length) {
  console.error('::error::Too few puzzles are ready. Add some with: pnpm puzzles 30');
  process.exitCode = 1;
}
