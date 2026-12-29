# Status

Last updated: 2026-12-28

**Milestone 1, a playable prototype, is built.** It is done once the owner has finished a game on a laptop and on a phone. Milestone 2, the AWS setup, comes next.

## What works

- `pnpm dev` starts the game at http://localhost:5173, and `pnpm phone` serves it to a phone on the same Wi-Fi.
- There are two practice puzzles of five rounds each, with clues to read, clues to buy, a pin, a result after every round and a total at the end.
- The pin can be placed by mouse, touch or keyboard. With the keyboard, arrow keys move a crosshair and Enter places the pin.
- A refresh brings the player back to the exact same round.
- If the puzzle or the map doesn't load, the game says so and offers another try.
- `pnpm check` runs linting, type checks, unit tests, the build with its size limit, and the secret scan.
- `pnpm test:e2e` plays whole games in Chrome, Firefox and Safari's engine, at phone and desktop sizes.
- GitHub Actions runs all of that on every pull request, and GitHub protects `main`. See [decision 5](decisions/005-go-public-early.md).

## Not built yet

- **Milestone 2:** the AWS setup and a live site.
- **Milestone 3:** the puzzle pipeline and real daily puzzles.
- **Milestone 4:** daily dates, stats, sharing, and the full accessibility and speed targets.

## Open questions

- The brief asks for a light mode, and the chosen look is dark. Is one look enough?
- Do "November 1932 in Oceania" (Emu War) and "History of the Sahara" (Timbuktu) give too much away as starting clues? The playtest should show it.
- Is the AWS account new, and is it on the Free Tier? This has to be known before Milestone 2.
- Which domain should the site use? It has to be chosen before Milestone 5.

## Known problems

- Edge and real phones haven't been tested.
- The map is heavy: about 13 MB for a game on a phone. [Decision 6](decisions/006-the-map.md) says why.
- Getting from the map to "Confirm pin" takes about eight presses of the Tab key.
- With the game open in two tabs, the tab that saved last wins.
- When Dependabot updates Playwright, the browser tests fail until someone also updates the image version in `ci.yml`. The error message says which version it needs.
