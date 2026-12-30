import { RULES, results, type StartedGame, totalPoints } from '@wikiplace/core';
import { formatPoints } from './format.ts';
import { emojiFor } from './mood.ts';

/** What players send each other: how well every round went, but not which place it was. */
export function shareText(game: StartedGame, puzzle: string, link: string): string {
  const most = RULES.roundsPerDay * RULES.maxRoundPoints;
  const total = `${formatPoints(totalPoints(game))}/${formatPoints(most)}`;
  const rounds = results(game).map(({ points }) => emojiFor(points));

  return `Wikiplace ${puzzle}: ${total}\n${rounds.join('')}\n${link}`;
}
