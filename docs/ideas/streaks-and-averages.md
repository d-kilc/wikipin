# Streaks, averages and a server

An idea for after the launch. The owner asked for it on 2026-12-29: keep track of streaks, of average scores, and of everyone's games. Nothing here is built yet, except what the browser already saves.

## In short

- **One player's own numbers need no server.** Streaks, averages and a calendar can be worked out from the days that the browser keeps. It has kept them since [decision 8](../decisions/008-one-game-a-day.md), so no day played from now on is missing.
- **A server is needed for three things:** to keep a history that a browser loses, to show the same history on a phone and a laptop, and to compare a player with everyone else.
- **It can come in four steps,** and each is useful without the next:
  1. Your own numbers, in the browser
  2. Everyone's results, without accounts
  3. A history that can't get lost
  4. Friends, and maybe a leaderboard

## What players would get

| What                                                               | Step | Server? | Knows who you are? |
| ------------------------------------------------------------------ | ---- | ------- | ------------------ |
| Current streak and best streak                                     | 1    | No      | No                 |
| Average, best day and spread of scores                             | 1    | No      | No                 |
| A calendar of the days played, each with its five coloured squares | 1    | No      | No                 |
| "Better than 72% of 1,240 players today"                           | 2    | Yes     | No                 |
| The average of each round, and the day's hardest place             | 2    | Yes     | No                 |
| The history is still there on a new phone, or after clearing data  | 3    | Yes     | By a random number |
| The same history on a phone and a laptop                           | 3    | Yes     | By a random number |
| A table for a group of friends                                     | 4    | Yes     | By a chosen name   |
| A leaderboard for everyone                                         | 4    | Yes     | By a chosen name   |

## What is saved today

One entry a day, under a name such as `wikiplace:2026-12-29`:

```json
{
  "version": 1,
  "phase": "finished",
  "guesses": [
    { "id": "Q43332", "lat": 41.2, "lon": 12.9, "extraClues": 1, "labels": false, "points": 762 }
  ],
  "current": null
}
```

There are five guesses in a finished game. The `points` are there for this idea only: without them, adding up a year would mean loading a year of puzzles.

A day takes about 600 characters, which is 1.2 KB in browsers that use two bytes for each. A year is then about 0.4 MB, and [browsers allow 5 MB](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). So nothing has to be thrown away for more than ten years.

## Rules for the numbers

These have to be the same everywhere, so they belong in `packages/core`, with tests written first.

- **A day counts** when all five rounds are finished. A game that runs past midnight counts for the day it belongs to.
- **The streak** is the number of finished days in a row, up to today. Until today's game is finished it runs up to yesterday, so nobody wakes up to a streak of zero.
- **The average** is the average total of all finished days.
- **The spread** counts days in five groups of 1,000 points.
- **Work the streak out from the days each time.** A counter that goes up by one drifts sooner or later: a day is saved twice, or a clock is wrong, and nobody can tell what the right number was.
- **Days are dates on the player's calendar,** never 24 hours. Clock changes then don't matter.

## Step 1: your own numbers, in the browser

The brief has this in Milestone 4. It needs no server, no accounts and no new costs.

- `packages/core` gets one function that turns the saved days into the numbers. It ignores damaged entries.
- The summary shows the streak and the average below the total. The rest goes in a dialog, because the summary mustn't fill up with numbers.
- **Moving a history by hand** would already work without a server. "Use on another device" could show a QR code with a link that has the history after a `#`. Browsers never send that part of an address anywhere. With the totals only, a year fits in about 1 KB.

**What can still go wrong:** the history goes when someone clears their browser's data. Safari also [deletes it after seven days](https://webkit.org/tracking-prevention/) without a visit, unless the game was added to the home screen. Whoever plays every day won't notice.

## Step 2: everyone's results, without accounts

When a game is finished, the browser sends the day, the five scores, the hints and whether there were labels. It sends no name and no number that stands for the player. The server adds the result to that day's totals and answers with them.

### How it would be built

```
Player → CloudFront → /api/* → one Lambda function → one DynamoDB table
```

- **One item for each day** holds how many people played, the sum for each round, and how many totals fell into each of 50 groups of 100 points. That is enough for "Better than 72%". Single results aren't kept.
- **Sending twice must not count twice.** The browser makes up a random number for each game and sends it along. The table remembers it for two days and then deletes it by itself.
- **The server checks what it can.** The day has to be today somewhere on Earth, there have to be five scores, and none can be higher than its hints allow.
- **It can't check the rest.** The answers are in the file that the browser gets, so anyone can send a perfect score. In an average of hundreds, a few of those hardly matter. For a leaderboard they would.
- **The game never waits for it.** If the server is slow or down, the summary simply leaves these numbers out.
- **Too few players say nothing.** Below about 20 results a day, the percentage stays hidden.

### Things to know about AWS

Checked on 2026-12-29:

