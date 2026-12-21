---
title: Tuning
type: reference
created: 2026-12-20
updated: 2026-12-21
sources:
  - code: src/config/physics.ts
  - code: src/config/obstacles.ts
  - code: src/dev/panel.ts
verified_at: e11fabd
---

# Tuning

Every number the physics uses is in [`src/config/physics.ts`](../src/config/physics.ts). Slow motion and
replays are in [`feel.ts`](../src/config/feel.ts), cameras and shaking in
[`graphics.ts`](../src/config/graphics.ts) and the mix of the sounds in
[`audio.ts`](../src/config/audio.ts), all in the same folder. The things on the lane in
Park Rules are in [`obstacles.ts`](../src/config/obstacles.ts), with the price of each and how fast the
frames get harder. To change most of them while playing, run `npm run dev` and add `?dev` to the address. Changing a number rebuilds the
lane. Reloading the page forgets your changes, so press **copy** and move the ones you like into the
config file.

## Things worth knowing

- **The step is 1/120 of a second.** The ball also uses Rapier's continuous collision detection, so
  a hard throw does not pass through a pin between two steps.
- **Pins stand on a small cylinder.** A pin's collision shape is two hulls, one below the neck and
  one above. Standing on the 16-sided base of the lower hull, pins rocked a little more every step
  until they fell over with nobody touching them. Solver settings and a smaller step made no
  difference. A cylinder for a foot did.
- **The lane is solid down to the ground.** When it was a thin slab, the ball could bounce off the
  back of the pit and roll away underneath it.
- **The lane is one piece.** Splitting it where the oil ends made the ball trip on the seam and jump.
  The ball itself gets slippery or grippy instead, depending on where it is.
- **When two things touch, the duller and more slippery one decides.** The engine averages by
  default, which made a ball bounce off a pin less than half as hard as it should.

## Checked against real bowling

Sizes, weights and bounce come from the USBC
[Equipment Specifications and Certifications Manual](https://images.bowl.com/bowl/media/assets/usbc/equipment%20specs/26_231-26-march-es-manual.pdf).
`tests/pin.test.ts` fails if a pin's weight, balance or tipping resistance leaves the allowed range.

| Check                                  | Should be               | Game       |
| -------------------------------------- | ----------------------- | ---------- |
| Pin weight                             | 3 lb 6 oz to 3 lb 10 oz | 3 lb 8 oz  |
| Pin center of gravity                  | 5.625 to 5.937 in up    | 5.781 in   |
| Pin gyration squared, tipping          | 13.2 to 14.6 sq in      | 13.9 sq in |
| Bounce of a ball off a pin             | 0.65 to 0.75            | 0.73       |
| Bounce of a dropped ball               | 0.30 (our setting)      | 0.298      |
| Speed at the pins, released at 8.9 m/s | 7.88 m/s in theory      | 7.83 m/s   |
| Time to the pins, released at 8.9 m/s  | 2.207 s in theory       | 2.200 s    |

### Strikes

Each figure is the share of strikes in 24 throws at about 7.6 m/s, by the board the ball crosses at
the head pin and the angle it comes in at. Board 20 is the middle.

| Angle | 20  | 19  | 18   | 17.5 | 17   | 16  | 15  | 13  |
| ----- | --- | --- | ---- | ---- | ---- | --- | --- | --- |
| 0°    | 17% | 29% | 67%  | 79%  | 67%  | 4%  | 54% | 0%  |
| 2°    | 67% | 50% | 67%  | 96%  | 58%  | 21% | 46% | 0%  |
| 4°    | 50% | 54% | 100% | 100% | 88%  | 42% | 46% | 0%  |
| 6°    | 8%  | 33% | 100% | 100% | 100% | 46% | 58% | 0%  |

Real bowling has the same sweet spot. Coaches quoting USBC research put it at board 17.5 with an
angle of 4 to 6 degrees, and say it strikes about 85% of the time. The game is a little kinder.
Nothing was adjusted to get this. It follows from the official numbers.

### Still guesses

- Friction between pins, and between a pin and the ball.
- How lively the side walls are.
- The oil. Real lanes have a pattern that varies across the boards, and this one is even.
- The bumpers and everything about the obstacles. They are set to be fun, and soft enough that the ball
  keeps going.
- How much a ball can be spun. Bowlers do far more. In the game that was no fun: a pull that was not
  quite straight ended in the gutter.

## Spin

Full spin is 1.2 turns a second around the direction of travel, and less spin does less than its share
(`spinCurve`). Thrown straight, a ball drifts this far sideways on its way to the pins:

| Spin    | Slow, 5.4 m/s | Normal, 7.9 m/s | Fast, 10.3 m/s |
| ------- | ------------- | --------------- | -------------- |
| Tenth   | 2 cm          | 1 cm            | 1 cm           |
| Quarter | 9 cm          | 4 cm            | 2 cm           |
| Half    | 26 cm         | 13 cm           | 7 cm           |
| Full    | off the lane  | 35 cm           | 19 cm          |

In 216 throws from all over the lane, no spin struck 26 times, a quarter 29, a half 27 and full spin 21.
Before this it was 4 turns a second, and full spin struck 4 times.
