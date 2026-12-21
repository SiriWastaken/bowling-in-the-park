---
title: Obstacles
type: subsystem
created: 2026-12-21
updated: 2026-12-21
sources:
  - code: src/config/obstacles.ts
  - code: src/obstacles/course.ts
  - code: src/obstacles/generate.ts
  - code: src/obstacles/solve.ts
  - code: src/obstacles/plan.ts
  - code: src/obstacles/random.ts
  - code: src/modes/park-rules.ts
  - code: src/sim/obstacles.ts
  - code: src/render/course.ts
  - code: src/render/obstacles.ts
  - code: src/render/burst.ts
  - code: tests/obstacles.test.ts
  - code: tests/solve.test.ts
verified_at: e11fabd
---

# Obstacles

A **course** is what is in the way during one frame: a plain list of kinds and places, with no physics and
no drawing in it. Five parts of the game work with it.

1. `makeCourse` in `src/obstacles/generate.ts` makes one up from a seed, a frame and an attempt. The same
   three always give the same course.
2. `checkCourse` in `src/obstacles/solve.ts` rolls balls on it to see whether it can be played.
3. `createPlan` in `src/obstacles/plan.ts` does both for all ten frames, a little in every drawn frame.
   If a course is needed before it is ready, the rest of the work happens at once.
4. `Obstacles` in `src/sim/obstacles.ts` builds the bodies and does what they do to the ball.
5. `src/render/course.ts` draws the course of the moment on screen.

| Family    | Kinds               |
| --------- | ------------------- |
| Static    | Flower pot, hedge   |
| Moving    | Duck, roundabout    |
| Surfaces  | Mud, trampoline     |
| Forces    | Fan, speed pad      |
| Breakable | Crate, fence        |
| Bonus     | Star (5), hoop (10) |

## A new kind

Add its numbers to `src/config/obstacles.ts` and its name to a family in `src/obstacles/course.ts`. The
compiler then asks for a drawing. It does not ask for the solid parts in `shapesOf` or for what it does in
`touch`, because not every kind has both.

> ⚠️ Keep everything that changes about an obstacle in the physics world. The look ahead for slow motion
> copies the world and nothing else, so a list of broken crates on the side would make the copy end
> differently. Something that is gone is a disabled body.

> ⚠️ A moving obstacle is placed by the time on the lane, never by adding to where it was. The copy then
> has it in the same spot. In a replay the place comes from the recording.

> ⚠️ A crate has to break one step before the ball touches it. After that the ball has already bounced
> off.

> ⚠️ What an obstacle did is in `news` for one step only. The `Director` collects it, since several steps
> can pass in one drawn frame.

> ⚠️ `checkCourse` owns two physics worlds while it works. Leaving it halfway has to go through `return()`,
> which `dispose` of the plan does. Dropping it would leak them.

> ⚠️ A lane that is needed before it is ready is finished on the spot, and the game stands still meanwhile.
> That happened for up to a second while a blocked lane still took 196 throws. After a change to the budget or
> the trial throws, check that somebody who strikes every six seconds never has to wait.

> ⚠️ `live` in a drawing is only for looks and is skipped with less motion. Whatever matters for the throw has
> to come from the poses.

> ⚠️ A change to any number about obstacles or the ball also changes which courses pass. The same seed can
> then bring other courses.

Why the difficulty works this way is in [[DECISIONS]], and what happens around a throw in [[a-throw]].
