# 15. No puzzle before its day

2026-12-30

**What we chose.** Puzzles go online up to 14 days ahead, into a bucket of their own. Before CloudFront hands one out, a small function looks at the date in the address. It only lets through `/puzzles/2027-02-01.json` and the like, and only once that day has begun somewhere on Earth. Everything else gets the same "not found".

A job on GitHub uploads the next days, every day. [The job](../../.github/workflows/upload-puzzles.yml) is in this repo, where everyone can read it. The private repo with the puzzles calls it, so the puzzles and the log stay there.

**Why**

- **Every player's midnight works.** A day begins in Kiribati, 14 hours ahead of UTC, so that is when its puzzle opens.
- **Two weeks of puzzles are always online.** If the job breaks, the game goes on, and there is time to fix it. The job also fails when fewer than 14 days are ready, and GitHub then writes to the owner.
- **Two buckets are safer than one.** If the puzzles were next to the site's own files, an address that looks harmless might get past the function and still lead to one.

**Careful points**

- **Nobody approves the daily upload.** New versions of the game need the owner's OK, but a button to press every morning would defeat the purpose. In return, AWS lets this job do one thing: add files to the puzzles. It can't read or delete them, or touch the site. The game checks every puzzle it gets and shows it only as text.
- **Players can still look up today's answers,** because the file with them is sent to the browser. That is fine without a leaderboard.
- **A corrected puzzle takes up to an hour** to reach everyone, because CloudFront and browsers keep a copy that long.
- **This repo has no real puzzles, so `pnpm dev` and the browser tests use the practice ones.** They take turns, and never become part of the built site.

**What else we considered**

- **Uploading each puzzle at midnight.** One late job, and players in the first time zones have no game.
- **Encrypted puzzles, with the key handed out on the day.** It hides no more than the function does, and it has more parts that can break.
- **Letting the job make new days by itself.** It would need the right to change the private repo, and the places run out after about 105 days anyway. One command a month is fine.
