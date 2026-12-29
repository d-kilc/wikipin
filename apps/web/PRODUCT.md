# Product

<!-- impeccable:product-schema 1 -->

Confirmed product facts for anyone designing Wikiplace. The full specification is in [docs/BRIEF.md](../../docs/BRIEF.md).

## Platform

web

## Users

People who like daily puzzle games. They play on a phone, for 3 to 5 minutes, often as part of a morning routine.

People looking at the project as a portfolio piece come second. When the two pull in different directions, daily players win.

## Product Purpose

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a map without names. It works if players want to come back tomorrow.

## Positioning

The clues are real category names: vague, odd and true, such as "Penguin colonies" next to "Prison islands". The fun is the moment they suddenly click. Other map games write their clues, or name the place and ask where it is.

## Operating Context

- Five rounds a day, from easiest to hardest. Everyone gets the same puzzle.
- A round has three steps: read the clues, place a pin, see how far off it was.
- Players compare results with friends, so the result has to make sense at a glance.

## Capabilities and Constraints

- Each round starts with three clues. Up to three more can be bought, and each one lowers what the round is worth: 1,000, 850, 700, then 500 points.
- The map shows coastlines and borders, never place names. Its credits must stay visible.
- The words in use are **clue**, **pin**, **round** and **points**.
- No accounts, ads, third-party scripts or personal data.
- The first screen needs less than 100 KB of compressed JavaScript. The map loads after the clues.
- Undecided: what the share message looks like.

## Brand Commitments

- The name is Wikiplace. The Wikipedia name and logo are never part of the branding, and the site says it isn't affiliated with the Wikimedia Foundation.
- The voice is plain. "212 km away. 911 points." No jokes, no cheering, no exclamation marks.
- It must not feel like a school quiz, a library, an app template, or a screen crowded with panels and numbers.

## Evidence on Hand

- Ten real rounds, in `public/puzzles/`.
- There are no players, reviews or usage numbers yet, so none may be shown.

## Product Principles

1. The clues lead. Nothing on the screen competes with reading them.
2. The map is the playing field, so keep it clear.
3. Buying a clue is a real decision. Show its price before it is bought.
4. Say how far off the pin was before saying anything else about the result.
5. Nothing a player does is lost, whatever happens to the page.

## Accessibility & Inclusion

WCAG 2.2 AA. The whole game works with a keyboard and with a screen reader, colour is never the only signal, and reduced motion is respected. There is one look so far, a dark one. The brief also asks for a light one.