- Calls to `/api/*` count towards the [Free plan's](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) 1 million requests a month, and take one of its five cache behaviours. Its managed policies are enough for this.
- CloudFront can be the only one allowed to call the function. The browser then has to [send a SHA-256 of the request's body](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html) in a header. Browsers can work that out by themselves.
- The firewall's limit for each IP address, which the brief already plans, also covers `/api/*`.

### What it would cost

For 1,000 players a day, or 30,000 games a month:

| Part                                                                    | Each month                        | Cost             |
| ----------------------------------------------------------------------- | --------------------------------- | ---------------- |
| [DynamoDB](https://aws.amazon.com/dynamodb/pricing/on-demand/), writing | About 100,000 at $0.625 a million | $0.06            |
| DynamoDB, storage                                                       | Far below the free 25 GB          | $0               |
| [Lambda](https://aws.amazon.com/lambda/pricing/)                        | 30,000 of 1 million free calls    | $0               |
| CloudFront                                                              | 30,000 of 1 million requests      | Part of the plan |

The other requests of those players matter more. The site, its puzzle and its fonts take ten requests on a first visit, so 1,000 players a day use at most a third of the plan. The map doesn't count, because its tiles come from OpenFreeMap.

To keep a flood of calls from becoming a bill, the function gets a limit on how many copies run at once, and the table a limit on writes per second.

### Why these services

- **DynamoDB:** costs nothing while nobody plays, and every question here is about one day or one player, which is what it is good at.
- **A Postgres database** would answer more kinds of questions. But it costs money around the clock, or sleeps and has to wake up, or belongs to one more company.
- **A service with everything ready,** such as Firebase, is quicker to start with. It would load that company's scripts, which the brief rules out, and split the project over two providers.

## Step 3: a history that can't get lost

Now the server keeps every player's days, so it has to recognise a player.

**A random number is enough to start with.** The browser gets one from our server, in a cookie that scripts can't read. Safari's seven days are only for what scripts save, so this also protects the history of someone who plays once a fortnight.

**To use it on a second device,** in the order I would try them:

| Way               | For                                            | Against                                                           |
| ----------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| A link or QR code | No personal data, nothing to remember          | Whoever loses all their devices loses the history                 |
| A passkey         | No password, and phones already keep them safe | More work, and it only ever works for one domain                  |
| A link by email   | Everybody knows it                             | We would hold email addresses, and have to send mail that arrives |
| Google or Apple   | Two taps                                       | Another company knows who plays, and Apple's costs $99 a year     |

A link first, then passkeys. Email or Google only if players ask for them.

### What the table holds

| Key                                 | Holds                                                          |
| ----------------------------------- | -------------------------------------------------------------- |
| `PLAYER#<number>`, `DAY#2026-12-29` | Five scores, hints, whether there were labels, when it came in |
| `PLAYER#<number>`, `PROFILE`        | When it was made and last used                                 |
| `TOTALS`, `DAY#2026-12-29`          | Step 2's totals                                                |

One query gets all days of a player. A year is about 100 KB.

### Rules for joining two histories

This is where such a system goes wrong, so it needs the most tests.

1. **The first result of a day wins.** Playing the day again in another browser changes nothing. The database can enforce that itself.
2. **Days are joined, never added up.** Two browsers with the same day make one day.
3. **Ask before joining.** On a family computer, the games in the browser may be somebody else's. "This browser has 12 games. Add them to your history?"
4. **The browser notes whose games it holds,** so that they can't slip into a second person's history later.
5. **The browser saves first and sends second.** What couldn't be sent is marked and goes along next time. Otherwise, closing the tab too early would lose the day.
6. **The server uses its own clock** to decide which days can still come in: today, somewhere on Earth, plus a few days for games that were played without a connection.

## Step 4: friends, and maybe a leaderboard

**Friends first.** People already share their results in group chats. A group could be a link: whoever opens it picks a name, and sees the others' results for the day once they have finished their own game. Friends rarely cheat each other, so this can trust the browser.

**A leaderboard for everyone is a different game.** It has to be fair, so scoring has to move to the server:

- The puzzle file no longer has the answers. The browser sends each pin, and the server answers with the place and the points.
- Hints come from the server too, or nobody could tell how many were bought.
- Every round then needs a connection. Today the game keeps working once it has loaded.
- Someone can still play in one browser and then again, perfectly, in another.
- Names that everyone sees need someone to look after them.

That is a lot to give up for a list where the first hundred places have 5,000 points.

## Privacy

- **Step 1** sends nothing.
- **Step 2** stores nothing about a person. The server does see IP addresses, as every server does, so it must not write them down.
- **Step 3** changes that. A number that belongs to one person's history counts as personal data in Europe, also without a name. It needs a page that says what is kept and why, a button that deletes everything, and a download. Histories that nobody has used for two years are deleted.
- **The brief says "collect no personal data".** Step 3 needs the owner to change that first, and someone to check the rules again.

## When each step is worth it

| Step | Start when                                                                     | Size                                    |
| ---- | ------------------------------------------------------------------------------ | --------------------------------------- |
| 1    | Milestone 4. A streak is a reason to come back tomorrow                        | Small                                   |
| 2    | About 100 people play every day. With fewer, the percentages say little        | Medium: the first server, and its tests |
| 3    | Players write that they lost a streak, or ask for their history on their phone | Large: identity, joining, deleting      |
| 4    | Groups share their results every day                                           | Large, and very large for a leaderboard |

**Before step 1,** and best before anyone is invited: settle the domain. What a browser has saved belongs to one address, and doesn't move along to another.

## Questions for then

1. Does one missed day end a streak, or is one a month forgiven? Flying west across the date line skips a day through no fault of the player.
2. Do games with [labels](../decisions/009-labels-on-the-map.md) count for the same average, or get their own?
3. If old puzzles can be played one day, do they count? I would say no.
4. Does "Better than 72%" suit the game? It must not feel like a school quiz.
