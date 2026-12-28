# Mapfishing

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a blank world map.

For example, "Citadels", "Archaeoastronomy" and "1911 archaeological discoveries" all lead to Machu Picchu.

**Status:** early development. The foundation is ready, but there is no game to play yet. [docs/STATUS.md](docs/STATUS.md) has the details.

## Run it

You need [pnpm](https://pnpm.io/installation) 10 or 11, and [gitleaks](https://github.com/gitleaks/gitleaks), which looks for secrets before each commit. On a Mac, `brew install gitleaks` installs it. pnpm fetches the right version of Node by itself.

```bash
git clone https://github.com/d-kilc/mapfishing.git
cd mapfishing
pnpm install
pnpm dev
```

Then open http://localhost:5173.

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

| Folder                           | What's in it                                        |
| -------------------------------- | --------------------------------------------------- |
| [`apps/web`](apps/web)           | The game, built with Vite and React                 |
| [`packages/core`](packages/core) | The game's rules, with no browser code              |
| [`docs`](docs)                   | The full brief, current status, ideas and decisions |

## Licence and credits

The code is available under the [MIT licence](LICENSE).

The clues are category names from Wikipedia, whose text is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so the puzzle files use that licence too. This project isn't affiliated with or endorsed by the Wikimedia Foundation.
