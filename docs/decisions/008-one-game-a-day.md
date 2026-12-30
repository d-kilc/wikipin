# 8. One game a day, by the player's own calendar

2026-12-29

**What we chose.** The site opens on today's game. "Today" is the date on the player's device, so the next game comes at their own midnight. Every day has its own entry in the browser, such as `wikiplace:2026-12-29`. It is the saved game, and it is also how the site knows that today's game has been played. A finished game opens on its summary, which says how long it is until the next one.

**Why**

- The owner wants this without a server, and named [MapTap](https://maptap.gg) as the example. It keeps one record a day in the browser too.
- The old days stay there. Streaks and averages can be worked out from them later, without having to ask a server.

**Careful points**

- **Midnight during a game.** The day is chosen when the page opens, so whoever plays past midnight can finish. The summary then leads to the new game. After a reload the new day counts, even if the old game wasn't finished.
- **A page left open overnight.** If nobody has played on it yet, it loads the new game when the player comes back to it.
- **Two tabs.** A tab that is behind follows the one that is ahead. Otherwise the same game could be played twice, side by side.
- **Practice.** `?practice=1` and `?practice=2` open the two practice puzzles, which can be played again and again. Until Milestone 3 brings new puzzles, the daily game takes turns between the same two.

**What else we considered**

- **One midnight for the whole world.** Everyone would switch at the same moment, but for many players that would be in the middle of their day. The brief asks for local midnight.
- **One entry with the whole history.** Then every save rewrites all the days, and one damaged entry loses them all.
- **A server that knows who has played.** It would have to recognise people, which means accounts or something like them.

**What it costs us**

- Another browser, a private window, cleared data or a changed date all give another try. That is fine as long as nobody competes, and there is no leaderboard.
- [Safari deletes](https://webkit.org/tracking-prevention/) what a site has saved after seven days without a visit.
- Saved games belong to the site's address. If the site moves to another domain, they don't move with it.
