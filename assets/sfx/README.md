# Your own sounds

The pins are recordings of real wood. Every other sound is a stand-in, worked out by
`src/audio/placeholders.ts`. To replace any of them:

1. Put the recording in this folder. WAV and MP3 are the safe choices. OGG and FLAC work too, but not in
   every browser.
2. Add a line to `manifest.json` with the event and the file name:

   ```json
   {
     "strike": "crowd-goes-wild.mp3",
     "pin-hit-heavy": "crash.wav"
   }
   ```

   Give a list to use several takes of the same sound. One is picked at random each time, so it never
   sounds like a machine: `"pin-hit-light": ["tap-1.wav", "tap-2.wav"]`. For a loop only the first counts.

3. Add the file to `assets/LICENSES.md`.

The change shows up with the next `npm run build`, or after reloading the page in `npm run dev`. No code has to
change. Cut the silence off the start, or the sound comes late. A mistake never leaves the game silent: the stand-in plays and the browser console says what is
wrong.

| Event             | When it plays                                                          |
| ----------------- | ---------------------------------------------------------------------- |
| `ball-release`    | The ball leaves the hand                                               |
| `ball-roll-lane`  | All the time the ball rolls, louder and higher when it is fast. A loop |
| `ball-roll-grass` | The same when something threw the ball off the lane. A loop            |
| `ball-gutter`     | The ball drops into a gutter                                           |
| `pin-hit-light`   | A pin is knocked. Many can play at once, so keep it short              |
| `pin-hit-heavy`   | A pin is hit hard. The same goes for this one                          |
| `strike`          | The result is a strike                                                 |
| `spare`           | The result is a spare                                                  |
| `split`           | The result is a split                                                  |
| `miss`            | The ball hit nothing                                                   |
| `bump`            | The ball runs into something that does not break                       |
| `quack`           | The ball runs into the duck                                            |
| `smash`           | A crate or a fence breaks                                              |
| `squelch`         | The ball rolls into mud                                                |
| `boing`           | The ball lands on a trampoline                                         |
| `boost`           | The ball rolls onto a speed pad                                        |
| `gust`            | The ball rolls into the wind of a fan                                  |
| `bonus`           | The ball picks up a star or goes through a hoop                        |
| `pinsetter-sweep` | The pinsetter starts                                                   |
| `ball-return`     | Half a second after that                                               |
| `pinsetter-rack`  | The pins are set down                                                  |
| `ui-click`        | Something in a menu is pressed                                         |
| `ui-back`         | A menu is closed                                                       |
| `ambience-park`   | All the time. A loop                                                   |
| `music-loop`      | All the time, quieter while a ball is on its way. A loop               |

A loop starts over the moment it ends, so its end has to run into its start. MP3 can add a
short silence there, so WAV is safer for loops.
