# How Wikipin works

Wikipin is a website made of files, and nothing else. There is no server of our own, no database and no account. A program makes the puzzles ahead of time, GitHub puts them online, CloudFront hands them out, and the player's browser does the rest.

This page explains the whole system. [The decisions](decisions/) say why each part is the way it is, and [DEPLOY.md](DEPLOY.md) has the commands for running it.

- [The big picture](#the-big-picture)
- [One puzzle, from start to finish](#one-puzzle-from-start-to-finish)
- [Part 1: making puzzles](#part-1-making-puzzles)
- [Part 2: putting things online](#part-2-putting-things-online)
- [Part 3: handing them out](#part-3-handing-them-out)
- [Part 4: playing](#part-4-playing)
- [Security and privacy](#security-and-privacy)
- [How it is tested](#how-it-is-tested)
- [When something breaks](#when-something-breaks)
- [What it costs, and where it ends](#what-it-costs-and-where-it-ends)

## The big picture

```mermaid
flowchart TB
  subgraph make["1. Make: the owner's computer"]
    wiki[("Wikidata and<br/>Wikipedia")]
    pipeline["Puzzle maker<br/>tools/pipeline"]
    wiki -- "pnpm collect" --> pipeline
  end

  subgraph github["2. Upload: GitHub"]
    private["Private repo<br/>daily-puzzles"]
    public["Public repo<br/>wikipin"]
    daily["Daily upload<br/>the next 14 days"]
    release["Release<br/>the owner approves it"]
    private --> daily
    public --> release
  end

  subgraph aws["3. Hand out: AWS"]
    puzzles[("Bucket<br/>puzzles")]
    site[("Bucket<br/>site")]
    rule{{"Has the day<br/>begun?"}}
    cloudfront["CloudFront<br/>with a firewall"]
    puzzles --> rule --> cloudfront
    site --> cloudfront
  end

  subgraph play["4. Play: the browser"]
    game["The game<br/>apps/web and packages/core"]
    storage[("Browser storage<br/>saved games")]
    game <--> storage
  end

  tiles["OpenFreeMap<br/>map tiles"]

  pipeline -- "pnpm puzzles 30" --> private
  daily --> puzzles
  release --> site
  cloudfront --> play
  tiles --> play
```

Three rules hold it together:

1. **The live game never calls Wikipedia.** All data is collected ahead of time, so the game is fast, and Wikipedia doesn't notice our players.
2. **No future puzzle is ever in public.** Puzzles contain the answers. They stay in a private repo and a private bucket until their day has begun.
3. **The rules of the game know nothing about browsers.** `packages/core` is plain TypeScript. The game, the puzzle maker and the tests all use the same code.

| Folder           | What it is                                                              | Runs                               |
| ---------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| `packages/core`  | The rules: rounds, points, distances, days, saves and the puzzle format | Everywhere                         |
| `apps/web`       | The game: React for the screens, MapLibre for the map                   | In the player's browser            |
| `tools/pipeline` | The puzzle maker                                                        | On the owner's computer, on GitHub |
| `infra`          | The AWS setup as code, and the check of the live site                   | On the owner's computer, on GitHub |
| `content`        | The puzzles. A private repo of its own, which Git ignores here          | Nowhere, it is only data           |

## One puzzle, from start to finish

```mermaid
sequenceDiagram
  autonumber
  actor Owner
  participant Private as Private repo
  participant Job as Daily job
  participant Bucket as Puzzle bucket
  participant CloudFront
  actor Player

  Owner->>Private: pnpm puzzles 30
  Note over Private: One file a day, such as 2027-02-01.json
  loop Every day
    Job->>Private: Read the next 14 days
    Job->>Bucket: Upload them
  end
  Player->>CloudFront: Too early: /puzzles/2027-02-01.json
  CloudFront-->>Player: 404, like any wrong address
  Note over CloudFront: February 1 begins in the first time zone
  Player->>CloudFront: The same address again
  CloudFront->>Bucket: Get the file
  Bucket-->>Player: The puzzle
```

A puzzle is one small file of about 3 KB, and it never changes. It has five places. Each has a name, a short description, its position, a link to its Wikipedia article, three clues to start with and three to buy. [`puzzle.ts`](../packages/core/src/puzzle.ts) is the exact format. Both the puzzle maker and the game check every file against it.

## Part 1: making puzzles

Nobody chooses the places by hand, because the owner plays too. The commands only report numbers.

| Step             | What happens                                                                                                                                                                              | Code                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Find and look up | Asks Wikidata and Wikipedia, one request at a time. Every answer is kept on disk, so nothing is asked twice.                                                                              | [`collect.ts`](../tools/pipeline/src/collect.ts), [`wikimedia.ts`](../tools/pipeline/src/wikimedia.ts) |
| Leave out        | Refuses places that are too large for a pin, hardly known, cruel, or too recent                                                                                                           | [`fit.ts`](../tools/pipeline/src/fit.ts)                                                               |
| Judge clues      | Throws out clues that contain the answer. Sorts the rest by how much they give away: `vague`, `region`, `hint`, `country` or `near`                                                       | [`clues.ts`](../tools/pipeline/src/clues.ts)                                                           |
| Choose           | Three vague clues to start with, and three that get stronger. A place without enough good clues is dropped, and so is one that starts with nearly the same clues as a better known place. | [`choose.ts`](../tools/pipeline/src/choose.ts)                                                         |
| Put into days    | From well known to hardly known, on at least three continents, with at most two of a kind and two volcanoes, and not too close together                                                   | [`days.ts`](../tools/pipeline/src/days.ts)                                                             |
| Check and save   | Looks for the answer in the clues once more, uses no place twice in a year, and sends the files to the private repo                                                                       | [`plan.ts`](../tools/pipeline/src/plan.ts), [`add-days.ts`](../tools/pipeline/src/add-days.ts)         |

The order of the days is random. This code is public, so anyone could work out a fixed one. A tenth of all places never becomes a puzzle. `pnpm sample` shows days made of those, so that the owner can judge the rules without seeing an answer.

More about this: [decision 13](decisions/013-puzzles-from-a-program.md).

## Part 2: putting things online

Two jobs on GitHub upload to AWS. Neither has a lasting key. GitHub signs who is asking, and AWS lends a key that works for at most an hour.

|                   | A new version of the game                                     | The next puzzles                                                                            |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Workflow          | [`deploy.yml`](../.github/workflows/deploy.yml)               | [`upload-puzzles.yml`](../.github/workflows/upload-puzzles.yml), called by the private repo |
| Starts            | After a merge to `main` that changes the game                 | Every day                                                                                   |
| Approval          | The owner, every time                                         | Nobody. It is only data, and it has to work while everyone sleeps.                          |
| May do            | Add files to the site, and tell CloudFront to forget old ones | Add files to the puzzles                                                                    |
| Checks afterwards | The whole site from outside, security included                | That today's puzzle opens, and a future one doesn't                                         |

- **Building and uploading are separate jobs.** The packages that we use never run where AWS lets us in.
- **The page of the game goes up last,** so nobody gets a page whose files aren't there yet. Old files stay, so a tab that is still open keeps working.
- **The daily job fails when fewer than 14 days are ready.** GitHub then writes to the owner, almost two weeks before players would notice.

The AWS setup itself is code too, in [`infra/src/site-stack.ts`](../infra/src/site-stack.ts). Only the owner changes it, from their own computer.

## Part 3: handing them out

The site is at `wikipin.app`. GoDaddy sold the domain, and AWS's DNS service, Route 53, answers for it. AWS also hands out the certificate and renews it. More about this: [decision 16](decisions/016-one-site-at-its-own-address.md).

Every request goes through CloudFront, on its Free plan. In front of it stands a firewall that blocks known attacks and floods. Behind it are two private buckets, which nobody can open directly.

```mermaid
flowchart TB
  request(["Request"]) --> firewall["Firewall"]
  firewall --> path{"Address begins with<br/>/puzzles/ ?"}
  path -- "yes" --> day{"A real date that has<br/>begun somewhere?"}
  day -- "no" --> notfound(["404"])
  day -- "yes" --> puzzles[("Bucket<br/>puzzles")]
  path -- "no" --> page["/about becomes /about.html"]
  page --> site[("Bucket<br/>site")]
  puzzles --> headers["Add security headers"]
  site --> headers
  headers --> answer(["Answer"])
```

Three small functions run on CloudFront:

- [`puzzle.js`](../infra/edge/puzzle.js) guards the puzzles. It only accepts `/puzzles/YYYY-MM-DD.json`, and only once that day has begun in the first time zone on Earth, 14 hours ahead of UTC. A future day and a disguised address get the same 404.
- [`request.js`](../infra/edge/request.js) finds the file for a page. At any other address than `wikipin.app`, it leads there.
- [`response.js`](../infra/edge/response.js) adds the headers that say what the page may load.

The puzzles are in a bucket of their own, so no trick with an address can lead from the site's files to one. More about this: [decision 10](decisions/010-hosting.md) and [decision 15](decisions/015-no-puzzle-before-its-day.md).

| File                  | Browsers keep it for               | Why                                                |
| --------------------- | ---------------------------------- | -------------------------------------------------- |
| `/assets/*`           | A year                             | Its name changes whenever its content does         |
| `/`, `/about`, others | No time, they ask again every time | A new version should be there at once              |
| `/puzzles/*`          | An hour                            | It hardly ever changes, but a mistake can be fixed |

## Part 4: playing

### Loading

1. The page loads with the game's code, less than 100 KB of it. The build fails if it gets bigger.
2. [`chooseGame.ts`](../apps/web/src/chooseGame.ts) decides what to play: the puzzle for the date on the player's own calendar, or a practice puzzle such as `?practice=1`.
3. [`loadPuzzle.ts`](../apps/web/src/loadPuzzle.ts) gets the puzzle and checks it. The clues are on the screen.
4. The map loads after that, because it is much larger than everything else. The tiles come from OpenFreeMap.

### The rules

The whole game is one state and a list of events, in [`game.ts`](../packages/core/src/game.ts). The screens send events and show the state. They never count points or rounds themselves.

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> guessing: loaded
  loading --> error: failed
  error --> loading: retry
  guessing --> guessing: move the pin, buy a clue
  guessing --> revealed: confirm
  revealed --> guessing: next round
  revealed --> finished: after round 5
  finished --> guessing: play again, only in practice
```

A round is worth up to 1,000 points:

```
points = 1000 × clues × e^(−(distance − 25 km) / 2000 km)
```

`clues` is 1 at first, and 0.85, 0.7 or 0.5 after one, two or three extra clues. A pin within 25 km counts as exact, or a little further for large places. All of these numbers are in [`rules.ts`](../packages/core/src/rules.ts).

### Saving

After every change, the browser saves what the player did: pins and bought clues, one entry for each day. Distances and points are worked out again each time, so they can't disagree with the pins. A save names the places it belongs to, and one that is damaged or belongs to another puzzle starts a fresh game.

The same entry is how the site knows that today's game has been played. If two tabs are open, the one that is behind follows the other. More about this: [decision 7](decisions/007-saving-a-game.md) and [decision 8](decisions/008-one-game-a-day.md).

### The map

[MapLibre](https://maplibre.org) draws the world from OpenStreetMap's data, in [a style of our own](../apps/web/src/map/style.ts). Everything that belongs to the game lies on top as normal page elements: the pin, the flights, the pop-ups and the crosshair for players with a keyboard. More about this: [decision 6](decisions/006-the-map.md).

### On your own computer

This repo has no real puzzles. `pnpm dev` and the browser tests use the two practice puzzles instead, which take turns. [`practice-days.ts`](../apps/web/vite/practice-days.ts) does that, and it never becomes part of the built site.

## Security and privacy

| What could go wrong                    | What stands in the way                                                                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Someone opens tomorrow's puzzle        | The function on CloudFront, a bucket of its own, and a private repo. Every upload tries it and fails if it works.                                           |
| A puzzle gets into this public repo    | Git ignores `content/`, the only folder that the puzzle maker writes to. A test fails if the site's own files hold any puzzle besides the two for practice. |
| A strange script gets into the page    | The browser refuses everything that isn't on a short list: our own files and the map server                                                                 |
| Someone gets hold of an AWS key        | There is none to get. Each job borrows one for a short time, and it can only add files.                                                                     |
| A dependency turns bad                 | Exact versions, a few days of waiting for new ones, and no foreign code in the upload jobs                                                                  |
| A secret is committed by mistake       | A scan before every commit and on GitHub                                                                                                                    |
| A flood of visitors makes it expensive | The Free plan has a fixed price of $0. Emails go out if the AWS account ever costs $1, $5 or $10 a month.                                                   |

We collect nothing about our players. There are no cookies, no accounts and no visitor counts. CloudFront and the map server see their IP address, as any server does, and the About page says so.

One thing is possible on purpose: today's answers are in the file that the browser gets, so a player who really wants to can look them up. That is fine as long as there is no leaderboard.

## How it is tested

| Check          | What it covers                                                                                                     | When                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Unit tests     | Rules, points, days and time zones, clue leaks, the CloudFront functions, and what the AWS setup allows            | Before every commit, on GitHub |
| Browser tests  | Whole games in Chrome, Firefox and Safari's engine, at phone and desktop sizes. They use a small map of their own. | On GitHub                      |
| Build          | The size limit for the first screen                                                                                | On GitHub                      |
| Dry run of AWS | That the setup is complete and valid                                                                               | On GitHub                      |
| Live check     | The real site from outside: pages, headers, today's puzzle, and that nothing private opens                         | After every release            |
| Daily check    | Today's puzzle opens, and one in three days doesn't                                                                | Every day                      |

`main` only takes changes from pull requests that pass all of the checks on GitHub.

## When something breaks

| What breaks                | What players notice                                                               | What to do                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The daily upload           | Nothing for almost two weeks                                                      | GitHub writes to the owner. Fix it and run it again.                                               |
| We run out of puzzles      | Nothing for almost two weeks, then "The puzzle didn't load"                       | `pnpm puzzles 30`. If there are too few places, search more widely.                                |
| A round is wrong or no fun | One bad round                                                                     | Correct its file in the private repo and upload. `pnpm leave-out` keeps the place out of new days. |
| A bad version of the game  | Whatever is broken                                                                | [Go back to an older version](DEPLOY.md#back-to-an-older-version)                                  |
| OpenFreeMap                | "The map didn't load", with a button to try again. A game can't go on without it. | Wait, or serve the tiles ourselves. Everything it uses is open.                                    |
| The browser blocks storage | The game works, but a reload starts it over                                       | Nothing                                                                                            |

## What it costs, and where it ends

**Costs:** about $0 a month, plus the domain once a year. CloudFront's Free plan includes the firewall, 1 million requests and 100 GB a month, and the GitHub jobs fit into the free minutes.

**Limits**

- Saved games live in one browser. Clearing its data, or changing the site's address, starts a player over.
- Everything that compares players needs a server: rankings, friends or a history that can't get lost. [There is a plan](ideas/streaks-and-averages.md) for when enough people play.
- The places so far are enough for about 95 days. More of them need a wider search, such as places that are known in fewer than 20 languages.
