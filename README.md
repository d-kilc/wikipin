# Wikipin

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a world map.

For example, "Citadels", "Archaeoastronomy" and "1911 archaeological discoveries" all lead to Machu Picchu.

![The result of a round on a laptop. On a dark map, a plane flies from the player's pin to the real place. Next to it: 405 km, 827 points, Pompeii.](docs/images/laptop-result.webp)

<p>
  <img src="docs/images/phone-round.webp" width="250" alt="A round on a phone: a world map, four clues with dots between them, a button for another hint that costs 150 points, and a button to confirm the pin." />
  <img src="docs/images/phone-result.webp" width="250" alt="The result on a phone: 689 km away, 610 points, with the flight from the pin to the Terracotta Army." />
  <img src="docs/images/phone-total.webp" width="250" alt="The end of the game of December 29 on a phone: a map with the flight to Pompeii, and a pop-up there that links to its Wikipedia article. Below it: Thanks for Playing, 3,344 of 5,000 points, and five small buttons with an emoji and the points of each round. The next game comes in 8 hours 42 minutes, above a button to share the results." />
</p>

New players are shown around in their first round:

<img src="docs/images/phone-tutorial.webp" width="774" alt="Three steps on a phone. Read the clues: they are Wikipedia categories, and one place is in all of them. The map is still dark. Pin the place: the map is lit, and the button for another hint too. Confirm your pin: a yellow pin is on Italy, and the closer it is, the more points it gets." />

**Status:** a prototype, online for testers at an address that will change. There is a new game every day, with places that a program picks. [docs/STATUS.md](docs/STATUS.md) says what works, and [docs/ROADMAP.md](docs/ROADMAP.md) what comes next.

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

| Command         | What it does                                                                              |
| --------------- | ----------------------------------------------------------------------------------------- |
| `pnpm check`    | Linting, type checks, unit tests, a production build with a size limit, and a secret scan |
| `pnpm test`     | Unit tests, run again on every change                                                     |
| `pnpm test:e2e` | Browser tests against the built site, in Chrome, Firefox and Safari's engine              |
| `pnpm format`   | Fixes formatting and simple lint problems                                                 |

The browser tests need their own copies of the browsers. `pnpm test:e2e:install` downloads them once, and they take about 900 MB of disk space.

GitHub Actions runs `pnpm check` and the browser tests on every pull request.

## Find your way around

| Folder                             | What's in it                                         |
| ---------------------------------- | ---------------------------------------------------- |
| [`apps/web`](apps/web)             | The game, built with Vite, React and MapLibre        |
| [`packages/core`](packages/core)   | The game's rules, with no browser code               |
| [`tools/pipeline`](tools/pipeline) | Makes the daily puzzles, from Wikidata and Wikipedia |
| [`infra`](infra)                   | The AWS setup, as code                               |
| [`docs`](docs)                     | The full brief, status, roadmap, ideas and decisions |

## Licence and credits

The code is available under the [MIT licence](LICENSE).

The clues are category names from Wikipedia, whose text is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so the puzzle files use that licence too. This project isn't affiliated with or endorsed by the Wikimedia Foundation.

The map comes from [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://www.openmaptiles.org/), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright). The one in the browser tests is made from [Natural Earth](https://www.naturalearthdata.com/). The typeface is [B612](https://github.com/polarsys/b612), under the [SIL Open Font License](apps/web/src/fonts/OFL.txt).
