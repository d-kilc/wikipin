# Roadmap

Last updated: 2026-12-30

What is left to build, and in which order. [STATUS.md](STATUS.md) says what works today. The milestones come from [section 12 of the brief](BRIEF.md#12-milestones). Where the two differ, this page counts.

| Milestone                     | What it brings                                 | State       |
| ----------------------------- | ---------------------------------------------- | ----------- |
| 0. Foundation                 | Repo, tools and checks                         | Done        |
| 1. Playable prototype         | The whole game, with ten practice rounds       | Done        |
| **2. A live site to test**    | A link for friends, and what they think        | **Now**     |
| _Stop and decide_             | Is it fun enough to go on?                     |             |
| 3. Real daily puzzles         | New places every day, without anyone choosing  | Almost done |
| 4. Streaks and finishing work | A reason to come back, accessibility and speed | Partly done |
| 5. Launch                     | The real address, open to everyone             | Not started |
| After the launch              | A server for comparing players, if people play | An idea     |

## What changed from the brief

- **Already built:** one game a day, sharing, the final look and "How to play" were planned for Milestone 4. The tutorial is an addition.
- **The About page moves from 4 to 2.** The site has to credit Wikipedia as soon as other people can open it.
- **Protecting future puzzles moves from 2 to 3.** Until then there are only practice puzzles, and their answers are public in this repo anyway. The live site gets simpler, and so friends can play sooner.
- **One site at first.** Friends test at an address from AWS. The second site, with the real address, comes in Milestone 5. Games saved at the first address don't move along, which is fine for practice puzzles.
- **Code picks the puzzles, and not the owner.** The brief says that people must choose them. But the owner wants to play too, without knowing the answers.
- **New:** uploading puzzles on a schedule, a list of questions for testers, and a preview picture for shared links.

## Milestone 2: a live site to test

- [x] Find out which kind of AWS account this is. It isn't on the Free Tier, so CloudFront's Free plan is possible.
- [x] Write a short plan with costs, for the owner's OK
- [x] An About page: credits for Wikipedia and the map, no affiliation with the Wikimedia Foundation, what the browser saves, and the contact address
- [x] Write the setup as code: budget alerts at $1, $5 and $10, a private bucket, CloudFront with a firewall, strict security headers, and no search engines until the launch
- [x] Write the upload from GitHub, with short-lived credentials and only after the owner approves it there. Afterwards it checks that the site works.
- [x] Create all of it in AWS and on GitHub, the budget alerts first. [DEPLOY.md](DEPLOY.md) has the steps.
- [x] A security review before the first deployment
- [x] Put the site online, at an address from AWS
- [ ] Try it on real phones and in Edge
- [ ] A few questions to send along with the link. Shared results show the total and how each round went, but not how many hints a tester bought.

**Done when** at least five people have played, and their scores, hints and comments are written down.

## Stop and decide

Go on if most people want to play again tomorrow, typical rounds score 350 to 700 points, and players buy hints sometimes but not always. Otherwise change the clues or the rules and test again. The next milestone is the largest one, so this is the moment to find out.

## Milestone 3: real daily puzzles

Nobody chooses the places by hand, and the owner can play every day without having seen an answer. Making more days takes one command.

**Make them**

- [x] A private repo for the puzzles, because this one is public
- [x] Collect well-known places, with their categories and coordinates. They come from Wikidata's lists, and [decision 13](decisions/013-puzzles-from-a-program.md) says why.
- [x] Leave out what can't be a round, such as countries and rivers, and what shouldn't be one, such as recent tragedies. Rank the rest by how well known they are.
- [x] Sort the clues by how much they give away, and catch the ones that contain the answer
- [x] Put the places into days: five places on at least three continents, from easy to hard, with no repeats for a year
- [x] Refuse a day that fails any check, and take another place instead
- [x] One command that does all of this and reports only numbers, such as "30 days added, ready until March 12". It never names a place.
- [ ] Try it out with a batch that the owner may see, and change the rules until the rounds are good. Those places are used up afterwards.

**Bring them online**

- [x] A bucket of its own for puzzles, and a rule in CloudFront that never hands out a future day
- [x] The game loads the day's own puzzle, instead of taking turns between two
- [x] A job that uploads the next 14 days, every day. It fails when fewer than 14 days are ready, and GitHub then writes to the owner. [Decision 15](decisions/015-no-puzzle-before-its-day.md) has the details.
- [x] A list of places to leave out from now on, for rounds that were no fun: `pnpm leave-out Pompeii`
- [ ] Watch the daily job for a week, until January 6, 2027

**Done when** 30 days are ready, the job has run for a week by itself, and another month takes one command.

## Milestone 4: streaks and finishing work

- [ ] Streak, average and spread of scores, worked out in the browser: [step 1 of the plan](ideas/streaks-and-averages.md#step-1-your-own-numbers-in-the-browser)
- [ ] Keyboard: keep the focus after the last hint, and fewer presses from the map to "Confirm pin"
- [ ] Show the pin again after a reload, when it is outside the first view
- [ ] A whole game with a real screen reader, and one with only a keyboard
- [ ] Measure the speed on a mid-range phone, which hasn't been done yet. The targets are clues in under 2 seconds and 90 or more in Lighthouse. A game loads about 9 MB of map on a phone, so that needs a look too.

**Done when** every target in sections 7 and 11 of the brief passes.

## Milestone 5: launch

- [ ] Choose and buy the domain. This has to come before the first real players, because saved games belong to the address.
- [ ] The second site, at that address, with a firewall of its own
- [ ] A security review, and a last search of the repo's history for secrets and answers
- [ ] Write down how to go back to an older version, and practise it once
- [ ] A preview picture for links in chats, which show only text now
- [x] README: the link, a diagram of how it is built, the main decisions and what it costs. [ARCHITECTURE.md](ARCHITECTURE.md) has the details.
- [ ] Put the final address into the README

**Done when** the site has run for seven days without a missing puzzle.

## After the launch

Only if people play. The [plan for streaks, averages and a server](ideas/streaks-and-averages.md) has the next steps, each with a sign that it is time:

1. Everyone's results, such as "Better than 72% of players today": about 100 players a day
2. A history that can't get lost: players say that they lost a streak
3. Friends, and maybe a leaderboard: groups share their results every day

[IDEAS.md](IDEAS.md) has the rest, such as an archive and a mode without borders.

## What only the owner can do

| What                               | Needed for      |
| ---------------------------------- | --------------- |
| Find at least five people to test  | Milestone 2     |
| Decide whether it is fun           | Stop and decide |
| Look at one batch of sample rounds | Milestone 3     |
| Choose and buy the domain          | Milestone 5     |
