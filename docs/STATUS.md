# Status

Last updated: 2026-12-28

**Milestone 0, the foundation, is done. Milestone 1, a playable prototype, comes next.** There is no game yet, only an empty page.

## What works

- `pnpm dev` starts the page at http://localhost:5173.
- `pnpm check` runs linting, type checks, unit tests, the build with its size limit, and the secret scan.
- `pnpm test:e2e` checks the page in Chrome, Firefox and Safari's engine, at phone and desktop sizes.
- GitHub Actions runs all of that on every pull request.
- Git hooks run the quick checks before each commit and refuse pushes to `main`.

## Next: Milestone 1, a playable prototype

1. Run `plan-eng-review` before writing any game code.
2. Write the game rules, tests first: scoring, distances, puzzle format and round states.
3. Choose the look. Impeccable shows a few directions, and the owner picks one before any screens are built.
4. Build the map and screens: pins by mouse, touch and keyboard, then the reveal, the summary and a retry message. A refresh restores the exact round.
5. Add ten rounds, as two practice puzzles of five.
6. Test full games in the browser. Then the owner plays one on a laptop and one on a phone.

Daily dates, stats, sharing, full accessibility and speed targets come in Milestone 4.

### The five extra places

These join the brief's five starter rounds. All ten are for practice only and never become daily puzzles. Every clue is a real category, checked on 2026-12-28.

| Place           | Wikidata ID | Lat, lon                  | Starting clues                                                                    | Extra clues, in order                                                                                     |
| --------------- | ----------- | ------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Woodstock       | Q164815     | 41.70138889, -74.88027778 | Commemorative stamps · Media franchises · Free festivals                          | Hippie movement · Catskills · 1969 in New York (state)                                                    |
| Terracotta Army | Q47672      | 34.385, 109.273056        | Infantry units and formations · Funerary art · 1974 archaeological discoveries    | Sculptures of horses · Qin dynasty · Museums in Xi'an                                                     |
| Robben Island   | Q192493     | -33.805, 18.37            | Penguin colonies · Nature reserves · Prison islands                               | South African heritage sites · Nelson Mandela · Suburbs of Cape Town                                      |
| Tunguska event  | Q125953     | 60.90305556, 101.90972222 | Unsolved problems in physics · 1908 explosions · 20th-century astronomical events | Meteorite falls · June 1908 in Asia · Natural disasters in Siberia                                        |
| Emu War         | Q14665      | -31.02711, 118.48622      | Pest control campaigns · 1932 in military history · November 1932 in Oceania      | Australian humour · Non-combat military operations involving Australia · Agriculture in Western Australia |

- The Emu War's coordinates come from Wikidata, because its Wikipedia article has none.
- "November 1932 in Oceania" and Timbuktu's "History of the Sahara" are a little too regional for starting clues. The playtest will show whether that matters.
- The one-line summaries still have to be fetched from Wikidata.

## Open questions

- Should the repo go public before Milestone 2? See [decision 1](decisions/001-private-until-ready.md).
- Is the AWS account new, and is it on the Free Tier? This has to be known before Milestone 2.
- Is "Mapfishing" free to use? The earlier search covered the old working title, so the name needs its own check, including trademarks and domains.

## Known problems

- `main` is only protected by a local hook, which `--no-verify` skips.
- Edge and real phones haven't been tested.
- When Dependabot updates Playwright, the browser tests fail until someone also updates the image version in `ci.yml`. The error message says which version it needs.
- With double-size text on a screen 320 pixels wide, the title runs off the side. Milestone 1 replaces this page, and its design has to pass that test.
