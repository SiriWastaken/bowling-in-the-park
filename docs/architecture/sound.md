---
title: Sound
type: architecture
created: 2026-12-20
updated: 2026-12-21
sources:
  - code: src/audio/sound.ts
  - code: src/audio/cues.ts
  - code: src/audio/events.ts
  - code: src/audio/manifest.ts
  - code: src/audio/placeholders.ts
  - code: src/audio/synth.ts
  - code: src/audio/tune.ts
  - code: src/audio/worker.ts
  - code: src/config/audio.ts
  - code: src/ui/clicks.ts
  - code: tests/smoke/sound.spec.ts
verified_at: e11fabd
---

# Sound

To replace a sound with a recording, see [assets/sfx/README.md](../../assets/sfx/README.md). This page is
about the code.

- `src/audio/cues.ts` watches the lane and asks for sounds by name.
- `src/audio/sound.ts` plays them. It loads the recordings named in `assets/sfx/manifest.json`, and `src/audio/worker.ts` makes a
  stand-in for everything else.
- `src/audio/placeholders.ts` has a recipe for each stand-in and `src/audio/tune.ts` has the music. They are plain functions
  that return numbers, so unit tests can check that nothing is silent, too loud or clicks when it loops.

A name can have several takes, and `play` picks one at random. What an obstacle does has the same name in
`src/sim/obstacles.ts` and in the list of sounds, so a new one goes into
`src/audio/events.ts` and needs a recipe in `src/audio/placeholders.ts`.

> ⚠️ Pick recordings of knocks by where their energy is. In a real strike nine tenths of it is between 500
> and 2000 Hz, and anything with much below 200 Hz sounds like a door.

> ⚠️ Browsers keep a page silent until the player presses something. `wake` has to be called from a real
> click, tap or key. A controller button counts in some browsers and not in others, so there is a note
> on the screen for when it does not.

> ⚠️ The build only ships files that the code imports. `import.meta.glob` in `src/audio/sound.ts` is what finds the
> recordings. Fetching them by path would work with `npm run dev` and fail in the finished game.

> ⚠️ `DynamicsCompressorNode` makes everything louder again after pressing it down, so a crash went up to
> 1.5 and distorted. The curve behind it keeps the sum under 1.

> ⚠️ Changing the pitch inside `sin(2πft)` over time gives twice the slide you asked for. Count the waves
> so far instead, as `pop` and `horn` do.

> ⚠️ Sound runs on real time even when a browser test has taken over the page's clock. A test that
> measures loudness has to wait for real. Playwright's own scripts also count as the player pressing
> something, so a silent browser has to be imitated.
