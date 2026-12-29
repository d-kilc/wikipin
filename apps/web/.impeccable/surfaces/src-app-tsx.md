---

version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# The game: round, reveal and summary

- **Scope:** one page with three states of the same screen, plus loading and "didn't load"
- **Mode:** Operate
- **Audience:** daily players on a phone, for 3 to 5 minutes. Portfolio visitors come second.
- **Job:** read the clues, pin a place, see how far off it was
- **Constraints:** no names on the map, map credits always visible, first screen under 100 KB of JavaScript, playable by keyboard

## Direction contract

- **THESIS:** The screen on the back of an airline seat during a long flight: one big, dim map with hardly anything on it, and your guess is a flight. It refuses the usual quiz app of cards and progress bars, and the usual dark dashboard.
- **OWN-WORLD:** A satellite world at cabin brightness, with mountains, deserts and a sea that gets lighter where it is shallow. The deepest sea and the panel are the same navy (#071b33), so the map runs into the text. White B612, the typeface drawn for Airbus cockpits. Yellow (#ffd23f) belongs to the player: the pin, the route and the main button. A white plane, far too big for the map.
- **STORY:** Read three clues, tap the map, confirm. A plane flies from the pin to the real place, and the distance is the headline, in km and miles. After five flights the map shows all five routes.
- **FIRST VIEWPORT:** Phone, 390 by 844: the map fills the top two thirds and runs under the name of the game and "Round 3 of 5". Below it are three clues at 20 pixels, then "Show another clue" with its price as a quiet outlined button, then "Confirm pin" across the full width in yellow, in reach of a thumb. Laptop: the map on the left and a 420 pixel panel on the right.
- **FORM:** In-flight map, number 2 on my list of seven, chosen by the owner over the assigned number 3. seed:40e2554b366e2086
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Signature moment

On Confirm the camera pulls back to show both places, the route draws itself, and the plane flies along it and stops just short of the real place. With reduced motion everything is simply there.

## Open

- A light version for people who use their device in light mode. The brief asks for one, and the owner picked a dark look.
