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
