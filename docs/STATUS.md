# Status

Last updated: 2026-12-29

**Milestone 1, a playable prototype, is done.** The owner has played it, and the changes they asked for are in. Milestone 2, a live site to test, comes next.

## What works

- `pnpm dev` starts the game at http://localhost:5173, and `pnpm phone` serves it to a phone on the same Wi-Fi.
- The site opens on today's game: five rounds with clues to read, clues to buy, a pin and a result, and a total at the end. Until Milestone 3 brings real daily puzzles, it takes turns between two practice puzzles.
- Each day's game can be played once. The next one comes at midnight, by the player's own calendar. See [decision 8](decisions/008-one-game-a-day.md).
- `?practice=1` and `?practice=2` open the practice puzzles, which can be played again and again.
- In the summary, each answer opens to a line about the place and a link to its Wikipedia article.
- Players can share their results as text: the total, a coloured square for each round, and a link. A phone opens its share menu, and a computer copies the text.
- A switch on the map shows or hides the names of places. They cost no points, but the results say "with labels". See [decision 9](decisions/009-labels-on-the-map.md).
- New players are shown around in their first round, in three short steps. Their browser remembers that they have played. A question mark in the corner explains the same steps at any time.
- An About page credits Wikipedia, Wikidata and the map, and says what the browser saves. Addresses that don't exist lead to a page that says so.
- The pin can be placed by mouse, touch or keyboard. With the keyboard, arrow keys move a crosshair and Enter places the pin.
- A refresh brings the player back to the exact same round, and a second tab shows the same game.
- It fits phones held upright or sideways, and text twice the usual size.
- If the puzzle or the map doesn't load, the game says so and offers another try.
- The map stays sharp up close. It comes from OpenFreeMap, the only other server that the game contacts. See [decision 6](decisions/006-the-map.md).
- The browser refuses anything that isn't on a short list: the site's own files and the map server. The browser tests run with that list too.
- The AWS setup is code, in `infra/`, with tests. A workflow for GitHub uploads the site once it exists. See [decision 10](decisions/010-hosting.md) and [DEPLOY.md](DEPLOY.md).
- `pnpm check` runs linting, type checks, unit tests, the build with its size limit, a dry run of the AWS setup, and the secret scan.
- `pnpm test:e2e` plays whole games in Chrome, Firefox and Safari's engine, at phone and desktop sizes.
- GitHub Actions runs all of that on every pull request, and GitHub protects `main`. See [decision 5](decisions/005-go-public-early.md).

## What's next

**Milestone 2:** a live site on AWS, and at least five people who test it. The About page and the AWS setup are written, but nothing exists in AWS yet. That needs a security review and the owner's OK. The [roadmap](ROADMAP.md) has every step from here to the launch.

## Open questions

- Do "November 1932 in Oceania" (Emu War) and "History of the Sahara" (Timbuktu) give too much away as starting clues? This matters again in Milestone 3, when the daily puzzles are chosen.
- Which domain should the site use? It has to be chosen before the first real players, because saved games belong to the address.
- Where does the job run that uploads new puzzles? It is needed in Milestone 3, because no more than 14 days may be online ahead of time.

## Known problems

- Everything a player has done is saved in their browser. Another browser, cleared data, or seven days without a visit in Safari starts them over, and so does moving the site to another address. [Decision 8](decisions/008-one-game-a-day.md) explains why that is fine for now.
- Edge and real phones haven't been tested.
- The AWS setup and the upload have never run for real. Tests and a dry run are all there is so far.
- After a reload the map starts with its first view again. On a phone that view ends before Japan and New Zealand, so a pin placed there is out of sight until the player moves the map. It still counts.
- Getting from the map to "Confirm pin" takes about eight presses of the Tab key.
- When the last clue is bought, its button disappears and the keyboard focus is lost. The next press of Tab still goes to "Confirm pin".
- When Dependabot updates Playwright, the browser tests fail until someone also updates the image version in `ci.yml`. The error message says which version it needs.
