---
title: Slow motion, replays and cameras
type: architecture
created: 2026-12-20
updated: 2026-12-20
sources:
  - code: src/sim/director.ts
  - code: src/sim/forecast.ts
  - code: src/sim/pace.ts
  - code: src/sim/recording.ts
  - code: src/sim/impacts.ts
  - code: src/sim/clock.ts
  - code: src/render/camera.ts
  - code: src/render/view.ts
  - code: src/config/feel.ts
  - code: tests/copy.test.ts
verified_at: 2eb19b4
---

# Slow motion, replays and cameras

`Director` runs the lane in real time and decides what is drawn. It holds the lane, its recording and
the look ahead, and knows nothing about Three.js.

## Knowing the end before it happens

Time has to slow down before the pins are hit, but only for a strike or a split. So right after a throw
`Forecast` copies the whole lane and runs the copy eight times as fast. The same steps from the same
state always end the same way, which `tests/copy.test.ts` checks to the last digit. The copy is done
well before the ball arrives, also for the hardest throw.

> ⚠️ The copy must never get the judge of the real lane. It would score every throw twice.

> ⚠️ A copy holds about 440 KB outside the reach of JavaScript's garbage collection. Whoever makes one
> has to call `dispose`.

## Slow motion

> ⚠️ Slow motion only changes how much time goes into the clock. Never change `physics.timestep` for it.
> Steps of another length end differently, and the look ahead would be wrong as well.

In slow motion there are fewer steps than drawn frames. So the view always draws a mix of the last two
steps, and `clock.part` says how much of each.

> ⚠️ Something that moves more than 30 cm in one step was put there, like the ball going back to the
> bowler. The view does not mix those, or the ball would flash up in the middle of the lane.

## Replays

`Recording` keeps the place and rotation of the ball and the pins for every step. During a replay the
lane stands still, and only what is drawn goes back in time. Hits are kept with their time, so the crash
can be heard and felt again.

## Cameras

`shotFor` picks one of four: `aim`, `follow`, `deck` (the pins) and `replay`. The camera glides from one
to the next, but cuts to and from a replay. With reduced motion everything is a cut, nothing follows the
ball and nothing shakes.

> ⚠️ A click is turned into a place on the lane through the camera. If the camera shakes while somebody
> aims, the ball runs away from the mouse. That is why shaking stops in the `aim` shot.

What happens in a throw is in [[a-throw]], and what it sounds like in [[sound]].
