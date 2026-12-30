import { dayNumber } from '@wikipin/core';
import type { Connect, Plugin } from 'vite';
import { PRACTICE_PUZZLES } from '../src/chooseGame.ts';

/**
 * The real puzzles aren't in this public repo. On your own computer and in the browser tests, the
 * practice puzzles stand in for them and take turns. They never become part of the built site.
 */
export function practiceDays(): Plugin {
  const standIn: Connect.NextHandleFunction = (request, _response, next) => {
    const day = /^\/puzzles\/(\d{4}-\d\d-\d\d)\.json$/.exec(request.url ?? '')?.[1];
    if (day) request.url = `/practice/${(dayNumber(day) % PRACTICE_PUZZLES) + 1}.json`;
    next();
  };

  return {
    name: 'practice-days',
    configureServer: ({ middlewares }) => void middlewares.use(standIn),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(standIn),
  };
}
