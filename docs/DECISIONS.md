# Decisions

Why the project is the way it is. Newest entries go at the bottom of each section.

## Dependencies

Every package needs a reason to be here and a license that works with the GPL.

| Package                                     | License    | Why                                                                                       |
| ------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `typescript` 6.0                            | Apache-2.0 | Strict types. Held at 6.0 because `typescript-eslint` does not support 7 yet.             |
| `eslint`, `@eslint/js`, `typescript-eslint` | MIT        | Lint rules, including the one that keeps the scoring code away from graphics and physics. |
| `prettier`                                  | MIT        | One code style, no arguments about it.                                                    |
| `vite`                                      | MIT        | Dev server and production build.                                                          |
| `vitest`                                    | MIT        | Unit tests that share the Vite setup.                                                     |
| `three`, `@types/three`                     | MIT        | 3D rendering.                                                                             |
| `@playwright/test`                          | Apache-2.0 | Loads the built page in a real browser and takes a screenshot.                            |

## Code

- **The simulation knows nothing about drawing.** `src/sim` runs in plain Node, so tests can throw a
  ball without a browser.
- **`npm run check` runs its three parts at once.** `scripts/check.mjs` exists only for that. It
  keeps the wait before each commit to about a second.
  | `@dimforge/rapier3d-compat` | Apache-2.0 | Physics. This build carries its WebAssembly inside the JavaScript, so nothing extra is fetched. |
