import { RULES, results, type StartedGame, totalPoints, usedLabels } from '@wikiplace/core';
import { formatPoints } from './format.ts';

/** The fewest points in a round for a green square, and for a yellow one. */
const GREEN = 700;
const YELLOW = 350;

const squareFor = (points: number) => (points >= GREEN ? '🟩' : points >= YELLOW ? '🟨' : '🟥');

/** What players send each other: how well every round went, but not which place it was. */
export function shareText(game: StartedGame, puzzle: string, link: string): string {
  const most = RULES.roundsPerDay * RULES.maxRoundPoints;
  const total = `${formatPoints(totalPoints(game))}/${formatPoints(most)}`;
  const labels = usedLabels(game) ? ' with labels' : '';
  const squares = results(game).map(({ points }) => squareFor(points));

  return `Wikiplace ${puzzle}: ${total}${labels}\n${squares.join('')}\n${link}`;
}
