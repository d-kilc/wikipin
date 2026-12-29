# 7. Save what the player did, in their own browser

2026-12-28

**What we chose.** After every change the game writes one entry to the browser's `localStorage`, for example `wikiplace:practice-1`. It holds the guesses, the open round's pin and how many clues were bought. Distances and points aren't saved. The game works them out again from the guesses and the puzzle.

**Why**

- A refresh, a closed tab or a flat battery brings the player back to the exact same round.
- Nothing is sent anywhere, so there is no personal data to look after.
- Points that aren't stored can't disagree with the guesses they came from.

**Careful points**

- Every saved guess has its place's Wikidata ID. If a puzzle changes, an old save no longer fits, and the game starts fresh instead of scoring a guess against the wrong place.
- A save is checked like any outside data. A damaged one also starts a fresh game.
- Browsers can block storage. Then the game still works, but a refresh starts it over.
- A second entry, `wikiplace:has-played`, only says that someone has confirmed a pin in this browser. Without it, the first round has a tutorial. It isn't written any earlier, so someone who left before their first guess still gets the tutorial next time.

**What else we considered**

- **Accounts and a server.** They would keep a game across devices, but bring sign-ups, costs and personal data. The brief rules them out for version 1.
- **Saving the points too.** Simpler to read back, but a change to the scoring rules would leave old games with the wrong totals.

**What it costs us.** Clearing the browser's data clears the game. With two tabs open, the one that saved last wins. Milestone 4 adds stats, and will make the tab that is further ahead win.
