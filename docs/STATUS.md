# Status

Last updated: 2026-12-30

**Milestone 1, a playable prototype, is done.** The owner has played it, and the changes they asked for are in. Milestone 2 is under way: the site is live at https://d2hs8tyh1ip5pc.cloudfront.net, for testers. Search engines are asked to stay away until the launch. Milestone 3 is built: every day has a new puzzle, made by a program, and a job on GitHub puts them online. That job still has to run by itself for a week, until January 6, 2027. [ARCHITECTURE.md](ARCHITECTURE.md) explains how it all fits together.

## What works

- `pnpm dev` starts the game at http://localhost:5173, and `pnpm phone` serves it to a phone on the same Wi-Fi.
- The site opens on today's game: five rounds with clues to read, clues to buy, a pin and a result, and a total at the end. On your own computer the two practice puzzles take turns, because the real ones aren't in this repo.
- Each day's game can be played once. The next one comes at midnight, by the player's own calendar. See [decision 8](decisions/008-one-game-a-day.md).
- `?practice=1` and `?practice=2` open the practice puzzles, which can be played again and again.
- At the end, each of the five answers opens as a pop-up on the map, with a line about the place and a link to its Wikipedia article. See [decision 12](decisions/012-answers-on-the-map.md).
- Players can share their results as text: an emoji and the points for each round, the final score, and a link. A phone opens its share menu, and a computer copies the text.
- The map shows the names of countries, seas and cities. See [decision 11](decisions/011-labels-for-everyone.md).
- New players are shown around in their first round, in three short steps. Their browser remembers that they have played. A question mark in the corner explains the same steps at any time.
- An "i" next to it opens the About page, which credits Wikipedia, Wikidata and the map, and says what the browser saves. Addresses that don't exist lead to a page that says so.
- The pin can be placed by mouse, touch or keyboard. With the keyboard, arrow keys move a crosshair and Enter places the pin.
- A refresh brings the player back to the exact same round, and a second tab shows the same game.
- It fits phones held upright or sideways, and text twice the usual size.
- If the puzzle or the map doesn't load, the game says so and offers another try.
- The map stays sharp up close. It comes from OpenFreeMap, the only other server that the game contacts. See [decision 6](decisions/006-the-map.md).
- The browser refuses anything that isn't on a short list: the site's own files and the map server. The browser tests run with that list too.
- The AWS setup is code, in `infra/`, with tests. After a merge into `main` that changes the game, GitHub uploads it once the owner approves, and then checks the live site. See [decision 10](decisions/010-hosting.md) and [DEPLOY.md](DEPLOY.md).
- Nobody can open a puzzle before its day has begun somewhere on Earth. A job on GitHub uploads the next 14 days, every day, and complains when too few are ready. See [decision 15](decisions/015-no-puzzle-before-its-day.md).
- `pnpm collect` gets well-known places from Wikidata and Wikipedia, and `pnpm puzzles 30` turns them into the next 30 days. The places so far are enough for about 95 days. `pnpm leave-out` keeps one out that was no fun. The files are in a private repo, and the commands only report numbers, because the owner plays too. See [decision 13](decisions/013-puzzles-from-a-program.md).
- `pnpm check` runs linting, type checks, unit tests, the build with its size limit, a dry run of the AWS setup, and the secret scan.
- `pnpm test:e2e` plays whole games in Chrome, Firefox and Safari's engine, at phone and desktop sizes.
- GitHub Actions runs all of that on every pull request, and GitHub protects `main`. See [decision 5](decisions/005-go-public-early.md).

## What's next

**Milestone 2:** a try on an Android phone and in Edge, and at least five people who test the live site. [The questions for them](TESTERS.md) are ready. They get the link once the site has its own address. The [roadmap](ROADMAP.md) has every step from here to the launch.

**Milestone 3, at the same time:** the owner looks at a few sample days, and the daily upload has to run by itself for a week.

## Open questions

- Which domain should the site use? It has to be chosen before the first real players, because saved games belong to the address.

## Known problems

- Everything a player has done is saved in their browser. Another browser, cleared data, or seven days without a visit in Safari starts them over, and so does moving the site to another address. [Decision 8](decisions/008-one-game-a-day.md) explains why that is fine for now.
- Edge and Android phones haven't been tested. On an iPhone 16 Pro, the owner has played a whole game in Chrome.
- Going back to an older version is written down in [DEPLOY.md](DEPLOY.md), but nobody has tried it yet.
- After a reload the map starts with its first view again. On a phone that view ends before Japan and New Zealand, so a pin placed there is out of sight until the player moves the map. It still counts.
- Getting from the map to "Confirm pin" takes about eight presses of the Tab key.
- When the last clue is bought, its button disappears and the keyboard focus is lost. The next press of Tab still goes to "Confirm pin".
- When Dependabot updates Playwright, the browser tests fail until someone also updates the image version in `ci.yml`. The error message says which version it needs.
