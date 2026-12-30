import { RULES, results, type StartedGame, totalPoints } from '@wikipin/core';
import { formatPoints } from './format.ts';
import { emojiFor } from './mood.ts';

/** What players send each other: how well every round went, but not which place it was. */
export function shareText(game: StartedGame, puzzle: string, link: string): string {
  const most = RULES.roundsPerDay * RULES.maxRoundPoints;
  const rounds = results(game).map(({ points }) => `${emojiFor(points)} ${formatPoints(points)}`);
  const total = `Final score: ${formatPoints(totalPoints(game))}/${formatPoints(most)}`;

  return [`Wikipin ${puzzle}`, ...rounds, total, link].join('\n');
}
