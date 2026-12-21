---
title: Three looks to choose from
type: decision
created: 2026-12-21
updated: 2026-12-21
sources:
  - code: src/dev/looks/look.ts
  - code: src/dev/looks/view.ts
  - code: src/dev/looks/board.ts
  - code: src/dev/looks/comic.ts
  - code: src/dev/looks/clay.ts
  - code: src/dev/looks/paper.ts
  - code: src/render/toon.ts
  - code: src/render/outline.ts
  - code: src/config/graphics.ts
verified_at: 78ea825
---

# Three looks to choose from

Nothing is chosen yet, and the game still has its first look. Every picture shows the real lane, machine,
ball and pins. The time of day belongs to the picture and not to the look.

To see them live, run `npm run dev` and add `board.html` to the address. The finished game does not
contain that page.

## 1. Sunday Comic

Loud, quick and funny. Thick ink around everything, shadows that break up into printed dots, puffy trees and
a sunburst.

![The lane in the comic look](comic-lane.jpg)
![The machine in the comic look](comic-machine.jpg)
![The ball and pins in the comic look](comic-pieces.jpg)

## 2. Modelling Clay

Soft, cozy and handmade. No lines, a warm glow at the edge of the shadows, and shapes that were rolled and
pressed.

![The lane in the clay look](clay-lane.jpg)
![The machine in the clay look](clay-machine.jpg)
![The ball and pins in the clay look](clay-pieces.jpg)

## 3. Cut Paper

Calm and a bit magical. Flat sheets in layers with pale cut edges, the grain of paper, and a sky made of
rings.

![The lane in the paper look](paper-lane.jpg)
![The machine in the paper look](paper-machine.jpg)
![The ball and pins in the paper look](paper-pieces.jpg)

## How a look works

A look is one file in `src/dev/looks`. It replaces some of the settings in `src/config/graphics.ts`, can change
the shader of every surface, builds its own park and adds details to the machine.

> ⚠️ Things take their colors when they are made, and the outline and the shading steps are made once and
> then shared. So a look has to be set before anything else, and one page can only show one. The board
> uses a frame for each picture.

> ⚠️ Things far away need more room between two sheets. At 100 m, 4 mm apart is the same place to the
> graphics card, and they flicker.

> ⚠️ An outline is an inside-out copy, which splits open at sharp corners. The paper look puts a slightly
> bigger pale sheet behind each piece instead.

What was decided about the look so far is in [[DECISIONS]].
