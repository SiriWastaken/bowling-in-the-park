# Your own sounds

Every sound in the game is a stand-in, worked out by `src/audio/placeholders.ts`. To replace one:

1. Put the recording in this folder. MP3, WAV, M4A and FLAC play in every current browser. OGG does
   not play in older versions of Safari.
2. Add a line to `manifest.json` with the event and the file name:

   ```json
   {
     "strike": "crowd-goes-wild.mp3",
     "pin-hit-heavy": "crash.wav"
   }
   ```

3. Add the file to `assets/LICENSES.md`.

The change shows up with the next `npm run build`, or right away in `npm run dev`. No code has to
change. A mistake never leaves the game silent: the stand-in plays and the browser console says what is
wrong.

| Event             | When it plays                                                          |
| ----------------- | ---------------------------------------------------------------------- |
| `ball-release`    | The ball leaves the hand                                               |
| `ball-roll-lane`  | All the time the ball rolls, louder and higher when it is fast. A loop |
| `ball-roll-grass` | Not used yet, since the ball cannot reach the grass. A loop            |
| `ball-gutter`     | The ball drops into a gutter                                           |
| `pin-hit-light`   | A pin is knocked. Many can play at once, so keep it short              |
| `pin-hit-heavy`   | A pin is hit hard. The same goes for this one                          |
| `strike`          | The result is a strike                                                 |
| `spare`           | The result is a spare                                                  |
| `split`           | The result is a split                                                  |
| `miss`            | The ball hit nothing                                                   |
| `pinsetter-sweep` | The pinsetter starts                                                   |
| `ball-return`     | Half a second after that                                               |
| `pinsetter-rack`  | The pins are set down                                                  |
| `ui-click`        | Something in a menu is pressed                                         |
| `ui-back`         | A menu is closed                                                       |
| `ambience-park`   | All the time. A loop                                                   |
| `music-loop`      | All the time, quieter while a ball is on its way. A loop               |

A loop starts over the moment it ends, so its end has to run into its start. MP3 can add a
short silence there, so WAV is safer for loops.
