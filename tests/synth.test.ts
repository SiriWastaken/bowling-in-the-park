import { expect, test } from 'vitest';
import { createHiss, draw, level, loopable, sine } from '../src/audio/synth';

test('levels a sound to its loudest moment, and leaves silence alone', () => {
  const quiet = draw(0.1, (t) => sine(t, 200) * 0.01);
  expect(Math.max(...level(quiet, 0.5).data)).toBeCloseTo(0.5);
  expect(
    Math.max(
      ...level(
        draw(0.1, () => 0),
        0.5,
      ).data,
    ),
  ).toBe(0);
});

test('a loop ends where it starts', () => {
  const hiss = createHiss(20, 400);
  const { data } = loopable(draw(1, hiss), 0.2);
  expect(data).toHaveLength(0.8 * 44100);
  const steps = data.slice(1).map((x, i) => Math.abs(x - (data[i] ?? 0)));
  const biggest = steps.reduce((most, step) => Math.max(most, step), 0);
  expect(Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0))).toBeLessThanOrEqual(biggest);
});

test('noise is the same every time', () => {
  expect(draw(0.01, createHiss(100, 900, 3)).data).toEqual(
    draw(0.01, createHiss(100, 900, 3)).data,
  );
});
