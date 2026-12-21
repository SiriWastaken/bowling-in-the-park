---
title: What happens in a throw
type: architecture
created: 2026-12-20
updated: 2026-12-20
sources:
  - code: src/main.ts
  - code: src/modes/classic.ts
  - code: src/rules/match.ts
  - code: src/rules/scoring.ts
  - code: src/rules/split.ts
  - code: src/sim/bowling.ts
  - code: src/ui/scoreboard.ts
verified_at: 13acf08
---

# What happens in a throw

The lane, the rules and the page never talk to each other directly. `src/main.ts` holds them
together.

1. **Ready.** The pointer moves the ball and draws the aim arrow. Letting go calls `throwBall` on
   `Bowling`.
2. **Rolling.** `Bowling.step` runs the physics until everything still in play has been quiet for a
   moment.
3. **Settled.** `Bowling` hands the list of standing pins to its judge, which is `Classic.judge`. That
   calls `recordThrow`, which returns a new match, a name for the throw (strike, spare, split and so
   on), and whether to set ten new pins. The page shows the name and the new score.
4. **Racking.** The fallen pins are taken away. The rest are lifted and put back where they stood, or
   ten new ones come down. The page moves on to whoever bowls next.
5. **Ready** again, or the end of the game if `whoseTurn` finds nobody left.

> ⚠️ The judge is called exactly once per throw, at the moment the pins settle. Calling it again scores
> the throw twice.

> ⚠️ A pin that was taken away is disabled, not deleted, so `pins` always has ten entries in pin order.
> Anything that loops over them has to check `isEnabled()`, or it will count or move pins that are not
> there.

## Scores

A player is a name, a color and a list of throws. Frames, totals and turns are worked out from that
list each time by `src/rules/scoring.ts`. The tenth frame needs no special list: it is the frame that
is allowed to have three throws.

> ⚠️ Ten pins standing does not mean a new rack. After a gutter ball there are ten pins up, and
> knocking them all down is a spare. `nextRack` says which it is.

The physics side of this is in [[physics-traps]].
