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

## Where the numbers stand

A sweep of 204 throws, using four powers, three angles and seventeen starting positions:

| Pins down | 0   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  |
| --------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Throws    | 8   | 8   | 1   | 23  | 11  | 12  | 35  | 34  | 26  | 27  | 19  |

A throw took 5.6 seconds to settle on average and 10.8 at most. Nobody has tuned these for feel yet.
