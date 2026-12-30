# Wikipin

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a world map.

For example, "Citadels", "Archaeoastronomy" and "1911 archaeological discoveries" all lead to Machu Picchu.

**[Play today's game](https://d2hs8tyh1ip5pc.cloudfront.net)**. It is open for testers, and the address will change before the launch.

![The result of a round on a laptop. On a dark map, a plane flies from the player's pin to the real place. Next to it: 405 km, 827 points, Pompeii.](docs/images/laptop-result.webp)

## How to play

There is a new game every day at midnight, and everyone gets the same one. It has five rounds, from easy to hard:

1. **Read the clues.** You start with three. One place is in all of these categories.
2. **Pin the place.** A round is worth up to 1,000 points, and less the further away your pin is.
3. **Stuck? Buy a hint.** There are up to three more clues, and each one gives away more. They lower what the round is worth to 850, 700 and then 500 points.

At the end you see all five places on the map, can read about each one on Wikipedia, and can share your result without giving anything away.

<p>
  <img src="docs/images/phone-round.webp" width="250" alt="A round on a phone: a world map, four clues with dots between them, a button for another hint that costs 150 points, and a button to confirm the pin." />
  <img src="docs/images/phone-result.webp" width="250" alt="The result on a phone: 689 km away, 610 points, with the flight from the pin to the Terracotta Army." />
  <img src="docs/images/phone-total.webp" width="250" alt="The end of the game of December 29 on a phone: a map with the flight to Pompeii, and a pop-up there that links to its Wikipedia article. Below it: Thanks for Playing, 3,344 of 5,000 points, and five small buttons with an emoji and the points of each round. The next game comes in 8 hours 42 minutes, above a button to share the results." />
</p>

New players are shown around in their first round:

<img src="docs/images/phone-tutorial.webp" width="774" alt="Three steps on a phone. Read the clues: they are Wikipedia categories, and one place is in all of them. The map is still dark. Pin the place: the map is lit, and the button for another hint too. Confirm your pin: a yellow pin is on Italy, and the closer it is, the more points it gets." />

## How it works

```mermaid
flowchart TB
  wiki[("Wikidata and<br/>Wikipedia")] --> maker["Puzzle maker"]
  maker --> private["Private repo<br/>with the puzzles"]
  private -- "every day" --> cloudfront["CloudFront<br/>and two private buckets"]
  repo["This repo"] -- "every release" --> cloudfront
  cloudfront --> game["The game,<br/>in the browser"]
  tiles["OpenFreeMap"] -- "map" --> game
```

- **It is only files.** There is no server, no database and no account. Saved games stay in the player's browser.
- **A program makes the puzzles.** It collects well-known places from Wikidata and Wikipedia, sorts their categories by how much they give away, and puts five places into each day. I never see them, because I want to play too.
- **Nobody can peek.** Puzzles are online two weeks ahead, so that nothing has to happen at midnight. A small function on CloudFront hands each one out only when its day has begun somewhere on Earth.
- **It costs about $0 a month,** on CloudFront's Free plan, with a firewall and no surprise bills.

**[How Wikipin works](docs/ARCHITECTURE.md)** explains all of this, with diagrams.

**Built with** TypeScript, React, MapLibre and Vite. Vitest and Playwright test it, AWS CDK describes the hosting, and GitHub Actions does the rest.

## Run it

You need [pnpm](https://pnpm.io/installation) 10 or 11, and [gitleaks](https://github.com/gitleaks/gitleaks), which looks for secrets before each commit. On a Mac, `brew install gitleaks` installs it. pnpm fetches the right version of Node by itself.

```bash
git clone https://github.com/d-kilc/wikipin.git
cd wikipin
pnpm install
pnpm dev
```

Then open http://localhost:5173. The real puzzles aren't in this repo, because they contain the answers. Two practice puzzles take turns instead.

To play on a phone, run `pnpm phone` and open the "Network" address it prints. The phone has to be on the same Wi-Fi.

## Check it

| Command         | What it does                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm check`    | Linting, type checks, unit tests, a build with a size limit, a dry run of the AWS setup, and a search for secrets |
| `pnpm test`     | Unit tests, run again on every change                                                                             |
| `pnpm test:e2e` | Browser tests against the built site, in Chrome, Firefox and Safari's engine                                      |
| `pnpm format`   | Fixes formatting and simple lint problems                                                                         |

The browser tests need their own copies of the browsers. `pnpm test:e2e:install` downloads them once, and they take about 900 MB of disk space.

GitHub Actions runs `pnpm check` and the browser tests on every pull request.

## Look after it

| Command                  | What it does                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `pnpm puzzles 30`        | Makes the next 30 days and sends them to the private repo. It only reports numbers.     |
| `pnpm leave-out Pompeii` | Keeps a place out of new puzzles, because it was no fun                                 |
| `pnpm sample 3`          | Shows three days made of places that never become a real puzzle, to judge the rules     |
| `pnpm collect`           | Collects the places from Wikidata and Wikipedia. The first time takes about 20 minutes. |

New versions go online after a merge to `main`, once I approve them on GitHub. [Putting the site online](docs/DEPLOY.md) has every step, also for going back to an older version. All of this needs access to the private repo and the AWS account.

## Find your way around

| Folder                             | What's in it                                         |
| ---------------------------------- | ---------------------------------------------------- |
| [`apps/web`](apps/web)             | The game, built with Vite, React and MapLibre        |
| [`packages/core`](packages/core)   | The game's rules, with no browser code               |
| [`tools/pipeline`](tools/pipeline) | Makes the daily puzzles, from Wikidata and Wikipedia |
| [`infra`](infra)                   | The AWS setup, as code                               |
| [`docs`](docs)                     | Everything below                                     |

| Page                                                            | What it answers                                          |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| [How Wikipin works](docs/ARCHITECTURE.md)                       | How do the parts fit together?                           |
| [Decisions](docs/decisions)                                     | Why is it built this way, and what else was considered?  |
| [Putting the site online](docs/DEPLOY.md)                       | How do new versions and puzzles get online?              |
| [Status](docs/STATUS.md)                                        | What works today, and what doesn't?                      |
| [Questions for testers](docs/TESTERS.md)                        | What do testers get asked, and what do the answers mean? |
| [Roadmap](docs/ROADMAP.md)                                      | What comes next?                                         |
| [Ideas](docs/IDEAS.md)                                          | What could come later?                                   |
| [Product](apps/web/PRODUCT.md) and [design](apps/web/DESIGN.md) | Who is it for, and how should it look?                   |
| [Brief](docs/BRIEF.md)                                          | What was the plan at the start?                          |

Good decisions to start with: [the map](docs/decisions/006-the-map.md), [one game a day](docs/decisions/008-one-game-a-day.md), [the hosting](docs/decisions/010-hosting.md), [puzzles from a program](docs/decisions/013-puzzles-from-a-program.md) and [no puzzle before its day](docs/decisions/015-no-puzzle-before-its-day.md).

## Licence and credits

The code is available under the [MIT licence](LICENSE).

The clues are category names from Wikipedia, whose text is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so the puzzle files use that licence too. This project isn't affiliated with or endorsed by the Wikimedia Foundation.

The map comes from [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://www.openmaptiles.org/), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright). The one in the browser tests is made from [Natural Earth](https://www.naturalearthdata.com/). The typeface is [B612](https://github.com/polarsys/b612), under the [SIL Open Font License](apps/web/src/fonts/OFL.txt).
