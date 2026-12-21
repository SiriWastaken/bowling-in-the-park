import { audio } from '../config/audio';
import { feel } from '../config/feel';
import { physics } from '../config/physics';
import type { Call } from '../rules/match';
import type { Bowling, Phase } from '../sim/bowling';
import type { Director } from '../sim/director';
import { laneEnd } from '../sim/layout';
import type { Sound } from './sound';

const share = (value: number, full: number) => Math.min(1, value / full);

/** Decides which sound goes with what happens on the lane. */
export function createCues(sound: Pick<Sound, 'play' | 'loop' | 'duck'>) {
  let wasInGutter = false;

  /** The rumble of the ball, and the clunk when it drops into a gutter. */
  function roll({ phase, ball }: Bowling, isQuiet: boolean, pitch: number) {
    const { x, y, z } = ball.translation();
    const isOnWay = phase === 'rolling' && z > laneEnd();
    const across = Math.abs(x) - physics.lane.width / 2;
    // Obstacles can throw the ball all the way out of the lane.
    const isInGrass = across > physics.gutter.width + physics.pit.wall;
    const isInGutter = isOnWay && across > 0 && !isInGrass;
    if (isInGutter && !wasInGutter) sound.play('ball-gutter', { side: Math.sign(x) * 0.5 });
    wasInGutter = isInGutter;

    const speed = share(Math.abs(ball.linvel().z), audio.fastRoll);
    const isInAir = y > physics.ball.radius + audio.hop;
    const volume =
      isOnWay && !isQuiet && !isInAir ? speed * (isInGutter ? audio.gutterRoll : 1) : 0;
    const rate = pitch * (0.75 + 0.4 * speed);
    sound.loop('ball-roll-lane', isInGrass ? 0 : volume, rate);
    sound.loop('ball-roll-grass', isInGrass ? volume : 0, rate);
  }

  return {
    /** Call once per drawn frame. */
    frame: (bowling: Bowling, director: Director, isPaused: boolean) => {
      const { impacts, isReplaying, news, pace } = director;
      const pitch = audio.slowPitch + (1 - audio.slowPitch) * pace;
      roll(bowling, isPaused || isReplaying, pitch);
      sound.duck(bowling.phase === 'rolling' || isReplaying);
      if (isPaused) return;

      for (const { deed, x } of news) sound.play(deed, { pitch, side: x });

      const { heavy, full } = feel.impact;
      const { perFrame, voices, variety } = audio.pins;
      const hardest = impacts.toSorted((a, b) => b.force - a.force).slice(0, perFrame);
      for (const { force, x } of hardest) {
        sound.play(force < heavy ? 'pin-hit-light' : 'pin-hit-heavy', {
          volume: Math.sqrt(share(force, force < heavy ? heavy : full)),
          pitch: pitch * (1 + (Math.random() * 2 - 1) * variety),
          side: x,
          voices,
        });
      }
    },

    threw: () => sound.play('ball-release'),

    result: (call: Call) => {
      if (call !== 'open') sound.play(call);
    },

    /** The lane has moved on to its next phase. */
    phase: (phase: Phase) => {
      if (phase === 'racking') {
        sound.play('pinsetter-sweep');
        sound.play('ball-return', { after: 0.5 });
      }
      if (phase === 'ready') sound.play('pinsetter-rack');
    },
  };
}
