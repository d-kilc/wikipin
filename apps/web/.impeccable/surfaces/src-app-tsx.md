---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# The game: round, reveal and summary

- **Scope:** one page with three states of the same screen, plus loading and "didn't load". The first round of a new player has a tutorial in its panel.
- **Mode:** Operate
- **Audience:** daily players on a phone, for 3 to 5 minutes. Portfolio visitors come second.
- **Job:** read the clues, pin a place, see how far off it was
- **Constraints:** one dark look (also on devices in light mode), no names on the map until the player asks for them, map credits always visible, first screen under 100 KB of JavaScript, playable by keyboard

## Direction contract

- **THESIS:** The screen on the back of an airline seat during a long flight: one big, dim map with hardly anything on it, and your guess is a flight. It refuses the usual quiz app of cards and progress bars, and the usual dark dashboard.
- **OWN-WORLD:** A flat, dark world that stays sharp however close you get, with quiet borders, and no names until the player turns them on. The map fades into the panel. On a phone the panel is as navy as the sea (#071b33), and on a wide screen it is a little darker (#04101f). White B612, the typeface drawn for Airbus cockpits. Yellow (#ffd23f) belongs to the player: the pin, the route and the main button. A white plane, far too big for the map.
- **STORY:** Read three clues, tap the map, confirm. A plane flies from the pin to the real place, and the distance is the headline, in km and miles. After five flights the map shows all five routes, each answer opens to its article, and the results can be shared.
- **FIRST VIEWPORT:** Phone, 390 by 844: the map fills the top two thirds and runs under the name of the game and "Round 3 of 5". Below it are three clues at 16 pixels with dots between them, then "Another Hint" with its price in red as a quiet outlined button, then "Confirm pin" across the full width in yellow, in reach of a thumb. Laptop: the map on the left and a 420 pixel panel on the right.
- **FORM:** In-flight map, number 2 on my list of seven, chosen by the owner over the assigned number 3. seed:40e2554b366e2086
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Signature moment

On Confirm the camera pulls back to show both places, the route draws itself, and the plane flies along it and stops just short of the real place. With reduced motion everything is simply there.
