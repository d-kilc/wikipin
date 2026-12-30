import { RULES } from '@wikiplace/core';
import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { Actions } from './Actions.tsx';
import { STEPS, wordsOf } from './steps.ts';

/** A small button in the corner of every screen, for whoever forgot how it works. */
export function HowToPlay() {
  const [isOpen, setOpen] = useState(false);

  return (
    <>
      <button
        className="help"
        type="button"
        aria-label="How to play"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        ?
      </button>
      {isOpen && <Dialog onClose={() => setOpen(false)} />}
    </>
  );
}

function Dialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    dialog.current?.showModal();
    // The browser would pick the button at the end, and on a low screen scroll past the text.
    heading.current?.focus();
  }, []);

  const closeFromOutside = (event: MouseEvent) => {
    // Everything around the dialog counts as the dialog itself. What is in it lies on the content.
    if (event.target === dialog.current) close();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the browser already closes it with Escape.
    <dialog
      className="how-to-play"
      ref={dialog}
      aria-labelledby="how-to-play"
      onClose={onClose}
      onClick={closeFromOutside}
    >
      <div>
        <h2 id="how-to-play" ref={heading} tabIndex={-1}>
          How to play
        </h2>
        <ol>
          {STEPS.map((step) => {
            const { title, text } = wordsOf(step, RULES.maxRoundPoints);
            return (
              <li key={step}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            );
          })}
        </ol>
        <p>Too hard? Turn on the labels on the map. They cost no points.</p>
        <p>A game has {RULES.roundsPerDay} rounds. A new one starts every day at midnight.</p>
        <p>
          <a href="/about">About the game and its sources</a>
        </p>
        <Actions>
          <button className="button main-button" type="button" onClick={close}>
            Got it
          </button>
        </Actions>
      </div>
    </dialog>
  );
}
