# 13. A program makes the puzzles, and they are files

2026-12-30

**What we chose.** `pnpm collect` gets well-known places from Wikidata and Wikipedia. `pnpm puzzles 30` turns them into the next 30 days. Each day is one small file in `content/`, a private repo of its own. Nobody looks at the days before they are played.

**Why**

- **The owner wants to play too,** so nobody can choose the places by hand. The commands only report numbers. The order is random, because this code is public and anyone could work out a fixed one.
- **A puzzle is written once, never changes, and is the same for everyone.** A file does that, and costs nothing to serve. A database would need a server, money and care, and would only pay off once players' results are saved.

**How places are chosen**

- They come from Wikidata's own lists: ruins, battles, castles, islands, volcanoes, theatres and so on, with an article in at least 20 languages. The brief wanted to start from lists of important articles, but those mix in people and ideas, which someone would have to sort out.
- Left out are places too large for one point, places that fewer than 50 people a day read about, anything cruel, accidents that people caused, and events after 1990.
- A day has at most two places of a kind, and at most two volcanoes. Those need a rule of their own, because they are filed under islands, mountains and nature.
- If two places share two of their three starting clues, only the better known one stays. Nobody could tell a race track in Canada from one in Florida, so the best known one is the only fair answer. This costs an eighth of the places.
- Fame is the number of daily readers times the number of languages. The readers are from the last two months, not twelve, because Wikipedia hands those out for 50 articles at once instead of one.

**How clues are sorted**

- A clue with the name of the place, or a word that comes from it, is never used.
- The rest are vague, or name a region, the country or an area close by. The names of countries, seas and peoples come from Wikidata.
- A region is something that several countries share, like the Sahara. The River Severn is in one country, so it gives away as much as that country's name.
- Any other name is a strong hint too if all the places that share it are in one part of the world. "Olympics" is everywhere, but only Britain has "Grade I listed buildings".
- Three vague clues start, and the others give away more and more. Clues that few places share come first, because they say more.
- Most places don't have three vague clues. With only two, the third may name a region, such as "History of the Sahara". The brief wanted all three to be vague, but the owner agreed to this. The first 15,660 places were then enough for about 105 days instead of 80. With the rule about places that start alike, it is about 95.

**What else we considered**

- **A review page for the owner,** as the brief planned. It would have shown them the answers.
- **A language model that picks the clues.** It costs money, and its choices are hard to test.

A tenth of all places is only for trying out these rules. `pnpm sample` shows days made of them, and they never become a real puzzle.
