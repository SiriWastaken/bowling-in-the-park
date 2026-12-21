# Bowling in the Park

Somebody gave you a bowling machine and left it in the middle of a park. You may as well bowl.

This is a free 3D bowling game that runs in a browser. One to eight people take turns on the same
screen for a full ten frames, with proper scoring. It is still early: there is no sound yet, and the
look will change.

## Run it

You need [Node](https://nodejs.org) 22.13 or newer.

```sh
npm install && npm run dev
```

Then open the address it prints. Move the mouse to line up, drag back to aim and build power, and let
go to throw. Dragging works with a finger too.

Add `?dev` to the address to open a panel for tuning the physics. [docs/TUNING.md](docs/TUNING.md)
explains it.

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

| Folder          | What is in it                                                    |
| --------------- | ---------------------------------------------------------------- |
| `src/rules`     | Frames, scoring and turns, as plain functions                    |
| `src/sim`       | The physics: lane, ball, pins, and deciding when a throw is over |
| `src/obstacles` | Things that get in the way of the ball                           |
| `src/modes`     | One file per game mode                                           |
| `src/render`    | Everything Three.js draws                                        |
| `src/cosmetics` | Machine, ball and pin skins                                      |
| `src/input`     | Gamepad, keyboard, mouse and touch                               |
| `src/audio`     | Sound                                                            |
| `src/ui`        | Menus, scoreboard and other page elements                        |
| `src/config`    | Every number you might want to tune                              |
| `src/dev`       | The tuning panel and debug views                                 |
| `assets`        | The font, and the license of anything that is not code           |
| `tests`         | Unit tests, and the browser test in `tests/smoke`                |
| `docs`          | Decisions, tuning notes and art                                  |

Two rules hold it together. `rules` never imports from `sim`, `render` or `ui`, and the linter
enforces that. `render` reads the state of the game and never changes it.

## License

[GPL-3.0-or-later](LICENSE). You can use, change and share the game, as long as what you share stays
under the same license. Fonts, art and sound are listed in [assets/LICENSES.md](assets/LICENSES.md).
