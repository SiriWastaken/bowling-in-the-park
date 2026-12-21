---
title: Input and menus
type: architecture
created: 2026-12-20
updated: 2026-12-21
sources:
  - code: src/main.ts
  - code: src/settings.ts
  - code: src/input/thrower.ts
  - code: src/input/launch.ts
  - code: src/input/pointer.ts
  - code: src/input/pull.ts
  - code: src/input/keyboard.ts
  - code: src/input/gamepad.ts
  - code: src/input/pads.ts
  - code: src/ui/navigate.ts
  - code: src/ui/controller.ts
  - code: src/ui/dialog.ts
  - code: src/modes/tutorial.ts
  - code: tests/smoke/start.ts
verified_at: 3d8a20e
---

# Input and menus

Every device ends up as the same `Throw`. `src/input/thrower.ts` keeps the throw being lined up and
listens to whichever device was touched last.

- A mouse or finger gives a whole pull at once. `readPull` turns its length into power, its sideways
  part into aim and its bend into spin.
- Keys and controllers give `Controls`: what is being asked for right now. `stepLaunch` moves the throw
  a little every frame, and `stepOneHanded` does the same one thing at a time.

> ⚠️ A pull that ends while the ball is rolling must be thrown away, which is what `ignore()` is for.
> Otherwise it is kept and goes off by itself on the next turn.

> ⚠️ A new launch starts with the button counted as held. A button still down from the last throw, or
> from choosing something in a menu, then has to be let go before it can charge.

> ⚠️ Anything that takes the keys away has to reset the launch. To the code, a key that vanishes looks
> just like one that was let go, and that throws the ball. Pausing does this.

## Menus

Screens are sections with the class `screen`, and panels are `dialog` elements. `openMenu` returns the
one on top, and the game only listens for throws when there is none.

> ⚠️ `openMenu` takes the last open one in the page, so the order in `index.html` matters. Settings can
> open over the pause panel and has to come after it.

> ⚠️ Closing a menu gives the focus to the canvas. Otherwise the space bar presses the button that was
> clicked last.

> ⚠️ On the setup screen the mode that is on is marked with `aria-pressed`, which is also what colors the
> button. A test or a controller can read it there.

## Settings

`openSettings` loads and saves them, and `watch` calls back at once and after every change.

> ⚠️ `watch` is called for a change to any setting, many times a second while a slider moves. Do slow
> work only when the value you need has changed, as `setQuality` does.

## Controllers in menus

> ⚠️ A controller can only reach buttons inside a screen or a panel. Anything on its own over the game,
> such as the button that skips the tutorial, needs a twin in the pause panel.

> ⚠️ Saved buttons from before the replay button existed are complete to an old version of the game.
> `addReplay` gives them one. Another new button needs the same, or those players lose their setup.

## Browser tests

> ⚠️ Nearly all the time in a browser test goes to drawing on the CPU. `skipDrawing` turns that off and
> takes over the clock, which brings a whole game from minutes to seconds.

> ⚠️ Wait for the Play button to have the focus before touching anything. The physics loads first, and
> input before that is lost.

What happens after the throw is in [[a-throw]].
