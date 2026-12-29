import { type Step, wordsOf } from './steps.ts';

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
