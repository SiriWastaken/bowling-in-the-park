---
title: Decisions
type: decision
created: 2026-12-20
updated: 2026-12-21
sources:
  - code: package.json
  - code: src/rules/match.ts
  - code: src/rules/split.ts
  - code: src/sim/fallen.ts
  - code: src/sim/settle.ts
  - code: src/obstacles/generate.ts
  - code: src/obstacles/solve.ts
  - code: src/modes/park-rules.ts
  - code: scripts/check.mjs
verified_at: 78ea825
---

# Decisions

Why the project is the way it is. Newest entries go at the bottom of each section.

## Dependencies

Every package needs a reason to be here and a license that works with the GPL.

| Package                                     | License    | Why                                                                                             |
| ------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `typescript` 6.0                            | Apache-2.0 | Strict types. Held at 6.0 because `typescript-eslint` does not support 7 yet.                   |
| `eslint`, `@eslint/js`, `typescript-eslint` | MIT        | Lint rules, including the one that keeps the scoring code away from graphics and physics.       |
| `prettier`                                  | MIT        | One code style, no arguments about it.                                                          |
| `vite`                                      | MIT        | Dev server and production build.                                                                |
| `vitest`                                    | MIT        | Unit tests that share the Vite setup.                                                           |
| `three`, `@types/three`                     | MIT        | 3D rendering.                                                                                   |
| `@dimforge/rapier3d-compat`                 | Apache-2.0 | Physics. This build carries its WebAssembly inside the JavaScript, so nothing extra is fetched. |
| `@playwright/test`                          | Apache-2.0 | Loads the built page in a real browser and takes a screenshot.                                  |

Packages those bring along are MIT, BSD, ISC or Apache-2.0, with two exceptions that only run while
building: `lightningcss` (MPL-2.0) through Vite, and `minimatch` with its helper (BlueOak-1.0.0)
through the lint tools. Neither ends up in the game.

## Code

- **The simulation knows nothing about drawing.** `src/sim` runs in plain Node, so tests can throw a
  ball without a browser.
- **`npm run check` runs its three parts at once.** `scripts/check.mjs` exists only for that. It
  keeps the wait before each commit to about a second.
- **Drawing and physics share one set of measurements.** The pin you see is made from the same
  outline as the pin the ball hits, and both read `src/config/physics.ts`.
- **A pin is down when it leans more than 20 degrees or drops below the lane.** One that slides but
  stays up is still standing, as in real bowling.
- **A throw is over when everything still in play has been quiet for 0.6 seconds.** Pins in the pit or
  the gutter are ignored, and there is a 15 second limit so a wobbling pin cannot hold up the game.
- **Scores are worked out from the list of throws every time.** Nothing else is stored, so a total or
  a turn can never disagree with the throws. A total stays blank until its bonus throws are in.
- **A split follows USBC rule 3g.** The head pin has to be down, and the pins left standing must not
  all be linked from front to back. The number gets a circle, as on paper.
- **The rules decide what the pinsetter does.** After each throw the lane hands over the standing
  pins and is told to set ten new ones or keep these. It never learns about frames or players.
- **A pin that slid stays where it slid.** The pinsetter lifts it and puts it back on the same spot,
  as real machines do.
- **There are no fouls.** The ball is always let go behind the line, so nobody can cross it. The rules
  refuse a throw without a pin count instead of guessing one.
- **Settings are read one by one.** A damaged or out of range value falls back to its default and the
  rest are kept. Saved settings carry a version, and another version is ignored.
- **Controllers with an unknown layout do nothing until they are set up.** Browsers only promise what
  the buttons are when the layout is `standard`. Setting one up asks for every button and stick in
  turn, and nothing is saved until the last one, because the rest would be guesses.
- **The left stick aims while the trigger is held.** Before that it moves the ball. That leaves the
  right stick free for spin.
- **One-handed throwing never needs a button to be held.** It goes through position, aim, spin and
  power one at a time. A mouse or a finger already needs one hand, so nothing changes there.
- **Leaving the window pauses the game.** The browser does not report a key that is let go somewhere
  else, and the game would take that for a throw.
- **Less motion cuts the camera.** It jumps to the pins when the ball is halfway, and back for the next
  throw. The setting starts out as whatever the computer asks for.
- **Practice is a small version for now.** Ten new pins for every throw, and nothing to choose.

- **Strikes and splits get slow motion and a replay.** Those are the two throws people talk about. The
  game knows them in advance by running a copy of the lane ahead of the real one.
- **Any throw can be watched again.** The button is there from the moment the pins are still until the next
  throw. Strikes and splits are also shown by themselves, which the settings can turn off.
- **Less motion keeps slow motion and replays.** Both hold the camera still. Shaking and gliding go away.
- **Stand-in sounds are worked out by the game.** There is nothing to download or license, and a
  recording replaces one by being named in a list.
- **The pins are recorded wood.** The worked-out ones were a thud. In a recording of a real strike nine
  tenths of the sound is between 500 and 2000 Hz, so the takes were picked by how close they come to
  that. They are CC0 and have several takes, because the same knock thirty times sounds like a machine.

## Modes and obstacles

- **Park Rules is Classic with things in the way.** The frames, the turns and the scores work the same,
  so there is nothing new to learn before the first throw.
- **Bonus points are a tally of their own.** They count for the total but never for a frame, so strikes,
  spares and the perfect 300 mean what they always do.
- **Everybody gets the same lane in the same frame.** Otherwise the luckier lane would win. The second
  ball gets the same one too, without what the first ball broke or picked up.
- **Difficulty is a budget.** Every obstacle has a price, and a frame spends exactly what it is given:
  1 in the first frame and 6 in the last, never more than one step up at a time.
- **A lane is only used after balls have been rolled on it.** The game tries up to 84 nearly straight
  throws. They have to reach the middle, the left and the right of the pins, or the lane is made again. About
  half of the hardest ones are. Rules about gaps would have missed what a fan or a duck does. After 20 bad
  lanes in a row a frame would get nothing but its bonus, which has never been seen to happen.
- **Obstacles that break or are collected are disabled bodies, like fallen pins.** Nothing else is kept
  about them, so the look ahead for slow motion can copy them with the rest of the lane.
- **Bumpers end where the pins start.** Pins still have to fly off the side walls.

## Look

- **The current look is a placeholder.** Flat three-step shading, plum outlines and a warm palette are
  there so the game is pleasant to work on. The art direction is still to be chosen, and the colors
  are all in `src/config/graphics.ts` so they are easy to replace.
- **The three proposals differ in how things are made.** Ink on newsprint, clay and paper lead to other
  shapes, shadows and edges. Three sets of colors on the same trees would not have been much of a choice.
  They are in [[looks]].
- **The proposals are not in the finished game.** They live in `src/dev`. The one that is chosen moves to
  `src/render`, and the others are deleted.
- **The machine has a face, a ribbon and a bow.** It was a gift, and the pins stand in its mouth.
- **Only the bowler's frames are on screen.** Everyone else is a name and a score, which is what fits
  above the pins on a phone with eight players. All the frames come out at the end of the game.
- **Text is set in Titan One.** It is chunky enough to sit next to the outlines and its numbers stay
  readable on the scoreboard. It is one file in `assets/fonts`, so there is no font package to keep
  up to date. Its license ships with the game in `licenses/`.
- **The colorblind-safe colors were measured.** The usual eight have pairs that look the same to some
  people: with deuteranopia, blue and purple are 1.1 apart and red and green 2.7 (OKLab distance times
  100, using the Machado 2009 model). In the safe set no pair is closer than 17.8, whichever kind of
  color blindness it is seen with.
