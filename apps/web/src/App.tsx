import {
  currentRound,
  type GameEvent,
  isStarted,
  type LatLon,
  latestResult,
  progressOf,
  type RoundResult,
  RULES,
  results,
  type StartedGame,
  totalPoints,
} from '@wikipin/core';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { chooseGame } from './chooseGame.ts';
import { formatPoints } from './format.ts';
import { MapArea } from './map/MapArea.tsx';
import type { Route } from './map/route.ts';
import { Answer } from './screens/Answer.tsx';
import { HowToPlay } from './screens/HowToPlay.tsx';
import { Reveal } from './screens/Reveal.tsx';
import { Round } from './screens/Round.tsx';
import { Summary } from './screens/Summary.tsx';
import { useFirstRound } from './useFirstRound.ts';
import { useGame } from './useGame.ts';
import { useNewDay } from './useNewDay.ts';

/** Settled when the page opens. Whoever is still playing at midnight can finish. */
const chosen = chooseGame(location.search, new Date());

export function App() {
  const [game, send] = useGame(chosen);
  useNewDay(chosen.day, !isStarted(game) || isUntouched(game));

  switch (game.phase) {
    case 'loading':
      return (
        <Frame>
          <main className="notice loading">
            <h1>Loading the clues</h1>
          </main>
        </Frame>
      );
    case 'error':
      return (
        <Frame>
          <main className="notice" role="alert">
            <h1>The puzzle didn’t load</h1>
            <p>Check your connection, then try again.</p>
            <button
              className="button main-button"
              type="button"
              onClick={() => send({ type: 'retry' })}
            >
              Try again
            </button>
          </main>
        </Frame>
      );
    default:
      return <Game game={game} send={send} />;
  }
}

interface GameProps {
  game: StartedGame;
  send: (event: GameEvent) => void;
}

/** The map stays in place through the whole game. Only the panel beside it changes. */
function Game({ game, send }: GameProps) {
  const isGuessing = game.phase === 'guessing';
  const title =
    game.phase === 'finished'
      ? chosen.title
      : `Round ${currentRound(game).number} of ${RULES.roundsPerDay}`;

  const heading = useFreshStart(`${game.phase} ${title}`);
  const isFirstRound = useFirstRound(game);
  const map = useRef<HTMLDivElement>(null);
  const movePin = useCallback((at: LatLon) => send({ type: 'movePin', at }), [send]);
  const routes = useMemo(() => routesOf(game), [game]);

  /** At the end, which answer is open on the map, and the pop-up for it. */
  const [open, setOpen] = useState<number | null>(null);
  const [popup, setPopup] = useState<HTMLElement | null>(null);
  const isFinished = game.phase === 'finished';
  if (!isFinished && open !== null) setOpen(null);
  const answer = isFinished && open !== null ? results(game)[open] : undefined;

  useEffect(() => {
    if (!popup) return;
    popup.focus({ preventScroll: true });
    // On a low screen, or with large text, the player may have scrolled past the map.
    window.scrollTo(0, 0);
  }, [popup]);

  return (
    <Frame
      title={
        <>
          {isGuessing ? (
            <h1 ref={heading} tabIndex={-1} aria-describedby="score clues">
              {title}
            </h1>
          ) : (
            <p>{title}</p>
          )}
          {/* At the end, the total is in the panel, much bigger. */}
          {!isFinished && (
            <p className="score" id="score">
              Score <b>{formatPoints(totalPoints(game))}</b>
            </p>
          )}
        </>
      }
    >
      <main className="game">
        <MapArea
          ref={map}
          pin={isGuessing ? game.pin : null}
          onPin={isGuessing ? movePin : null}
          routes={routes}
          open={open}
          onOpen={isFinished ? setOpen : null}
          popup={popup}
        >
          {answer && (
            <Answer
              key={answer.place.id}
              ref={setPopup}
              answer={answer}
              onClose={() => setOpen(null)}
            />
          )}
        </MapArea>
        {game.phase === 'guessing' && (
          <Round
            game={game}
            send={send}
            isFirstRound={isFirstRound}
            goToMap={() => map.current?.querySelector('canvas')?.focus()}
          />
        )}
        {game.phase === 'revealed' && <Reveal game={game} send={send} heading={heading} />}
        {game.phase === 'finished' && (
          <Summary
            game={game}
            send={send}
            heading={heading}
            chosen={chosen}
            open={open}
            onOpen={setOpen}
          />
        )}
      </main>
    </Frame>
  );
}

function Frame({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header>
        <p className="name">Wikipin</p>
        {/* Before the title, so that Tab leads from there to the map and not to these. */}
        {title && (
          <div className="corner">
            <HowToPlay />
            <a className="corner-button" href="/about" aria-label="About Wikipin">
              i
            </a>
          </div>
        )}
        {title && <div className="progress">{title}</div>}
      </header>
      {children}
    </>
  );
}

const isUntouched = (game: StartedGame) =>
  game.phase === 'guessing' && progressOf(game) === 0 && !game.pin;

/** Always the same list, because the map moves its camera whenever it gets a new one. */
const NO_ROUTES: readonly Route[] = [];

function routesOf(game: StartedGame): readonly Route[] {
  const toRoute = ({ guess, place }: RoundResult) => ({ from: guess, to: place });

  switch (game.phase) {
    case 'guessing':
      return NO_ROUTES;
    case 'revealed':
      return [toRoute(latestResult(game))];
    case 'finished':
      return results(game).map(toRoute);
  }
}

/**
 * Starts each new screen at its top, with the keyboard and screen readers at its heading. Without
 * this they are left behind when the button they just pressed disappears. It does nothing when the
 * page opens.
 */
function useFreshStart(screen: string) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(screen);

  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [screen]);

  return heading;
}
