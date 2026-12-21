---
title: Traps in the physics
type: subsystem
created: 2026-12-20
updated: 2026-12-21
sources:
  - code: src/sim/ball.ts
  - code: src/sim/lane.ts
  - code: src/sim/pins.ts
  - code: src/sim/surface.ts
  - code: tests/ball.test.ts
  - code: tests/pin.test.ts
  - code: tests/bowling.test.ts
verified_at: e11fabd
---

# Traps in the physics

Each of these went wrong once. The numbers, and how they compare with real bowling, are in
[[TUNING]].

> ⚠️ Keep the lane one box. Two boxes meeting where the oil ends made the ball trip on the seam and
> jump up to 85 cm. `oilBall` changes the ball's own friction by position instead.

> ⚠️ Give every collider its surface through `withSurface`. Rapier averages bounce and friction unless
> it is told otherwise, and then a ball leaves a pin at less than half the right speed.

> ⚠️ Pin colliders weigh nothing on purpose. Weight, balance and resistance to tipping are set on the
> body from the official figures. Giving the colliders a density as well would count it twice.

> ⚠️ A body weighs 0 until the first `step()`. Tests that read a weight have to step once first.

> ⚠️ `principalInertia()` puts its axes in an order of its own. To compare tipping and spinning, read
> `effectiveWorldInvInertia()`.

> ⚠️ Pins need the small cylinder they stand on. Without it they rock until they fall over with nobody
> touching them.

> ⚠️ A ball in the gutter must not touch pins. The gutter is shallow enough for it to brush the corner
> pin, and by the rules that pin would not count. `catchGutterBall` turns those collisions off and
> `placeBall` turns them back on.

> ⚠️ That includes a ball that fell off the side into the grass, and one that bounced back from an
> obstacle. Once a throw is over the ball stops counting, or it could knock pins down while they are scored.

> ⚠️ Spin turns the ball around its direction of travel. Turning it like a spinning top looks right and
> does nothing, because the spot that touches the lane then does not move.

> ⚠️ The angle of a throw is in degrees. A probe that sent it radians never found a gutter.

> ⚠️ Read the ball's direction before it touches a pin, at least 20 cm from the middle of the head pin,
> and check that it is still on the lane. Reading it later gave believable angles that were all wrong,
> and the first value for spin was picked from them.

What the results are used for is in [[a-throw]].
