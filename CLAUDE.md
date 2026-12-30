# Wikipin

A daily map game. You see the Wikipedia categories a place is filed under, and you pin that place on a world map.

It is a portfolio project, so the code, the repo history and the finished site all matter.

- **Read [docs/STATUS.md](docs/STATUS.md) first.** It says what works, what's next and what's broken. Update it at the end of every session.
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the parts fit together,** with diagrams. Change it in the same pull request as the part it describes.
- **[docs/ROADMAP.md](docs/ROADMAP.md) has the milestones,** and every step that is left. Tick off what is done.
- **[docs/BRIEF.md](docs/BRIEF.md) is the full specification.** The answers at the top override the rest.
- **[docs/DEPLOY.md](docs/DEPLOY.md) says how the site gets online.**
- **[docs/decisions/](docs/decisions/) explains choices** that aren't obvious from the code.

## Rules that must never be broken

- **The live game never calls Wikipedia.** All data is collected ahead of time.
- **No future puzzles in this repo.** It is public, and puzzles contain the answers. Real ones go in `content/`, which git ignores and which is its own private repo.
- **Never name a future place, clue or answer** in chat, commits or the output of a command. The owner plays too. Only report numbers, and use `pnpm sample` to look at real rounds.
- **No AWS changes without the owner's OK.**
- **`packages/core` stays free of browser code.** That also means no React and no Node.

**Ask the owner every time** before merging to `main`, making the repo public, creating or changing anything in AWS, buying a domain, spending money, adding a third-party service, or deleting data. Committing, pushing branches and opening pull requests are fine without asking.

**Never commit** secrets, personal details or the owner's personal email. The project's public contact address is devcullen@proton.me. The commit hooks block every address that isn't listed in `.gitleaks.toml`.

## Commands

| Command          | What it does                                                                      |
| ---------------- | --------------------------------------------------------------------------------- |
| `pnpm install`   | Installs everything, including the right Node version, and turns on the git hooks |
| `pnpm dev`       | Starts the game at http://localhost:5173                                          |
| `pnpm phone`     | Builds the game and serves it to a phone on the same Wi-Fi                        |
| `pnpm check`     | Runs everything GitHub Actions runs, apart from the browser tests                 |
| `pnpm test`      | Runs the unit tests again on every change                                         |
| `pnpm test:e2e`  | Runs the browser tests against the built site                                     |
| `pnpm format`    | Fixes formatting and simple lint problems                                         |
| `pnpm collect`   | Gets places from Wikidata and Wikipedia into `content/`. Slow the first time      |
| `pnpm puzzles`   | Adds days with new puzzles and sends them to the private repo: `pnpm puzzles 30`  |
| `pnpm leave-out` | Keeps a place out of new puzzles, such as `pnpm leave-out Pompeii`                |
| `pnpm sample`    | Shows days made of places that never become a real puzzle                         |

## Layout

| Folder            | What's in it                                                     |
| ----------------- | ---------------------------------------------------------------- |
| `apps/web/`       | The game: Vite and React. Browser tests are in `e2e/`.           |
| `packages/core/`  | The rules: scoring, distance, dates, round states, puzzle format |
| `tools/pipeline/` | Makes the daily puzzles, from Wikidata and Wikipedia             |
| `infra/`          | The AWS setup in CDK. See `docs/DEPLOY.md`                       |
| `docs/`           | Brief, status, roadmap, ideas and decisions                      |

## How we work

- **Milestones:** build one at a time, as listed in the roadmap. At the end, show it working and say what isn't done or tested. Put good extra ideas in [docs/IDEAS.md](docs/IDEAS.md) instead of building them.
- **Commits:** one logical change each, in the Conventional Commits style (`feat:`, `fix:`, `test:`). Every commit passes `pnpm check`.
- **Pull requests:** short branches. Say what changed, why, and how it was tested, with screenshots for visual changes.
- **Tests first** for scoring, distance, dates, round states, leak detection and the CloudFront Function. Fix the cause of a failure. Never skip, weaken or delete a test to get a pass.
- **Browser tests** import `test` from `e2e/fixtures.ts`, which also fails on requests to other sites and on page errors. It answers for the map server, which tests must never contact.
- **Imports** include the file extension (`./rules.ts`), because Node runs these files as they are.
- **Visual changes:** look at them in a browser, at phone and desktop sizes, before saying they work.
- **Look up current documentation** for MapLibre, CDK, CloudFront and GitHub Actions. All of them changed in 2026.
- **Decisions:** record important ones in `docs/decisions/` in half a page: what we chose, what else we considered, and why.

## Skills

- `plan-eng-review` before Milestone 1, `code-review` before each merge, `qa` at the end of each milestone, and `security-review` before the first deployment and before launch.
- `plan-eng-review` and `qa` come from [gstack](https://github.com/garrytan/gstack), which the owner installed for all projects.
- `impeccable` for all interface design. Read `apps/web/PRODUCT.md` and `apps/web/DESIGN.md` first. The skill isn't in the repo. Install it with `npx impeccable@4.13.21 install --providers=claude --scope=project --no-hooks`.
- Don't start subagents unless the owner asks.
