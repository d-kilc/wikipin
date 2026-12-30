/**
 * Shows days made of places that never become a real puzzle, to see how good the rules are. This is
 * the only command that names places, so it is safe for somebody who plays the game.
 */
import { readCollected } from './content.ts';
import { makeDays } from './days.ts';
import { isForTrying, makeRounds } from './rounds.ts';

const howMany = Number(process.argv[2] ?? 3);
const rounds = makeRounds(readCollected()).filter(isForTrying);

for (const [i, day] of makeDays(rounds, howMany).entries()) {
  console.log(`\nDay ${i + 1}`);
  for (const { place } of day) {
    console.log(`\n  ${place.title} (${place.description})`);
    console.log(`    ${place.startingClues.join(' · ')}`);
    console.log(`    + ${place.extraClues.join(' + ')}`);
  }
}
