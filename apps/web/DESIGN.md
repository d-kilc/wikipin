---
name: Wikipin
description: The map on the back of an airline seat, and your guess is a flight.
colors:
  cabin: "#071b33"
  night: "#04101f"
  white: "#ffffff"
  sky: "#9fc3e6"
  line: "#2b5178"
  yellow: "#ffd23f"
  yellow-hover: "#ffdd6b"
  yellow-pressed: "#f0bf1f"
  waiting: "#12304f"
  red: "#ff6b6b"
  green: "#5dd68c"
typography:
  number:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "2.625rem"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "1.5625rem"
    fontWeight: 700
    lineHeight: 1.15
  clue:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  small:
    fontFamily: "B612, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  control: "8px"
spacing:
  edge: "1.125rem"
components:
  main-button:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.cabin}"
    rounded: "{rounded.control}"
    height: "3.5rem"
  main-button-hover:
    backgroundColor: "{colors.yellow-hover}"
  main-button-pressed:
    backgroundColor: "{colors.yellow-pressed}"
  main-button-waiting:
    backgroundColor: "{colors.waiting}"
    textColor: "{colors.sky}"
  quiet-button:
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "0.6875rem 0.875rem"
    height: "3rem"
---

# Design System: Wikipin

This describes what is built. [PRODUCT.md](PRODUCT.md) says who it is for, and the values live in [src/style.css](src/style.css) and [src/map/map.css](src/map/map.css).

## Overview

**Creative North Star: "The seat-back map"**

It is the screen on the back of an airline seat, late in a long flight: one big, dim map with hardly anything on it. The player's guess is a flight, and the plane is far too big for the map. The owner chose this from three sketches.

It must not feel like a school quiz, a library, an app template, or a screen crowded with panels and numbers.

**Key Characteristics:**

- One map and one panel. The map fades into the panel, at the bottom on a phone and at the side on a wide screen.
- One accent, yellow, which belongs to the player. Red is the price of a hint. Scores at the end of a game have colours of their own, by how good they are.
- One moment of motion: the flight from the pin to the real place.

## Colors

Flat blues at the brightness of a dark cabin, with white words and a single yellow. Red and green are only for numbers that are bad or good.

### Primary

