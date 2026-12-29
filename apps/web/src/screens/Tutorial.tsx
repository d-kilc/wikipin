import { formatPoints } from '../format.ts';

export type Step = 1 | 2 | 3;

interface Props {
  step: Step;
  /** What a perfect pin scores. */
  worth: number;
}

/** Shows a new player around, one step at a time, while they play their first round. */
export function Tutorial({ step, worth }: Props) {
  const { title, text } = wordsOf(step, worth);

  return (
    // Screen readers read out each new step.
    <section className="tutorial" aria-label="How to play" aria-live="polite" data-step={step}>
      <h2>
        {title} <span>{`${step} of 3`}</span>
      </h2>
      <p>{text}</p>
    </section>
  );
}

function wordsOf(step: Step, worth: number): { title: string; text: string } {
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
