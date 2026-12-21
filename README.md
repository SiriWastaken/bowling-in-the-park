# Bowling in the Park

Somebody gave you a bowling machine and left it in the middle of a park. You may as well bowl.

This is a free 3D bowling game that runs in a browser. It is early: there is a scene to look at and
not much else yet.

## Run it

You need [Node](https://nodejs.org) 22.13 or newer.

```sh
npm install && npm run dev
```

Then open the address it prints.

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