- **Yellow** (#ffd23f): the player's pin, route and next step, which includes the titles of the tutorial. It also marks keyboard focus, selected text and a clue that was just bought.

### Secondary

- **Red** (#ff6b6b): the points that a hint costs, and the bad end of the scale.
- **Green** (#5dd68c): the good end of the scale.

### Neutral

- **Cabin** (#071b33): the page, the sea and the rivers, and on a phone the panel.
- **Night** (#04101f): the panel on a wide screen. There the sea often reaches the panel, and in the same colour nobody could see where the map ends.
- **White** (#ffffff): words, the plane and the real place.
- **Sky** (#9fc3e6): the small words next to something bigger, and the edge of a quiet button under the mouse.
- **Line** (#2b5178): the land, the edges of quiet buttons and the lines between rows.

The map has three more blues, all between Line and Sky: for the borders of countries, for the borders of regions, and for roads. Its shapes and names are in [src/map/style.ts](src/map/style.ts).

### Named Rules

**The Yellow Rule.** Yellow means "yours". The answer is never yellow.

**The Scale Rule.** The total, and each round's points next to it, go from red over yellow to green, without steps: 0 points are red, half of the points yellow, and all of them green. The number always stands there too, so nobody needs the colour. The scale is only for scores at the end of a game. The values are in [src/mood.ts](src/mood.ts).

## Typography

**Font:** B612, which was drawn for the screens in Airbus cockpits. The site serves it itself, in regular and bold.

### Hierarchy

- **Number** (bold, 2.625rem on a phone and 3.5rem on a wide screen): distance and points. The total is 3.25rem on a wide screen, but only 1.75rem on a phone, where the map needs the room. Digits all have the same width.
- **Title** (bold, 1.5625rem): the name of the place, once it is known.
- **Clue** (regular, 1rem on a phone and 1.125rem on a wide screen): the clues run on from one line to the next, with a dot between them. A dot never starts a line.
- **Body** (regular, 1rem) and **Small** (regular, 0.9375rem, in sky blue).

## Layout

On a phone the map is on top and the panel below it. On a wide screen the panel is on the right (20rem to 26.25rem wide). It starts below the title and fades out there, so scrolled text never runs through the title. The margins are 1.125rem on a phone and 1.5rem on a wide screen.

A phone held sideways has the map and the panel side by side too, with smaller text and tighter buttons. Three clues and both buttons then fit on a screen 320 pixels high.

**The Same Place Rule.** The main button is at the bottom of the panel on every screen, within reach of a thumb. It stays in sight while the rest scrolls, unless the screen is so low that nothing else would fit.

## Elevation & Depth

There are no shadows, and the map is flat. The names on it have a thin dark edge, so they stay readable where they cross a border or a coast. Two soft shades keep words readable on it: one behind the name of the game, and one at the bottom, behind the credits. On a wide screen a third one, 5rem wide, leads into the panel. The pin stays bright on all of them.

## Shapes

Buttons, zoom controls, the note about keys on the map, the pop-up and the dialog have gently rounded corners (8px). Edges are thin (1.5px). There are no cards or badges, and the only box on the map is the pop-up at the end.

## Components

### Buttons

- **Main button:** yellow with cabin-blue words, across the full width. There is one on each screen. Until there is a pin it is dark blue, and says what to do next: "Place your pin on the map". Pressing it then takes the keyboard to the map, and scrolls there if large text has pushed the map out of sight.
- **Quiet button:** only an outline, for what the player may do but doesn't have to. "Another Hint" is bold, with its price in red on a second line.
- **Focus:** a yellow ring (3px) with a gap (3px).
- **Double clicks:** the second press does nothing. The next screen has its main button in the same place, so it would skip a result.

### The score so far

"Score 1,871" stands in the top bar from the first round on, starting at 0. On a phone it is below "Round 4 of 5", and on a wide screen beside it. The word is sky blue and the number bold and white, because the colours of the scale are only for the end. It counts a round as soon as its result shows. On the last screen the total in the panel takes its place.

### The tutorial

New players are shown around in their first real round, in three steps: "Read the clues", "Pin the place" and "Confirm your pin". Each is a yellow title, "1 of 3" in sky blue, and one or two sentences in the small size.

- **It belongs to the panel** and uses the real buttons. A pop-up would cover what it explains.
- **The light leads.** While the player reads the clues, the map is dark and the hint button is faded. "Next" lights them both.
- **It stands by what it explains:** the first step under the clues, the other two above the buttons. On a phone that is the same place, so nothing there moves from step to step.
- **Nobody has to wait for it.** A pin on the map leads straight to the last step.
- **On a low screen,** such as a phone held sideways, the last two steps are only a title.

### How to play

Two small buttons stand in the top right corner of every screen, with a thin edge like the zoom buttons. The "i" leads to the About page. The question mark opens the only dialog of the game: the tutorial's three steps in the same words, then a line about the next game. The rest of the screen gets dark.

- **It is one short page.** On most phones it fits without scrolling, and its button stays in sight.
- **It closes easily:** with "Got it", with Escape, or with a press anywhere outside it.

### Pages of text

The About page and the page for a wrong address. They are the cabin's navy with white words, without the map and without JavaScript. Lines are at most 46rem wide. Thin lines part the sections, and on a wide screen their titles stand in a column of their own. "Back to the game" is at the top of the About page and stays there while the text scrolls.

### Rows that open

A small triangle in front of a row says that it opens, and it turns when the row does. After a round, the clues are in such a row.

### The five answers

At the end, the map shows all five flights and gets as much of the screen as it can: about two thirds of a phone. The panel only has the total, the five answers and the buttons.

- **On a phone,** the answers are five small buttons in one row, each with an emoji and its points. With large text they wrap. On a wide screen there is room for a list with names and distances.
- **One opens on the map,** from its button or with a press on the place itself. The camera flies there, the other flights fade, and a pop-up says what the place is and links to its article.
- **The pop-up points at the place** and moves along with the map. It is on the side that the flight doesn't come from. Where neither side has room, it covers the place, because the words matter more. If they still don't fit, they scroll.
- **It closes** with its X, with Escape, or with a second press on its button, and the camera goes back to all five. A press on the sea closes it too, but leaves the map where it is, to show what was underneath.
- **Without a map** the pop-up stands in the middle of its place, so nobody loses the articles.

### Sharing

The main button at the end. On a phone it says "Share results" and opens the phone's own share menu. On a computer it says "Copy results", and then "Copied" for three seconds.

### The next game

A day's game can't be played again. Above the main button of its summary stands "Next game in 3 hours 12 minutes", in sky blue. At midnight a quiet button takes its place: "Play today's game".

### On the map

- **Pin:** yellow, 30 by 40 pixels. A mouse can drag it. Fingers reach the map behind it, because on a phone the pin can cover half a continent.
- **Crosshair:** yellow with a dark edge, and only there while the keyboard moves it. It lies above the pin.
- **Names:** white for countries, a little dimmer for cities and towns, and sky blue with wide letters for seas and regions. A city has a dot at its place. Names are never bold, because the clues and the result matter more.

### The flight

- **Route:** the shortest way over the globe, in yellow on a dark edge, so it shows on land and sea alike.
- **Plane:** white, 56 pixels on a phone and up to 89 on a big screen, but never longer than a third of its route.
- **Real place:** a white ring. The plane stops just short of it.

The camera first moves to show both places, with enough around them to see where on Earth they are (0.9 seconds). Then the line draws itself while the plane flies along it (1.5 seconds), and the real place appears. With reduced motion, everything is simply there. From then on the camera follows the player: a map that they have moved stays where they put it.

## Do's and Don'ts

### Do:

- **Do** put the distance first in a result: "713 km", then "443 miles away".
- **Do** check every new colour on both land and sea.
- **Do** leave the map empty. If something can go in the panel, it belongs there.

### Don't:

- **Don't** add another accent colour, or use yellow or red for decoration.
- **Don't** add cards, progress bars, badges, shadows or a second kind of pop-up.
- **Don't** add motion that competes with the flight.
