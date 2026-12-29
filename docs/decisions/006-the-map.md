# 6. Our own picture of the world, with OpenFreeMap's lines on top

2026-12-28. Replaces `world-atlas`, which the brief names.

**What we chose.** MapLibre draws the map in two layers. The bottom one is a satellite picture that belongs to the site: [tools/world-picture](../../tools/world-picture) makes it from NASA's Blue Marble and Natural Earth's relief, and cuts it into 85 small files (3.1 MB together). On top come sharp shores, rivers and borders from OpenFreeMap. There are no names anywhere, because they would give the answers away.

**Why**

- The picture gives the game its look: the map on the back of an airline seat, chosen by the owner from three sketches.
- The lines make it accurate. Up close the picture is blurred, and the shores have to be right.
- OpenFreeMap needs no account and no key. If it is ever down, the picture alone is still a map you can play on, only without borders.

**What it costs us**

- **Weight.** Measured with two zooms a round, a game of five rounds loads 12 MB of lines and 1.3 MB of picture on a phone, and 21 MB and 2 MB on a laptop. Most of that is lines for the view from far away, which hold much more than we draw.
- **Another company's server.** OpenFreeMap sees the players' IP addresses, and could disappear. It publishes its data, so we could host the same lines ourselves.
- **Zoom ends at 6.** The picture gets too blurry after that. One pixel is then about a kilometre, and a pin within 25 km gets full points.

**What else we considered**

- **`world-atlas`.** Its shapes are joined across the date line, which draws stripes over a flat map. In its low-detail coast, Yalta is in the sea. The owner didn't like the look either.
- **Mapbox.** It needs an account and a key, and costs money above a free limit.
- **Lines without a picture.** A flat map in two colours was light, but looked like any other web map.

**Credits and rules**

| Source           | What it asks for                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| NASA Blue Marble | The credit "NASA Earth Observatory", and no hint that NASA endorses us. [NASA's rules](https://www.nasa.gov/nasa-brand-center/images-and-media/) |
| Natural Earth    | Nothing. It is in the public domain.                                                                                                             |
| OpenFreeMap      | The credits for OpenFreeMap, OpenMapTiles and OpenStreetMap, always visible. No automated downloads, so our browser tests use an empty stand-in. |

Borders that OpenStreetMap marks as disputed are dashed. The game takes no position on them.
