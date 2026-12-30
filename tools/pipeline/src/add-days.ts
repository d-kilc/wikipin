/**
 * Adds days with new puzzles to the private folder: "pnpm puzzles 30". Every choice is random, so
 * nobody knows what comes next. That includes the owner, so it only reports numbers.
 */
import { readCollected, readLeaveOut, readPuzzles, writePuzzle } from './content.ts';
import { addDays, planDays, problemsOf, unused } from './plan.ts';
import { isForTrying, makeRounds } from './rounds.ts';

const howMany = Number(process.argv[2] ?? 30);
if (!Number.isInteger(howMany) || howMany < 1) throw new Error('How many days? Try 30.');

const tomorrow = addDays(new Date().toISOString().slice(0, 10), 1);
const leaveOut = readLeaveOut();
const rounds = makeRounds(readCollected()).filter(
  (round) => !isForTrying(round) && !leaveOut.has(round.id),
);
const planned = readPuzzles('puzzles');
const days = planDays(rounds, planned, howMany, tomorrow);

// All or nothing: a day that is missing would be worse than an error.
for (const day of days) {
  const problems = problemsOf(day);
  if (problems.length > 0) throw new Error(`${day.date}: ${problems.join('. ')}`);
}
for (const day of days) writePuzzle('puzzles', day.date ?? '', day);

const lastDay = days.at(-1)?.date ?? '';
const left = unused(rounds, [...planned, ...days], lastDay);
console.log(`${days.length} days added. Ready until ${lastDay}. ${left.length} places are left.`);
