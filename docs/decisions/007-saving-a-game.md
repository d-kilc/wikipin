# 7. Save what the player did, in their own browser

2026-12-28

**What we chose.** After every change the game writes one entry to the browser's `localStorage`, for example `wikiplace:2026-12-29` ([one for each day](008-one-game-a-day.md)). It holds the guesses, the open round's pin and how many clues were bought. When it reads a save, the game works out distances and points again from the guesses and the puzzle.

**Why**

- A refresh, a closed tab or a flat battery brings the player back to the exact same round.
- Nothing is sent anywhere, so there is no personal data to look after.
- Points that are worked out again can't disagree with the guesses they came from.

**Careful points**

- Every saved guess has its place's Wikidata ID. If a puzzle changes, an old save no longer fits, and the game starts fresh instead of scoring a guess against the wrong place.
- A save is checked like any outside data. A damaged one also starts a fresh game.
- Browsers can block storage. Then the game still works, but a refresh starts it over.
- The points of each guess are saved as well, but only to look back on: to add up old days, the browser would otherwise need all their puzzles. The game never reads them.
- Another entry, `wikiplace:has-played`, only says that someone has confirmed a pin in this browser. Without it, the first round has a tutorial. It isn't written any earlier, so someone who left before their first guess still gets the tutorial next time.

**What else we considered**

- **Accounts and a server.** They would keep a game across devices, but bring sign-ups, costs and personal data. The brief rules them out for version 1.
- **Reading the points back too.** Simpler, but a change to the scoring rules would leave an open game with points from both.

**What it costs us.** Clearing the browser's data clears the game.
