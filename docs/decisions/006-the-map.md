# 6. The map comes from OpenFreeMap

2026-12-29. Replaces our own satellite picture, and `world-atlas`, which the brief names.

**What we chose.** MapLibre draws the world from the vector tiles of [OpenFreeMap](https://openfreemap.org), which are made from OpenStreetMap. [Our own style](../../apps/web/src/map/style.ts) picks what to show: land, water, rivers, borders and, up close, the main roads. Names stay hidden until the player turns them on, because they help a lot ([decision 9](009-labels-on-the-map.md)).

**Why**

- **It is sharp at every zoom.** Our first map was a satellite picture with lines on top. To load quickly the picture had to be small, so it was a blur as soon as anyone zoomed in. The owner asked for the setup of their other maps, which is this one.
- **There is more to see up close.** Small islands and lakes are there, and roads show where the cities are.
- **There is less to look after.** Our own map needed a tool of a thousand lines and 426 files. Now the map is one style.

**What it costs us**

- **Weight.** The tiles hold much more than we draw. The first view is only 0.1 MB, but a game of five rounds with two zooms a round loads about 9 MB on a phone and 25 MB on a laptop. With our own map it was 1.5 MB and 2.6 MB. Browsers keep the tiles, but the server gives them new addresses about once a week.
- **Another server.** It sees the IP addresses of our players. If it is down or very slow when the page opens, the game says so and offers a reload. The whole world loads first, so a closer tile that is missing later only costs detail. OpenFreeMap is free and lives on donations, so it could end one day. Everything it uses is open, so we could then serve the tiles ourselves.
- **Its terms.** There is no limit on views and no account. The credit has to stay in sight, and programs may not collect its tiles. So the browser tests never contact it. They use one small tile of their own, `apps/web/e2e/world.pbf`, which is cut from Natural Earth's public domain shapes.

**Borders.** OpenStreetMap draws borders where they run on the ground and marks the disputed ones, which we show as dashes. The game takes no position on them. Borders at sea are left out, unless they are disputed. Without the one between Crimea and Russia, the map would only show the one between Crimea and Ukraine, and take a side.

**What else we considered**

- **OpenFreeMap's ready-made styles.** They all show names, and none has the look of the game.
- **Mapbox.** It needs an account and a key, and costs money above a free limit.
- **`world-atlas`.** Its shapes are joined across the date line, which draws stripes over a flat map. In its low-detail coast, Yalta is in the sea.
