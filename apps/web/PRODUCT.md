# Product

<!-- impeccable:product-schema 1 -->

Confirmed product facts for anyone designing Wikiplace. The full specification is in [docs/BRIEF.md](../../docs/BRIEF.md).

## Platform

web

## Users

People who like daily puzzle games. They play on a phone, for 3 to 5 minutes, often as part of a morning routine.

People looking at the project as a portfolio piece come second. When the two pull in different directions, daily players win.

## Product Purpose

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a map that shows no names unless you ask for them. It works if players want to come back tomorrow.

## Positioning

The clues are real category names: vague, odd and true, such as "Penguin colonies" next to "Prison islands". The fun is the moment they suddenly click. Other map games write their clues, or name the place and ask where it is.

## Operating Context

- Five rounds a day, from easiest to hardest. Everyone gets the same puzzle.
- A day's game can be played once. The next one comes at midnight, by the player's own calendar.
- A round has three steps: read the clues, place a pin, see how far off it was.
- New players get a tutorial of three short steps, in their first real round. It stays until they confirm a pin. The browser remembers that, and nothing is sent. After that, a question mark on every screen explains the same steps.
- Players compare results with friends, so the result has to make sense at a glance.

## Capabilities and Constraints

- Each round starts with three clues. Up to three more can be bought, and each one lowers what the round is worth: 1,000, 850, 700, then 500 points.
- The map shows shores, rivers, borders and roads. Players can turn on labels, which cost no points. The summary and the shared results then say "with labels".
- The map's credits must stay visible. The About page credits everyone whose work the game uses, and says what is saved.
- The words in use are **clue**, **pin**, **round** and **points**. A clue that can be bought is a **hint**. The names on the map are **labels**.
- No accounts, ads, third-party scripts or personal data.
- The first screen needs less than 100 KB of compressed JavaScript. The map loads after the clues.
- The results that players share have the total, a square for each round, and a link. A square is green from 700 points, yellow from 350, and red below that. No place or clue is named.

## Brand Commitments

- The name is Wikiplace. The Wikipedia name and logo are never part of the branding, and the site says it isn't affiliated with the Wikimedia Foundation.
- The voice is plain. "212 km away. 911 points." No jokes, no cheering, no exclamation marks. The one exception is "Thanks for Playing!" at the end of a game, which the owner chose.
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

WCAG 2.2 AA. The whole game works with a keyboard and with a screen reader, colour is never the only signal, and reduced motion is respected. There is one look, a dark one, also on devices in light mode.
