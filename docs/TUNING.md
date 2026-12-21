# Tuning

Every number the physics uses is in [`src/config/physics.ts`](../src/config/physics.ts). To change
them while playing, run `npm run dev` and add `?dev` to the address. Changing a number rebuilds the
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
