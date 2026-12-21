/** A sound as plain numbers between -1 and 1. */
export interface Samples {
  data: Float32Array<ArrayBuffer>;
  /** Numbers per second. */
  rate: number;
}

/** Works out a sound from the loudness at each moment, in seconds. */
export function draw(seconds: number, wave: (t: number) => number, rate = 44100): Samples {
  const data = new Float32Array(Math.round(seconds * rate));
  for (let i = 0; i < data.length; i++) data[i] = wave(i / rate);
  return { data, rate };
}

/** Random numbers that are the same every time, so a sound never changes between visits. */
export function createNoise(seed = 1) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return state / 2 ** 31;
  };
}

/** Keeps what is below a pitch and softens what is above. Two of these make a band. */
export function createLowPass(hertz: number, rate = 44100) {
  const share = 1 - Math.exp((-2 * Math.PI * hertz) / rate);
  let level = 0;
  return (x: number) => (level += (x - level) * share);
}

/** Noise with only the pitches between two limits. */
export function createHiss(low: number, high: number, seed = 1, rate = 44100) {
  const noise = createNoise(seed);
  const top = createLowPass(high, rate);
  const bottom = createLowPass(low, rate);
  return () => {
    const x = top(noise());
    return x - bottom(x);
  };
}

/** Fades from 1 to almost nothing in this many seconds, the way things that are struck do. */
export const fade = (t: number, seconds: number) => (t < 0 ? 0 : Math.exp((-5 * t) / seconds));

export const sine = (t: number, hertz: number) => Math.sin(2 * Math.PI * hertz * t);

/** Something hard being knocked: a few pitches that fade at their own speed. */
export const knock = (t: number, partials: [hertz: number, loudness: number, seconds: number][]) =>
  partials.reduce(
    (sum, [hertz, loudness, seconds]) => sum + sine(t, hertz) * loudness * fade(t, seconds),
    0,
  );

/** Makes the loudest moment this loud. */
export function level({ data, rate }: Samples, peak: number): Samples {
  const loudest = data.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
  return { data: data.map((x) => (loudest ? (x / loudest) * peak : 0)), rate };
}

/** Joins the end of a steady sound to its start, so it can go round without a click. */
export function loopable({ data, rate }: Samples, overlap: number): Samples {
  const tail = Math.round(overlap * rate);
  const loop = data.slice(0, data.length - tail);
  for (let i = 0; i < tail; i++) {
    const share = i / tail;
    // Two different stretches of noise keep the same loudness when they are mixed like this.
    const start = (data[i] ?? 0) * Math.sqrt(share);
    loop[i] = start + (data[loop.length + i] ?? 0) * Math.sqrt(1 - share);
  }
  return { data: loop, rate };
}
