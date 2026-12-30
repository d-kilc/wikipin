/**
 * Keeps a place out of new puzzles, because it was no fun or somebody knows it: pnpm leave-out Troy
 */
import { push, readCollected, readLeaveOut, writeLeaveOut } from './content.ts';

const title = process.argv.slice(2).join(' ');
const place = readCollected().places.find(
  (candidate) => candidate.title.toLowerCase() === title.toLowerCase(),
);
if (!place) throw new Error(`No place is called "${title}". The Wikipedia article has the name.`);

writeLeaveOut(readLeaveOut().add(place.id));
console.log(`New puzzles won't use ${place.title}. Days that are ready already stay as they are.`);
push('Leave out one more place');
