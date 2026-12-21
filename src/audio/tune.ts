import { createHiss, createNoise, fade, type Samples, sine } from './synth';

/** Plenty for a small tune, and half the work. */
const RATE = 22050;
const BEATS_PER_MINUTE = 104;
/** Seconds. */
const BEAT = 60 / BEATS_PER_MINUTE;
/** The second half of a beat comes a little late, which gives the tune its bounce. */
const SWING = 0.08;

/**
 * The tune, one line for each bar: notes with their length in beats, `-` for a rest. It was written
 * for this game.
 */
const MELODY = [
  'a4/.5 c5/.5 f5/1 e5/.5 f5/.5 c5/1',
  'd5/1 a4/.5 d5/.5 c5/1 a4/1',
  'bb4/.5 d5/.5 f5/1 d5/.5 bb4/.5 d5/1',
  'c5/1.5 g4/.5 c5/.5 d5/.5 e5/1',
  'a4/.5 c5/.5 f5/1 g5/.5 f5/.5 c5/1',
  'd5/1 f5/.5 d5/.5 c5/1 a4/1',
  'bb4/.5 c5/.5 d5/1 e5/.5 d5/.5 c5/1',
  'f5/2 -/2',
  'd5/1 d5/.5 f5/.5 d5/1 bb4/1',
  'e5/1 e5/.5 g5/.5 e5/1 c5/1',
  'c5/.5 e5/.5 a5/1 g5/.5 e5/.5 c5/1',
  'd5/.5 f5/.5 a5/1 f5/1 -/1',
  'bb4/.5 d5/.5 g5/1 f5/.5 d5/.5 bb4/1',
  'c5/.5 e5/.5 g5/1 e5/.5 d5/.5 c5/1',
  'a4/.5 c5/.5 f5/1 c5/1 a4/1',
  'bb4/.5 g4/.5 c5/1 -/2',
];

/** Two chords for each bar: a bass note, then what is strummed over it. */
const CHORDS: Record<string, string[]> = {
  F: ['f3', 'a3', 'c4', 'f4'],
  Dm: ['d3', 'a3', 'd4', 'f4'],
  Bb: ['bb2', 'bb3', 'd4', 'f4'],
  C: ['c3', 'g3', 'c4', 'e4'],
  Am: ['a2', 'a3', 'c4', 'e4'],
  Gm: ['g2', 'g3', 'bb3', 'd4'],
};
const HARMONY =
  'F F  Dm Dm  Bb Bb  C C  F F  Dm Dm  Bb C  F F  Bb Bb  C C  Am Am  Dm Dm  Gm Gm  C C  F F  C C';

const STEPS: Record<string, number> = { c: 0, d: 2, eb: 3, e: 4, f: 5, g: 7, a: 9, bb: 10, b: 11 };

/** The pitch of a note such as `bb4`, in hertz. */
export function pitchOf(note: string): number {
  const octave = Number(note.slice(-1));
  const step = STEPS[note.slice(0, -1)];
  if (step === undefined || Number.isNaN(octave)) throw new Error(`"${note}" is not a note`);
  return 440 * 2 ** ((step - 9) / 12 + octave - 4);
}

export const BARS = MELODY.length;

/** The melody as notes with a start and a length in beats. */
export function readMelody(): { note: string; start: number; beats: number }[] {
  return MELODY.flatMap((bar, i) => {
    let start = i * 4;
    return bar.split(' ').map((word) => {
      const [note = '', length = ''] = word.split('/');
      const beats = Number(length);
      start += beats;
      return { note, start: start - beats, beats };
    });
  });
}

/** A plucked string: noise going round in a circle as long as one wave, getting softer every time. */
function pluck(hertz: number, seconds: number, seed: number) {
  const noise = createNoise(seed);
  const string = Float32Array.from({ length: Math.round(RATE / hertz) }, noise);
  const data = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < data.length; i++) {
    const place = i % string.length;
    const now = string[place] ?? 0;
    data[i] = now * Math.min(1, (data.length - i) / 400);
    string[place] = (now + (string[(place + 1) % string.length] ?? 0)) * 0.498;
  }
  return data;
}

/** A wooden bar struck with a soft mallet. */
const mallet = (t: number, hertz: number) =>
  Math.min(1, t * 400) *
  (sine(t, hertz) * fade(t, 0.9) +
    sine(t, hertz * 4) * 0.22 * fade(t, 0.22) +
    sine(t, hertz * 9.2) * 0.05 * fade(t, 0.06));

const bass = (t: number, hertz: number) =>
  Math.min(1, t * 150) * fade(t, 1.1) * (sine(t, hertz) + 0.35 * sine(t, hertz * 2));

/** Plays the whole tune once. What rings on past the end is added to the start, so it loops. */
export function playTune(): Samples {
  const data = new Float32Array(Math.round(BARS * 4 * BEAT * RATE));
  const add = (beat: number, part: Float32Array, loudness: number) => {
    const late = beat % 1 === 0.5 ? SWING : 0;
    const start = Math.round((beat + late) * BEAT * RATE);
    for (let i = 0; i < part.length; i++) {
      const place = (start + i) % data.length;
      data[place] = (data[place] ?? 0) + (part[i] ?? 0) * loudness;
    }
  };
  const play = (seconds: number, wave: (t: number) => number) =>
    Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => wave(i / RATE));

  for (const { note, start, beats } of readMelody()) {
    if (note === '-') continue;
    const hertz = pitchOf(note);
    add(
      start,
      play(1, (t) => mallet(t, hertz)),
      0.3 + Math.min(beats, 1) * 0.08,
    );
  }

  const shaker = createHiss(3500, 9000, 5, RATE);
  const shake = play(0.09, (t) => shaker() * fade(t, 0.09));
  HARMONY.split(/\s+/).forEach((name, half) => {
    const [root = '', ...strings] = CHORDS[name] ?? [];
    const beat = half * 2;
    add(
      beat,
      play(0.8, (t) => bass(t, pitchOf(root))),
      0.3,
    );
    strings.forEach((note, i) => {
      // A strum reaches the strings one after the other.
      const at = beat + 1 + i * 0.02;
      add(at, pluck(pitchOf(note), 0.45, half * 7 + i + 1), 0.2);
      if (half % 2) add(at + 0.5 + SWING, pluck(pitchOf(note), 0.25, half * 5 + i + 1), 0.11);
    });
    for (const at of [0.5, 1, 1.5]) add(beat + at, shake, at === 1 ? 0.5 : 0.28);
  });
  return { data, rate: RATE };
}
