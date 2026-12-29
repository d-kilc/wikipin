# 6. A world map of our own

2026-12-28. Replaces `world-atlas`, which the brief names.

**What we chose.** MapLibre draws the map from two sets of small files that belong to the site. [tools/world-picture](../../tools/world-picture) makes both from free sources:

- **A satellite picture**, from NASA's Blue Marble and Natural Earth's relief, cut into 85 images (3.0 MB together).
- **Sharp lines on top**, which are Natural Earth's shores, lakes, rivers and borders, cut into 341 vector tiles (1.6 MB together).

There are no names anywhere, because they would give the answers away.

**Why**

- The picture gives the game its look: the map on the back of an airline seat, chosen by the owner from three sketches.
- The lines make it accurate. Up close the picture is blurred, and the shores have to be right.
- The map needs no other company's server, which would also see the players' IP addresses.

**OpenFreeMap for the lines** was our first version, and it worked well. It is free and needs no account. But its tiles hold much more than we draw, which made the game heavy. We measured a game of five rounds with two zooms a round, compressed as a server sends it:

|                         | Phone   | Laptop  |
| ----------------------- | ------- | ------- |
| OpenFreeMap's lines     | 12.0 MB | 20.8 MB |
| Our own lines           | 0.2 MB  | 0.6 MB  |
| The picture, either way | 1.3 MB  | 2.0 MB  |

At the zooms that the game allows, the two look the same. Only a few rivers and the choice of dashed borders differ.

**What it costs us**

- **A tool to look after.** We run it by hand, and only when the map should change.
- **Shapes can go wrong.** MapLibre cuts the sea into triangles, and one bad corner in a simplified coast can draw a stripe of sea across a country. So the tool draws every tile as big as it gets on the screen, compares it with the real coast, and uses more detail where the two differ.
- **Zoom ends at 6.** The picture gets too blurry after that. One pixel is then about a kilometre, and a pin within 25 km gets full points.

**What else we considered**

- **`world-atlas`.** Its shapes are joined across the date line, which draws stripes over a flat map. In its low-detail coast, Yalta is in the sea. The owner didn't like the look either.
- **Mapbox.** It needs an account and a key, and costs money above a free limit.
- **Lines without a picture.** A flat map in two colours was light, but looked like any other web map.

**Credits and borders.** NASA asks for the credit "NASA Earth Observatory", and for no hint that it endorses us ([its rules](https://www.nasa.gov/nasa-brand-center/images-and-media/)). Natural Earth is in the public domain. It draws borders where they run on the ground and marks the disputed ones, which we show as dashes. The game takes no position on them.

Borders at sea are left out, except for the two that are disputed. Without the one between Crimea and Russia, the map would only show the one between Crimea and Ukraine, and take a side.
