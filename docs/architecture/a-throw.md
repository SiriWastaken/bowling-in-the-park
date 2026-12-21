---
title: What happens in a throw
type: architecture
created: 2026-12-20
updated: 2026-12-20
sources:
  - code: src/main.ts
  - code: src/modes/classic.ts
  - code: src/modes/practice.ts
  - code: src/rules/match.ts
  - code: src/rules/scoring.ts
  - code: src/rules/split.ts
  - code: src/sim/bowling.ts
  - code: src/ui/scoreboard.ts
verified_at: 2eb19b4
---

# What happens in a throw

The lane, the rules and the page never talk to each other directly. `src/main.ts` holds them
together.

1. **Ready.** The player lines up the ball, as described in [[input-and-menus]]. Letting go calls
   `throwBall` on the `Director`, which passes it on to `Bowling`.
2. **Rolling.** The `Director` turns real time into calls of `Bowling.step`, fewer of them in slow
   motion. That runs the physics until everything still in play has been quiet for a
   moment.
3. **Settled.** `Bowling` hands the list of standing pins to its judge, which is the `judge` of the game being played. That
   calls `recordThrow`, which returns a new match, a name for the throw (strike, spare, split and so
   on), and whether to set ten new pins. The page shows the name and the new score.
   After a strike or a split the lane then waits for a replay. See [[slow-motion-and-replays]].
4. **Racking.** The fallen pins are taken away. The rest are lifted and put back where they stood, or
   ten new ones come down. The page moves on to whoever bowls next.
5. **Ready** again, or the end of the game if `whoseTurn` finds nobody left.

> ⚠️ The judge is called exactly once per throw, at the moment the pins settle. Calling it again scores
> the throw twice. To only find out what a throw would count as, use `preview`.

> ⚠️ A pin that was taken away is disabled, not deleted, so `pins` always has ten entries in pin order.
> Anything that loops over them has to check `isEnabled()`, or it will count or move pins that are not
> there.

Practice and the tutorial use the same steps. They name each throw as the first of a game, keep no
score and always ask for new pins.

## Scores

A player is a name, a color and a list of throws. Frames, totals and turns are worked out from that
list each time by `src/rules/scoring.ts`. The tenth frame needs no special list: it is the frame that
is allowed to have three throws.

> ⚠️ Ten pins standing does not mean a new rack. After a gutter ball there are ten pins up, and
> knocking them all down is a spare. `nextRack` says which it is.

The physics side of this is in [[physics-traps]].
