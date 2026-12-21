import { expect, test } from 'vitest';
import { BARS, pitchOf, playTune, readMelody } from '../src/audio/tune';

test('notes have the right pitch', () => {
  expect(pitchOf('a4')).toBeCloseTo(440);
  expect(pitchOf('c5')).toBeCloseTo(523.25, 1);
  expect(pitchOf('bb1')).toBeCloseTo(58.27, 1);
  expect(() => pitchOf('h2')).toThrow();
});

test('every bar has four beats', () => {
  const bars = Array<number>(BARS).fill(0);
  for (const { start, beats } of readMelody()) {
    bars[Math.floor(start / 4)] = (bars[Math.floor(start / 4)] ?? 0) + beats;
  }
  expect(bars).toEqual(Array(BARS).fill(4));
});

test('it plays for a while and goes round without a click', () => {
  const { data, rate } = playTune();
  expect(data.length / rate).toBeGreaterThan(30);
  const jump = Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0));
  expect(jump).toBeLessThan(0.05);
});
