import { formatPoints } from '../format.ts';

export type Step = 1 | 2 | 3;
export const STEPS = [1, 2, 3] as const;

/** How to play, for the tutorial and for the dialog. `worth` is what a perfect pin scores. */
export function wordsOf(step: Step, worth: number): { title: string; text: string } {
  switch (step) {
    case 1:
      return {
        title: 'Read the clues',
        text: 'They are Wikipedia categories. One place is in all of them.',
      };
    case 2:
      return {
        title: 'Pin the place',
        text: 'Put your pin where you think it is. A hint adds a clue, but costs points.',
      };
    case 3:
      return {
        title: 'Confirm your pin',
        text: `You can still move it. The closer it is, the more points you get, up to ${formatPoints(worth)}.`,
      };
  }
}
