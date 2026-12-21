import type { SoundEvent } from './events';
import {
  createHiss,
  createLowPass,
  createNoise,
  draw,
  fade,
  knock,
  level,
  loopable,
  type Samples,
  sine,
} from './synth';
import { pitchOf, playTune } from './tune';

/** A bright bar with a bit of ring, for good news. */
const chime = (t: number, hertz: number, seconds: number) =>
  t < 0
    ? 0
    : Math.min(1, t * 500) *
      knock(t, [
        [hertz, 1, seconds],
        [hertz * 2, 0.35, seconds * 0.6],
        [hertz * 4.02, 0.2, seconds * 0.25],
      ]);

/** Notes one after the other, each with a start in seconds. */
const chimes = (t: number, notes: [note: string, start: number, seconds: number][]) =>
  notes.reduce((sum, [note, start, seconds]) => sum + chime(t - start, pitchOf(note), seconds), 0);

/** A soft horn that slides from one pitch to another. */
function horn(from: string, to: string, start: number, seconds: number) {
  const [low, high] = [pitchOf(from), pitchOf(to)];
  let phase = 0;
  let before = 0;
  return (t: number) => {
    const at = t - start;
    const step = t - before;
    before = t;
    if (at < 0 || at > seconds) return 0;
    const wobble = 1 + 0.012 * sine(at, 5.5) * Math.min(1, at * 4);
    phase += step * low * (high / low) ** (at / seconds) * wobble;
    const tone = [1, 0.55, 0.4, 0.2, 0.1].reduce((sum, x, i) => sum + x * sine(phase, i + 1), 0);
    return tone * Math.min(1, at * 30, (seconds - at) * 14);
  };
}

/** Maple hitting maple. Lighter knocks are higher and shorter. */
function pin(size: number, seed: number): Samples {
  const crack = createHiss(1500, 7000, seed);
  return draw(0.42, (t) => {
    const wood = knock(t, [
      [610 / size, 0.8, 0.13 * size],
      [1330 / size, 0.7, 0.1 * size],
      [2480 / size, 0.45, 0.06],
      [4120 / size, 0.2, 0.035],
      [150, (size - 0.7) * 1.6, 0.2],
    ]);
    return Math.min(1, t * 3000) * (wood + crack() * 2.2 * fade(t, 0.03));
  });
}

/** A few whistled notes from a bird that is not in a hurry. */
function createBird(start: number, hertz: number, notes: number) {
  let phase = 0;
  let before = 0;
  return (t: number) => {
    const at = t - start;
    const step = t - before;
    before = t;
    if (at < 0 || at > notes * 0.16) return 0;
    const share = (at % 0.16) / 0.11;
    phase += step * hertz * (1.12 - 0.22 * share + 0.05 * Math.sin(at * 90));
    return share > 1 ? 0 : Math.sin(2 * Math.PI * phase) * Math.sin(Math.PI * share) ** 2;
  };
}

