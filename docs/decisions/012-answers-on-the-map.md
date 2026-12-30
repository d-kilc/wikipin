# 12. Answers open on the map

2026-12-29

**What we chose.** At the end of a game, the five answers are a row of small buttons under the map, each with an emoji and its points. One press flies the map to that place and opens a pop-up there: what it is, how far off the guess was, and a link to its article. Pressing the place on the map does the same. On a wide screen the row is a list with names and distances.

**Why**

- The list of answers used to open in the panel. On a phone that left 38% of the screen for the map, too little to look around. Now it is about two thirds.
- What a place is and where it is belong together.

**Careful points**

- **The pop-up is our own.** When we tried MapLibre's, it ran off the edge of a phone. Ours stays on the map as long as its place does.
- **Its words are not part of the map's code.** The map only says where they go. If it never loads, they stand in the middle, and the articles can still be reached.
- **The names are missing from the row on a phone.** Five of them don't fit. They are on the map, and screen readers say them.

**What else we considered,** as sketches that could be played with

- **The scores on the map itself.** It leaves the most room, but two places in Europe already cover each other.
- **Cards to swipe,** with the map following along. They take more room than the row, and hide four of the five answers.
