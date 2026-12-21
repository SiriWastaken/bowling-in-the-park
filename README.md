# Bowling in the Park

Somebody gave you a bowling machine and left it in the middle of a park. You may as well bowl.

This is a free 3D bowling game that runs in a browser. One to eight people take turns on the same
screen for a full ten frames, with proper scoring. It is still early, and most
sounds are stand-ins.

![A bowling lane in a park made of colored paper](docs/art/noon.jpg)

## Run it

You need [Node](https://nodejs.org) 22.13 or newer.

```sh
npm install && npm run dev
```

Then open the address it prints. A short tutorial shows you how to bowl.

## Ways to play

| Mode       | What it is                                                    |
| ---------- | ------------------------------------------------------------- |
| Classic    | Ten frames, ten pins and nothing in the way                   |
| Bumpers    | Classic with rails over the gutters                           |
| Park Rules | Classic with the park on the lane, and more of it every frame |
| Practice   | One bowler, ten new pins for every throw and no score         |

Park Rules puts flower pots, hedges, ducks, roundabouts, mud, trampolines, fans, speed pads, crates and
fences between you and the pins. A star is worth 5 bonus points and a hoop 10. Every frame has its own
lane, the same one for everybody, and there is always a way through. Add `?seed=5` to the address, or any
other number, to get the same lanes again.

## Controls

|                 | Move and aim                                | Power              | Spin          |
| --------------- | ------------------------------------------- | ------------------ | ------------- |
| Mouse and touch | Point at a spot, then pull back sideways    | Pull back further  | Bend the pull |
| Keyboard        | A and D, then the left and right arrows     | Hold space         | Q and E       |
| Controller      | Left stick, and again while holding a throw | Hold right trigger | Right stick   |

Let go to throw. Escape pauses. A controller's buttons can be changed in the settings, which also have
a one-handed way to throw, colorblind-safe colors, less motion and three levels of graphics.

Press Replay, R or the top button of a controller to watch the last throw again. Strikes and splits play
in slow motion and are shown again by themselves, unless you turn that off in the settings. A click, a tap
or the space bar skips a replay.

Add `?dev` to the address to open a panel for tuning the physics. [docs/TUNING.md](docs/TUNING.md)
explains it.

## Use your own sounds

Put a recording in `assets/sfx` and name it in `manifest.json`. [The list of events](assets/sfx/README.md)
says what plays when.

## Scripts

| Command           | What it does                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`     | Starts the game and reloads it when you save a file                                       |
| `npm run check`   | Typecheck, lint and unit tests. Run it before every commit                                |
| `npm run build`   | Writes the finished game to `dist/`                                                       |
| `npm run preview` | Serves what `build` made                                                                  |
| `npm run smoke`   | Builds the game, opens it in a headless browser and saves a screenshot to `test-results/` |
| `npm run format`  | Fixes code style                                                                          |

The smoke test needs a browser the first time: `npx playwright install chromium --only-shell`.

## How it is organized

| Folder          | What is in it                                                       |
| --------------- | ------------------------------------------------------------------- |
| `src/rules`     | Frames, scoring and turns, as plain functions                       |
| `src/sim`       | The physics: lane, ball, pins, and deciding when a throw is over    |
| `src/obstacles` | Things that get in the way of the ball                              |
| `src/modes`     | One file per game mode                                              |
| `src/render`    | Everything Three.js draws                                           |
| `src/cosmetics` | Machine, ball and pin skins                                         |
| `src/input`     | Gamepad, keyboard, mouse and touch                                  |
| `src/audio`     | Sound                                                               |
| `src/ui`        | Menus, scoreboard and other page elements                           |
| `src/config`    | Every number you might want to tune                                 |
| `src/dev`       | The tuning panel and debug views                                    |
| `assets`        | The font, your sounds, and the license of anything that is not code |
| `tests`         | Unit tests, and the browser test in `tests/smoke`                   |
| `docs`          | How it works, starting at [the index](docs/index.md)                |

Two rules hold it together. `rules` never imports from `sim`, `render` or `ui`, and the linter
enforces that. `render` reads the state of the game and never changes it.

## License

[GPL-3.0-or-later](LICENSE). You can use, change and share the game, as long as what you share stays
under the same license. Fonts, art and sound are listed in [assets/LICENSES.md](assets/LICENSES.md).