/** Stand-ins for recordings, and how loud each one is next to the others, 0 to 1. */
const RECIPES: Record<SoundEvent, [loudness: number, make: () => Samples]> = {
  'ball-release': [
    0.6,
    () => {
      const rub = createHiss(80, 700, 2);
      return draw(0.5, (t) => {
        const drop = sine(t, 62 + 55 * fade(t, 0.12)) * fade(t, 0.38);
        return Math.min(1, t * 400) * (drop + rub() * 0.9 * fade(t, 0.3));
      });
    },
  ],
  'ball-roll-lane': [
    0.5,
    () => {
      const rumble = createHiss(45, 210, 3);
      const wood = createHiss(300, 900, 4);
      // The holes come round a few times a second, and that is what makes it sound like rolling.
      return loopable(
        draw(3.5, (t) => rumble() * (1 + 0.35 * sine(t, 4)) + wood() * 0.12 * (1 + sine(t, 8))),
        0.5,
      );
    },
  ],
  'ball-roll-grass': [
    0.4,
    () => {
      const blades = createHiss(900, 4200, 6);
      const soil = createHiss(50, 160, 7);
      return loopable(
        draw(3.5, (t) => blades() * (0.7 + 0.3 * sine(t, 6)) + soil() * 1.4),
        0.5,
      );
    },
  ],
  'ball-gutter': [
    0.7,
    () => {
      const rumble = createHiss(60, 330, 8);
      return draw(1.3, (t) => {
        const clunk = knock(t, [
          [118, 1, 0.5],
          [247, 0.6, 0.35],
          [522, 0.25, 0.15],
        ]);
        const bounce = knock(t - 0.21, [
          [118, 0.4, 0.3],
          [247, 0.3, 0.2],
        ]);
        return clunk + bounce + rumble() * 1.6 * fade(t, 1.3);
      });
    },
  ],
  'pin-hit-light': [0.5, () => pin(0.8, 9)],
  'pin-hit-heavy': [0.85, () => pin(1.25, 10)],
  strike: [
    0.6,
    () =>
      draw(2, (t) =>
        chimes(t, [
          ['f4', 0, 0.5],
          ['a4', 0.09, 0.5],
          ['c5', 0.18, 0.5],
          ['f5', 0.27, 0.6],
          ['f5', 0.48, 1.4],
          ['a5', 0.48, 1.4],
          ['c6', 0.48, 1.5],
          ['f6', 0.6, 1.2],
        ]),
      ),
  ],
  spare: [
    0.5,
    () =>
      draw(1.3, (t) =>
        chimes(t, [
          ['c5', 0, 0.4],
          ['f5', 0.13, 0.9],
          ['a5', 0.13, 0.9],
        ]),
      ),
  ],
  split: [
    0.28,
    () => {
      const uh = horn('d4', 'd4', 0, 0.24);
      const oh = horn('bb3', 'a3', 0.34, 0.55);
      return draw(0.95, (t) => uh(t) + oh(t));
    },
  ],
  miss: [
    0.25,
    () => {
      const slides = [horn('f4', 'e4', 0, 0.26), horn('e4', 'eb4', 0.3, 0.26)];
      slides.push(horn('d4', 'a3', 0.6, 0.75));
      return draw(1.4, (t) => slides.reduce((sum, slide) => sum + slide(t), 0));
    },
  ],
  bump: [
    0.6,
    () => {
      const rub = createHiss(200, 1400, 21);
      return draw(0.3, (t) => {
        const thud = knock(t, [
          [105, 1, 0.25],
          [230, 0.6, 0.16],
          [410, 0.3, 0.08],
        ]);
        return Math.min(1, t * 1500) * (thud + rub() * 1.5 * fade(t, 0.06));
      });
    },
  ],
  quack: [
    0.4,
    () => {
      // Two short honks through a nose, and the second is lower.
      const nose = createLowPass(2600);
      const quacks = [horn('g4', 'd4', 0, 0.15), horn('e4', 'b3', 0.19, 0.17)];
      return draw(0.4, (t) => {
        const throat = quacks.reduce((sum, quack) => sum + quack(t), 0);
        return nose(Math.tanh(throat * 4) * (0.65 + 0.35 * sine(t, 1150))) * fade(t, 1.4);
      });
    },
  ],
  smash: [
    0.75,
    () => {
      const noise = createNoise(22);
      const crack = createHiss(500, 5200, 23);
      // One big crack, and then the planks come down.
      const planks = Array.from({ length: 6 }, (_, i) => ({
        start: i === 0 ? 0 : 0.05 + i * 0.075 + noise() * 0.02,
        pitch: 1 + noise() * 0.35,
        loud: i === 0 ? 1.3 : 0.55 - i * 0.06,
      }));
      return draw(0.85, (t) => {
        const wood = planks.reduce((sum, { start, pitch, loud }) => {
          const at = t - start;
          if (at < 0) return sum;
          const tap = knock(at, [
            [280 * pitch, 1, 0.12],
            [720 * pitch, 0.7, 0.08],
            [1610 * pitch, 0.4, 0.05],
          ]);
          return sum + loud * Math.min(1, at * 2500) * tap;
        }, 0);
        return wood + Math.min(1, t * 2500) * crack() * 3 * fade(t, 0.16);
      });
    },
  ],
  squelch: [
    0.5,
    () => {
      const wet = createHiss(150, 1100, 24);
      return draw(0.55, (t) => {
        const bubbles = Math.max(0, sine(t, 11 + 14 * t)) ** 2;
        const suck = sine(t, 95 + 120 * t) * 0.7;
        return Math.min(1, t * 60) * (wet() * 2.4 * bubbles + suck * bubbles) * fade(t, 0.75);
      });
    },
  ],
  boing: [
    0.55,
    () => {
      let phase = 0;
      let before = 0;
      return draw(0.75, (t) => {
        // A spring that wobbles up and down around a rising note.
        phase += (t - before) * (165 + 150 * t + 55 * sine(t, 13) * fade(t, 1.2));
        before = t;
        const spring = sine(phase, 1) + 0.5 * sine(phase, 2) + 0.25 * sine(phase, 3);
        return Math.min(1, t * 300) * spring * fade(t, 0.75);
      });
    },
  ],
  boost: [
    0.4,
    () => {
      const air = createHiss(500, 3800, 25);
      let phase = 0;
      let before = 0;
      return draw(0.6, (t) => {
        phase += (t - before) * 240 * 4 ** (t / 0.5);
        before = t;
        const swell = Math.sin((Math.PI * t) / 0.6) ** 2;
        return swell * (sine(phase, 1) * 0.6 + sine(phase, 2) * 0.2 + air() * 1.2);
      });
    },
  ],
  gust: [
    0.45,
    () => {
      const air = createHiss(200, 1500, 26);
      const leaves = createHiss(2500, 6000, 27);
      return draw(1.2, (t) => {
        const swell = Math.sin(Math.PI * (t / 1.2) ** 0.7) ** 2;
        return swell * (air() + leaves() * 0.35 * swell);
      });
    },
  ],
  bonus: [
    0.5,
    () =>
      draw(0.9, (t) =>
        chimes(t, [
          ['c6', 0, 0.25],
          ['f6', 0.07, 0.3],
          ['a6', 0.14, 0.7],
        ]),
      ),
  ],
  'pinsetter-sweep': [
    0.4,
    () => {
      const air = createHiss(300, 2200, 11);
      const soften = createLowPass(700);
      return draw(0.9, (t) => {
        const swing = Math.sin((Math.PI * t) / 0.9) ** 2;
        const motor = soften(((t * 74) % 1) - 0.5);
        return swing * (air() * 1.5 + motor * 0.7);
      });
    },
  ],
  'pinsetter-rack': [
    0.55,
    () => {
      const noise = createNoise(12);
      const taps = Array.from({ length: 7 }, (_, i) => [0.012 * i, 1 + noise() * 0.12] as const);
      return draw(0.4, (t) =>
        taps.reduce(
          (sum, [start, pitch]) =>
            sum +
            knock(t - start, [
              [430 * pitch, 0.5, 0.1],
              [1020 * pitch, 0.3, 0.06],
              [135, 0.35, 0.16],
            ]),
          0,
        ),
      );
    },
  ],
  'ball-return': [
    0.45,
    () => {
      const rumble = createHiss(50, 260, 13);
      return draw(1.1, (t) => {
        const roll = rumble() * 3 * Math.min(1, t * 2) * Math.min(1, Math.max(0, 0.85 - t) * 12);
        const stop = knock(t - 0.85, [
          [170, 1, 0.2],
          [390, 0.5, 0.12],
        ]);
        return roll + stop;
      });
    },
  ],
  'ui-click': [0.35, () => draw(0.09, (t) => Math.min(1, t * 900) * pop(t, 620, 980))],
  'ui-back': [0.35, () => draw(0.11, (t) => Math.min(1, t * 900) * pop(t, 640, 330))],
  'ambience-park': [
    0.35,
    () => {
      const wind = createHiss(120, 520, 14);
      const leaves = createHiss(1800, 5200, 15);
      const birds = [
        createBird(1.1, 3100, 4),
        createBird(2.3, 3100, 3),
        createBird(5.4, 2350, 2),
        createBird(6.1, 2350, 2),
        createBird(9.2, 3700, 6),
        createBird(12.7, 2900, 3),
      ];
      return loopable(
        draw(17, (t) => {
          const gust = 0.6 + 0.4 * sine(t, 1 / 7.5) * sine(t, 1 / 5);
          const air = wind() * gust + leaves() * 0.16 * gust ** 2;
          return air + birds.reduce((sum, bird) => sum + bird(t), 0) * 0.13;
        }),
        2,
      );
    },
  ],
  'music-loop': [0.5, playTune],
};

/** A little bubble. Up means yes and down means back. */
function pop(t: number, from: number, to: number) {
  // Counts the waves so far. Changing the pitch directly would overshoot it by as much again.
  const sliding = Math.min(t, 0.06);
  const waves = to * t + (from - to) * (sliding - sliding ** 2 / 0.12);
  return sine(waves, 1) * fade(t, 0.09);
}

/** Makes the stand-in for a sound that has no recording. */
export function makePlaceholder(event: SoundEvent): Samples {
  const [loudness, make] = RECIPES[event];
  return level(make(), loudness);
}
