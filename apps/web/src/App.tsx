import {
  currentRound,
  type GameEvent,
  type LatLon,
  latestResult,
  type RoundResult,
  RULES,
  results,
  type StartedGame,
} from '@wikiplace/core';
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import { MapArea } from './map/MapArea.tsx';
import type { Route } from './map/route.ts';
import { choosePractice } from './practice.ts';
import { Reveal } from './screens/Reveal.tsx';
import { Round } from './screens/Round.tsx';
import { Summary } from './screens/Summary.tsx';
import { useFirstRound } from './useFirstRound.ts';
import { useGame } from './useGame.ts';

const practice = choosePractice(location.search);

export function App() {
  const [game, send] = useGame(practice.name);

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
      ? practice.label
      : `Round ${currentRound(game).number} of ${RULES.roundsPerDay}`;

  const heading = useFreshStart(`${game.phase} ${title}`);
  const isFirstRound = useFirstRound(game);
  const map = useRef<HTMLDivElement>(null);
  const movePin = useCallback((at: LatLon) => send({ type: 'movePin', at }), [send]);
  const routes = useMemo(() => routesOf(game), [game]);

  return (
    <Frame
      title={
        isGuessing ? (
          <h1 ref={heading} tabIndex={-1} aria-describedby="clues">
            {title}
          </h1>
        ) : (
          <p>{title}</p>
        )
      }
    >
      <main className="game">
        <MapArea
          ref={map}
          pin={isGuessing ? game.pin : null}
          onPin={isGuessing ? movePin : null}
          routes={routes}
        />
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
          <Summary game={game} send={send} heading={heading} practice={practice} />
        )}
      </main>
    </Frame>
  );
}

function Frame({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header>
        <p className="name">Wikiplace</p>
        {title}
      </header>
      {children}
    </>
  );
}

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
