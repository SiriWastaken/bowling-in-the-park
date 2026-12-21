---
title: How the game looks
type: architecture
created: 2026-12-21
updated: 2026-12-21
sources:
  - code: src/config/graphics.ts
  - code: src/render/toon.ts
  - code: src/render/outline.ts
  - code: src/render/sheet.ts
  - code: src/render/sky.ts
  - code: src/render/park.ts
  - code: src/render/trees.ts
  - code: src/render/drifters.ts
  - code: src/render/stage.ts
verified_at: HEADSHA
---

# How the game looks

Everything is cut from colored paper: flat sheets in layers, pale edges where the scissors went, a little
grain, and as many colors as fit.

![The park at noon](noon.jpg)
![The park at sunset](sunset.jpg)

## How it is made

- `toon` in `src/render/toon.ts` is the paper. It shades in flat steps and adds the grain. Low graphics
  leave the grain out, because it is worked out for every pixel.
- `outlined` gives round things their pale edge. Flat things get theirs from `rimmed` in
  `src/render/sheet.ts`, which puts a slightly bigger pale sheet behind them.
- `src/render/park.ts` has everything that stands still. It is joined into one shape and drawn in one go.
- `src/render/drifters.ts` has what moves: clouds, flags, a balloon, a kite, a boat and butterflies. With less
  motion they all hold still.
- `src/render/sky.ts` is one big sheet far behind the machine, and its rings are drawn by a shader.

## Times of day

Noon and sunset are two entries in `times` in `src/config/graphics.ts`. Each has its light, its sky, its hills
and its clouds. For another one, add an entry with as many sky colors as the others, then its name in
`src/settings.ts` and `src/ui/settings.ts`.

## Traps

> ⚠️ Things take their colors when they are made, and the edge and the shading steps are made once and
> then shared. Only what `setTime` changes can change while the game runs.

> ⚠️ Things far away need more room between two sheets. At 100 m, 4 mm apart is the same place to the
> graphics card, and they flicker.

> ⚠️ `outlined` draws an inside-out copy, which splits open at sharp corners. Use `rimmed` for anything with
> corners.

> ⚠️ Nothing in the park may reach over the lane. It has no body there, so the ball would roll through it.
> `tests/park.test.ts` looks for that while everything moves.

## The three proposals

This look was chosen from three, with the wish for more color. The others are only here as pictures.

### Sunday Comic

Loud, quick and funny. Thick ink around everything, shadows that break up into printed dots, puffy trees and
a sunburst.

![The lane in the comic look](comic-lane.jpg)
![The machine in the comic look](comic-machine.jpg)
![The ball and pins in the comic look](comic-pieces.jpg)

### Modelling Clay

Soft, cozy and handmade. No lines, a warm glow at the edge of the shadows, and shapes that were rolled and
pressed.

![The lane in the clay look](clay-lane.jpg)
![The machine in the clay look](clay-machine.jpg)
![The ball and pins in the clay look](clay-pieces.jpg)

### Cut Paper, as it was proposed

Calm and a bit magical. Flat sheets in layers with pale cut edges, the grain of paper, and a sky made of
rings.

![The lane in the paper look](paper-lane.jpg)
![The machine in the paper look](paper-machine.jpg)
![The ball and pins in the paper look](paper-pieces.jpg)

What was decided about the look is in [[DECISIONS]].
