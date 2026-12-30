> **Answers and changes, 2026-12-28.** These override the original brief, which follows unchanged below the line. The numbers match the questions in section 13.
>
> 1. **Name:** the game is called **Wikipin** ([why](decisions/014-a-better-name.md)). "Filed Under" was only a working title, so read "Filed Under" and `filed-under` below as "Wikipin" and `wikipin`. Until 2026-12-30 it was called Wikiplace. Choosing a domain can wait.
> 2. **Repo:** `d-kilc/wikipin`, public ([why](decisions/005-go-public-early.md)).
> 3. **Folder:** the existing local `mapfishing` folder.
> 4. **AWS:** a new profile called `wikiplace`, set up at Milestone 2. Whether the account is new and on the Free Tier is still unknown.
> 5. **Wikimedia contact:** `devcullen@proton.me`.
> 6. **Visitor counts:** never.
> 7. **Portfolio focus:** full-stack, so the README gives equal weight to the game, the puzzle pipeline and the AWS setup.
>
> **Added the same day**
>
> - **Design skill:** use [Impeccable](https://github.com/pbakaus/impeccable) to make a good-looking interface.
> - **Look:** the calm, dark map on the back of an airline seat, with a plane that flies from the pin to the real place. It replaces the library card and filing cabinet themes in section 7, which were tied to the old name. This dark look is the only one. There is no light mode, which section 7 also asks for.
> - **Map:** MapLibre with OpenFreeMap's tiles and a dark style of our own, instead of the plain shapes from `world-atlas` ([why](decisions/006-the-map.md)).
> - **Players:** daily players come first and portfolio visitors second. The wording is plain: "212 km away. 911 points."
>
> **Added 2026-12-29, after the owner played it**
>
> - **Sharing** moved from Milestone 4 to Milestone 1.
> - **The summary** says "Thanks for Playing!". Each answer opens on the map, with its description and a link to its article ([why](decisions/012-answers-on-the-map.md)).
> - **Clues** are in smaller text with dots between them, and the button for the next one says "Another Hint".
> - **New players** get a very brief guided tutorial in their first round.
> - **One game a day** moved from Milestone 4 to Milestone 1. The browser remembers what has been played, without a server ([how](decisions/008-one-game-a-day.md)).
> - **How to play** can be opened from every screen. It moved from Milestone 4 to Milestone 1.
> - **Labels:** the map shows names, for everyone ([why](decisions/011-labels-for-everyone.md)).
> - **Shared results** have an emoji for each round instead of a coloured square: 💀 😂 👍 😲 🌟.
> - **The total** has a colour, from red over yellow to green.
> - **Puzzles** are picked by code and not by the owner, who wants to play without knowing the answers. This replaces "People must choose the final puzzles" in section 4 and the review in section 5.
> - **The milestones** in section 12 have moved on. The [roadmap](ROADMAP.md) has the current list, and what changed.

---

# Build "Filed Under": a daily map game using Wikipedia categories

I want you to build this game with me, from an empty folder to a live site. It is a portfolio project, so the code, the repo history and the finished site all matter. This brief comes from an earlier research session dated 2026-12-28. Facts marked **[tested]** were checked by running them or reading official documentation that day. Anything marked **[check]** still needs confirming before we rely on it.

## 1. How to start

1. Read this whole brief, then ask me the questions in section 13. Suggest a default for each one.
2. Create the repo and save this brief in it as `docs/BRIEF.md`.
3. Write a short plan for Milestone 0 and Milestone 1 only, and wait for my OK.
4. Build one milestone at a time. At the end of each, show me the game working and tell me what isn't done or tested.

**You may do these without asking:** create the GitHub repo as **private**, commit, push feature branches, and open pull requests.

**Ask me first every time:** merging to `main`, making the repo public, creating or changing anything in AWS, buying a domain, anything that costs money, adding a third-party service, and deleting data.

## 2. The game

**One line:** You see the Wikipedia categories a place is filed under, and you pin that place on a blank world map.

"Filed Under" is a working title. A quick search found no game with that name, but domain and trademark checks are still needed **[check]**.

**Example:** "Citadels", "Archaeoastronomy", "1911 archaeological discoveries" → Machu Picchu.

### Competitors

I found no game that combines Wikipedia categories with a map pin. That means none turned up in several searches, not that none exists. The nearest are:

| Game | What it shares with ours | What differs |
|---|---|---|
| [Catfishing](https://catfishing.net/) | Wikipedia categories, 10 a day | You type the article title; no map |
| [WikiWhere](https://experiments.withgoogle.com/wikiwhere) (2017) | Wikipedia text, pin on a globe | Uses article snippets; the page crashed on load when tested |
| [FactMap](https://factmapgame.com/) | Daily, 5 rounds, pin scored by distance | Clues are written facts |
| [MapTap](https://techcrunch.com/2026/06/18/maptap-a-daily-geography-game-is-my-new-wordle) | Daily, 5 rounds, pin scored by distance | Names the place and asks where it is |
| [Daily Geography - Location](https://apps.apple.com/us/app/-/id6760420602) | Three clues, then a pin | iOS app; clue source unknown |

Our difference is the deduction: vague, odd, real category names that suddenly click. Protect that feeling in every design decision. Use our own name, look and wording, and don't copy any of these games.

## 3. Game rules (version 1)

### Daily structure
- 5 rounds a day, ordered from easiest to hardest. Everyone gets the same puzzle.
- A new puzzle appears at midnight in the player's own time zone.
- A full day should take about 3 to 5 minutes.
- No accounts, no login, no ads.

### A round
1. The player sees **3 starting clues** and a blank map with coastlines and borders but **no labels**.
2. They can reveal up to **3 more clues**, one at a time, each more specific. Each one lowers the maximum score for the round.
3. They place a pin and can move it freely. Nothing counts until they press **Confirm**.
4. The reveal shows the real location, a line from their pin, the distance in km and miles, the points, the place name, a one-line description, all six clues, and a link to the Wikipedia article.
5. After round 5, they see the total, a round-by-round summary, their stats and a share button.

### Scoring

```
points = round(1000 × clueMultiplier × exp(−max(0, distanceKm − toleranceKm) / 2000))
```

- `distanceKm` is the great-circle (haversine) distance.
- `toleranceKm` defaults to 25. Each place can set a higher value if it is physically large.
- `clueMultiplier` is 1.00, 0.85, 0.70 or 0.50 for 0, 1, 2 or 3 extra clues.
- The maximum is 1,000 per round and 5,000 per day.

Expected values with the default tolerance (use these as unit tests):

| Distance | 0 extra clues | 1 | 2 | 3 |
|---|---|---|---|---|
| 25 km | 1000 | 850 | 700 | 500 |
| 100 km | 963 | 819 | 674 | 482 |
| 500 km | 789 | 670 | 552 | 394 |
| 1,000 km | 614 | 522 | 430 | 307 |
| 2,000 km | 373 | 317 | 261 | 186 |
| 5,000 km | 83 | 71 | 58 | 42 |

These numbers are a starting point. Buying a clue should be a real decision, neither automatic nor pointless. Keep them in one config file and adjust them after playtesting.

### Round states
`loading → guessing → revealed → (next round) → finished`, plus an `error` state. Model this as an explicit state machine with pure functions, separate from React. Confirming twice must not score twice.

### Edge cases to handle
- **Refresh or closed tab:** restore the exact round, revealed clues and unconfirmed pin.
- **Midnight during a game:** let the player finish the puzzle they started.
- **Missing or failed puzzle:** show a friendly retry message, never a blank page.
- **Date line:** pins at 179° and −179° are close together. Normalize longitude and draw the short line.
- **Two tabs open:** don't let one tab corrupt the other's saved progress.
- **Storage blocked or full:** the game still plays, but without saved stats.
- **Wrong device clock:** the server's date rule (section 8) stops future puzzles from loading.

### Stats and sharing
- Save games played, current streak, best streak, average score and a score spread in `localStorage`. Include a schema version so later changes can migrate old data.
- Share text contains no spoilers:

```
Filed Under #12: 3,870/5,000
🟩🟨🟩🟥🟨
<site link>
```

- On phones use the system share sheet, and fall back to copying text.

### Not in version 1
Accounts, leaderboards, multiplayer, native apps, an archive, and any AI calls while people play. Write good ideas into `docs/IDEAS.md` and don't build them.

## 4. Data source: what was tested

All of this was tested against the English Wikipedia API.

**One request returns coordinates and categories together [tested]:**

```
https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2
  &redirects=1
  &prop=coordinates|categories|pageprops
  &ppprop=wikibase_item
  &coprop=type|dim|country|globe&colimit=max
  &clshow=!hidden&cllimit=max
  &titles=Pompeii|Machu Picchu        (up to 50 titles)
```

**Results from a random sample of 450 articles linked from Wikipedia's "Vital articles, Level 4" lists [tested]:**

| List | Had coordinates | Typical number of categories | Left after removing names and countries | Places with 5+ clues left |
|---|---|---|---|---|
| Geography | 88% | 9 | 5 | 55% |
| History | 14% | 15 | 10 | 81% |
| Arts | 7% | 12.5 | 6.5 | 80% |

The last two columns are optimistic, because the test filter missed words like "French", "Australian" and "Queensland". The Arts and History figures come from only 10 and 21 places.

**What this means:**
- **Ordinary cities make dull puzzles.** Many are left with little more than "Populated places established in 1576". Favor ruins, landmarks, battles, disasters, conferences, islands and unusual towns.
- **Famous places can fail too.** Nearly every Alcatraz category names California or San Francisco, so it should be rejected.
- **People must choose the final puzzles.** Code can find and rank candidates, but it can't tell whether a round is fun.

**Problems already found, so you don't repeat them:**
- `colimit` must be set, or the API returns coordinates for only some of the titles in a batch.
- Results for one page can be split across `continue` responses. Merge them.
- The old "Vital articles/Level/4/…" pages are redirects and return zero links without `redirects=1`. The current titles look like `Wikipedia:Vital articles/Level 4/Geography`.
- Some articles have no coordinates on Wikipedia but do on Wikidata. "Battle of Hastings" (Q83224) is one, using property `P625`.
- The coordinate `type` was missing for 37% of places. Use Wikidata's "instance of" (`P31`) to work out what something is.
- "Nazi Germany" and "Parthian Empire" have coordinates. Exclude countries, empires, states, provinces, rivers, seas and mountain ranges, because one point can't represent them.

**Wikimedia's rules [tested]:** the [limits](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) are new in 2026 and may change.
- A script without proper identification gets 10 requests a minute. With a compliant `User-Agent` that includes contact details, it gets 200.
- Ask me what contact address or URL to use. Never put my personal email in the code or repo.
- Send one request at a time, stay under 100 a minute, obey `Retry-After` on 429 and 503 errors, and save every raw response to disk so reruns don't download it again.

**The live game must never call Wikipedia.** All data is collected ahead of time.

## 5. Puzzle pipeline

Build this as separate command-line steps that can each be rerun safely:

1. **Collect** candidate titles from Vital Articles (Levels 4 and 5), World Heritage Sites, and my own list.
2. **Fetch** coordinates and categories, then fill gaps from Wikidata.
3. **Filter** out places that are too large, not on Earth, or missing data.
4. **Rank** by fame using the Wikimedia page view API. Use the median of the last 12 months so one news event doesn't distort it.
5. **Label clues** by how much they give away:
   - **Rejected:** contains the place's name, an alternative name, or a close variation.
   - **Vague:** no location. "Citadels"
   - **Regional:** a continent, sea, river, empire or culture. "Songhai Empire"
   - **Strong:** names a country, nationality, state or province. "Ruins in Peru"
6. **Review:** a simple local page showing the candidate, its map location and suggested clues. I approve, reject, reorder and set the difficulty.
7. **Schedule** approved places into days: 5 places, at least 3 continents, a mix of place types, easiest to hardest, and no repeated place for at least a year.
8. **Validate and publish.** Refuse to publish if any check fails.

**Clue rules**
- The 3 starting clues are all vague. The extra clues get steadily stronger, and the last one is usually strong.
- Use at most one "Populated places established in…" clue per round.
- Check for leaks using the title, Wikipedia redirects, Wikidata aliases, country names, nationalities, and the names of the areas containing the place.
- Keep the exact category wording and save the date it was collected, since Wikipedia changes.
- Avoid turning recent tragedies, massacres or atrocities into a game. Flag anything borderline for me.

**Puzzle file**, one per day, validated with Zod:

```json
{
  "schemaVersion": 1,
  "number": 1,
  "date": "2027-02-01",
  "rounds": [
    {
      "id": "Q676203",
      "title": "Machu Picchu",
      "description": "Short description from Wikidata",
      "wikipediaUrl": "https://en.wikipedia.org/wiki/Machu_Picchu",
      "lat": -13.16333333,
      "lon": -72.54555556,
      "toleranceKm": 25,
      "startingClues": ["Citadels", "Archaeoastronomy", "1911 archaeological discoveries"],
      "extraClues": ["Populated places established in the 1450s", "Inca", "Ruins in Peru"]
    }
  ]
}
```

The `id` is the place's Wikidata ID.

**Starter rounds** for the prototype, using real categories and coordinates **[tested]**:

| Place | Lat, lon | Starting clues | Extra clues, in order |
|---|---|---|---|
| Machu Picchu | -13.16333, -72.54556 | Citadels · Archaeoastronomy · 1911 archaeological discoveries | Populated places established in the 1450s · Inca · Ruins in Peru |
| Pompeii | 40.75, 14.48611 | Natural disaster ghost towns · 1748 archaeological discoveries · Populated places established in the 7th century BC | 79 disestablishments · Latin cities · Ruins in Italy |
| Timbuktu | 16.77583, -3.00944 | Ancient cities · World Heritage Sites in Danger · History of the Sahara | Communities on the Niger River · Songhai Empire · World Heritage Sites in Mali |
| Chernobyl disaster | 51.38972, 30.09917 | Civilian nuclear power accidents · INES Level 7 accidents · Radiation accidents and incidents | April 1986 in Europe · Soviet cover-ups · 1986 in Ukraine |
| Yalta Conference | 44.46778, 34.14333 | 1945 in international relations · Joseph Stalin · Presidency of Franklin D. Roosevelt | Allied occupation of Europe · February 1945 in Europe · Crimea in World War II |

"History of the Sahara" is a little too regional for a starting clue. I'm leaving it as a playtest question. These five will be visible in a public repo, so use them only for tests and a practice round, never as a real daily puzzle.

**Licensing:** Wikipedia text is CC BY-SA 4.0, and Wikidata's structured data is CC0. Use Wikidata descriptions for the one-line summary. Credit Wikipedia in the footer and About page, link each answer to its article, license our puzzle files as CC BY-SA 4.0, and state that we aren't affiliated with or endorsed by the Wikimedia Foundation. Don't use the Wikipedia name or logo in our branding.

## 6. Tech stack

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict mode | One language for game, tools and AWS setup |
| Web app | Vite + React | Fully static, so it is cheap and fast to host |
| Map | MapLibre GL JS | Good touch controls, and it supports a globe view |
| Map data | Natural Earth, through the `world-atlas` package | Free, and needs no map service or API key |
| Validation | Zod | The same rules in the pipeline and the app |
| Tests | Vitest, fast-check, Playwright, axe | Logic, random inputs, full games, accessibility |
| Formatting and linting | Biome | One fast tool |
| AWS setup | AWS CDK | Infrastructure is reviewed and versioned like code |
| Packages | pnpm workspaces | Already installed |

**Setup notes [tested]:**
- My Mac has Node 23.6.0, which current Vitest does not support. Use **Node 24** and pin it in the repo.
- pnpm, git, the GitHub CLI (signed in), Docker and the AWS CLI are installed. CDK is not, so add it to the project and don't install it globally.
- Versions on 2026-12-28: Vite 8.4, React 19.3, TypeScript 7.1, MapLibre 6.23, Vitest 5.1, Playwright 1.66, CDK library 2.280, Zod 4.6, Biome 2.6. If TypeScript 7 causes problems with another tool, use the latest compatible older version and record why.
- MapLibre 6 ships only as modern JavaScript modules, so many older tutorials won't match.

**Map size matters.** MapLibre is about 425 KB compressed, including its worker and styles. The medium-detail country map is about 230 KB, and the low-detail one is 38 KB. Show the clues first and load the map right after, starting with low detail. If the map feels slow on a mid-range phone, compare it with a lighter `d3-geo` version before going further.

**Repo layout**

```
apps/web/         the game
packages/core/    scoring, distance, dates, state machine, schemas (no React, no browser code)
tools/pipeline/   the puzzle pipeline and review page
infra/            AWS CDK
docs/             BRIEF.md, STATUS.md, IDEAS.md, decisions/
```

**Keep future puzzles out of the public repo.** Otherwise anyone can read the answers. Real puzzles go in a git-ignored `content/` folder that is its own private repo. The public repo contains only the starter rounds.

## 7. Design and quality

- Design for phones first. The map, clues and Confirm button must all fit without fighting the browser's scrolling.
- Give it its own identity. A library card or filing cabinet theme suits the name. Show me two or three directions before polishing one.
- **Accessibility:** target WCAG 2.2 AA. The game must be fully playable by keyboard: arrow keys move a crosshair, Enter places the pin. Announce clues and results to screen readers, never rely on color alone, and respect reduced-motion settings.
- **Speed targets on a mid-range phone:** first clues visible in under 2 seconds, less than 100 KB of compressed JavaScript before the map loads, and Lighthouse scores of 90 or higher. Fail the build if the size limit is broken.
- Support light and dark mode, and the current versions of Chrome, Safari, Firefox and Edge.

## 8. AWS hosting

**Goal:** close to $0 a month plus the domain, with no surprise bills.

```
Player → CloudFront (+ firewall) → private S3 bucket: site
                                 → private S3 bucket: puzzles  (only /puzzles/*)
```

There are no servers or databases in version 1.

### CloudFront's Free flat-rate plan
[AWS documentation](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) says it is $0 a month with no overage charges. It includes 1 million requests and 100 GB of transfer a month, a firewall (WAF), DDoS protection, DNS, a TLS certificate and 5 GB of S3 storage credit **[tested: read in the docs]**. Going far over the limits for a long time may slow delivery, but it doesn't add charges.

Its limits affect our design:
- No custom caching policies, so use the AWS-managed `CachingOptimized` policy and set `Cache-Control` on each file.
- No custom response header policies. The managed `SecurityHeadersPolicy` covers the basics but has **no Content-Security-Policy**. Add ours with a CloudFront Function.
- No access logs and no edge key-value store.
- At most 5 firewall rules, 5 cache behaviors, and 3 Free plans per AWS account.
- A firewall (web ACL) must be attached. Give staging and production their own firewall and functions, because the docs restrict sharing them between distributions.

Subscribe with the AWS CLI after CDK creates the distribution. The command was confirmed in the CLI's own help but has not been run:

```bash
aws pricing-plan-manager create-subscription --plan-family CloudFront --plan-tier FREE --resource-arns <distribution-arn> <web-acl-arn>
```

**Check before creating anything:**
- **Account eligibility [check]:** the docs say an account isn't eligible if it "is using AWS Free Tier". Find out which kind I have.
- **CDK support [check]:** see whether CDK can now create the subscription itself.
- **Timing:** the firewall costs money until the plan is active, so subscribe right after the first deployment.
- **Fallback:** normal pay-as-you-go CloudFront without the firewall. Work out its cost and ask me first.

### Stopping people from seeing future puzzles
- A CloudFront Function on `/puzzles/*` accepts only paths that exactly match `/puzzles/YYYY-MM-DD.json` and rejects everything else, including encoded characters.
- It allows dates up to the current date in UTC+14, the earliest time zone, so every player's local midnight works.
- Puzzles live in a separate bucket, so a disguised path can't reach them through the main site.
- Upload no more than 14 days of puzzles ahead.
- Today's answers are in the file sent to the browser, so a determined player can cheat. That's acceptable without a leaderboard. If we ever add one, scoring must move to the server first.

### Security checklist
- Both buckets are private with all public access blocked, encryption on, HTTPS required and versioning on. Only CloudFront can read them, through Origin Access Control.
- GitHub deploys to AWS with short-lived credentials (OIDC). Never create or store long-lived AWS keys.
- **New GitHub repos use a new identity format:** `repo:OWNER@OWNER-ID/REPO@REPO-ID:…` **[tested: read in the [GitHub docs](https://docs.github.com/en/actions/reference/security/oidc)]**. Most tutorials show the old one, which will fail. The exact form when using a GitHub environment is **[check]**, so print the real value before writing the AWS trust policy, then match it exactly.
- The deploy role can only update these buckets and refresh this distribution.
- Set a strict Content-Security-Policy and test it with MapLibre, which may need `worker-src blob:`.
- Firewall rules: AWS common protections, known bad inputs, the IP reputation list, and a per-IP rate limit.
- AWS root account has MFA and no access keys. I'll do this myself.
- Set AWS budget alerts at $1, $5 and $10 before deploying anything.
- Load no third-party scripts and collect no personal data.

### Deployment
- Put certificates and the CloudFront firewall in `us-east-1`, which AWS requires.
- Use one CDK stack definition for both staging and production.
- Upload files with hashed names first, cached for a year. Upload `index.html` last, with no long caching.
- Keep old hashed files for at least a week so open tabs don't break.
- Production deploys need my approval in GitHub.
- After each deploy, check automatically that the site loads, today's puzzle loads, a puzzle three days ahead is refused, direct S3 links are refused, and the security headers are present.
- Write down how to roll back, and practice it once before launch.

## 9. Development practices

- Commit early and often: one logical change per commit, with every commit passing its checks. Use Conventional Commits such as `feat:`, `fix:` and `test:`.
- Use a short-lived branch and pull request for each piece of work. Explain what changed, why, and how you tested it, with screenshots for visual changes.
- Protect `main` and require checks to pass before merging.
- Write tests first for scoring, distance, dates, the state machine, leak detection and the CloudFront Function.
- Fix the cause of a failure. Never skip, weaken or delete a test to get a pass.
- Record important choices in `docs/decisions/` in half a page: what we chose, what else we considered, and why.
- Update `docs/STATUS.md` at the end of every session with what works, what's next and any known problems, so a new session can continue.
- Commit the lockfile, avoid unnecessary dependencies, and turn on Dependabot.
- Never commit secrets, future puzzles or personal details. Scan for secrets before each commit and in GitHub Actions.

## 10. Claude Code setup

Set this up in Milestone 0:
- **`CLAUDE.md`**, under about 100 lines: what the project is, the main commands, the repo layout, and the rules that must never be broken. Those are: no Wikipedia calls from the live game, no future puzzles in the public repo, no AWS changes without my OK, and `packages/core` stays free of browser code.
- **`.claude/settings.json`**: allow routine commands such as tests, linting and builds. Block reading `.env` files. Require approval for AWS and CDK deploy commands.
- **Hooks:** format files after each edit, and run type checks and fast tests before each commit.
- **One command, `pnpm check`,** that runs everything GitHub Actions runs, apart from the slow browser tests.
- **`.claude/launch.json`** so you can open the game in the built-in browser. Check visual changes there yourself, at phone and desktop sizes, before telling me they work.
- **Look up current documentation** for MapLibre, CDK, CloudFront and GitHub Actions, because these have changed recently.

If these skills are available, use them at these points: `plan-eng-review` before Milestone 1, `code-review` before each merge, `qa` at the end of each milestone, and `security-review` before the first deployment and before launch. Don't start subagents unless I ask.

## 11. Testing

| Layer | What it must prove |
|---|---|
| Unit | Scoring table above; distances; date line; time zones and daylight saving; state changes; stats migration |
| Property | Score is always 0 to 1,000, never rises with distance, and never rises with more clues |
| Puzzle checks | Valid format, no leaked names, clue order, no repeats, valid coordinates, 14 days ready |
| CloudFront Function | Allows today everywhere on Earth; blocks later dates, bad dates and encoded paths |
| Full game | Complete a game by mouse, touch and keyboard; refresh mid-round; share; failed puzzle load |
| Accessibility | No serious axe problems on any screen, plus a manual keyboard run |
| AWS setup | Buckets private, encryption on, permissions limited |

Use a fixed clock and the starter rounds in tests so results never depend on the real date or network. GitHub Actions runs all of these, plus the build, size limit, secret scan and a CDK dry run, on every pull request. Pin third-party actions to exact commit hashes.

## 12. Milestones

**0. Foundation.** Repo, tools, `CLAUDE.md`, checks and an empty app.
*Done when:* a fresh clone runs with documented commands and GitHub Actions passes.

**1. Playable prototype.** One full game on my computer with 10 hand-made rounds: the 5 above plus 5 more we pick together. Plain styling.
*Done when:* I can finish a game on my phone and on my laptop.

**2. Deploy and playtest.** Put it on AWS at a private-ish link and send it to friends.
*Done when:* at least 5 people have played and we've recorded their scores, clue use and comments.

> **Stop here and decide.** Continue only if it's fun. Good signs are that most people want to play again tomorrow, typical rounds score 350 to 700, and players sometimes buy clues but not always. If not, change the clues or rules and test again before building the pipeline.

**3. Puzzle pipeline.** Everything in section 5.
*Done when:* 30 days of reviewed puzzles are ready and creating another week is quick.

**4. Daily game and polish.** Date rules, stats, sharing, visual design, accessibility, speed, a short how-to-play and an About page.
*Done when:* every target in sections 7 and 11 passes.

**5. Launch.** Security review, rollback practice, domain, and a README with screenshots, an architecture diagram, key decisions and cost. Check the repo and its full history for secrets and puzzle answers before making it public.
*Done when:* the site has run for 7 days with no missed puzzle.

**Later, only if people play:** archive, hard mode without borders, themed weeks, and a leaderboard with server-side scoring.

## 13. Questions to ask me first

1. Should we keep the name "Filed Under", and do I want a custom domain? (Default: keep it for now and choose a domain before Milestone 5.)
2. What should the GitHub repo be called? (Default: `filed-under`.)
3. Where should the project folder live on my Mac?
4. Is my AWS account new or existing, and is it on the Free Tier? Which profile should you use?
5. What public contact URL or address can go in the Wikimedia `User-Agent`? (Default: the repo URL once it's public. Until then, stay under 10 requests a minute.)
6. Do I want simple, privacy-friendly visitor counts? (Default: none until launch, then we compare options.)
7. What kind of job is this portfolio for? That tells you which parts to highlight in the README.
