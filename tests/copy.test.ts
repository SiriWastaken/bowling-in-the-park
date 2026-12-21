import { beforeAll, expect, test } from 'vitest';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const throws = [
  { x: 0.06, power: 0.5, angle: 0, spin: 0 },
  { x: -0.2, power: 0.55, angle: -1.6, spin: 1 },
  { x: 0.3, power: 1, angle: -0.8, spin: -0.4 },
  { x: 0, power: 0, angle: 2.5, spin: 0 },
];

/** Everything about where things ended up, to the last digit. */
const ending = ({ ball, pins }: Bowling) =>
  [ball, ...pins].map((body) => [body.translation(), body.rotation(), body.isEnabled()]);

test('a copy made mid-throw ends exactly like the original, second balls included', () => {
  let count = 0;
  // Keeps the pins that are left every other time.
  const bowling = new Bowling({ judge: () => count++ % 2 === 1 });
  for (const wanted of throws) {
    bowling.throwBall(wanted);
    const copy = bowling.copy();
    const judged = count;
    while (copy.phase === 'rolling') copy.step();
    expect(count).toBe(judged);
    expect(bowling.phase).toBe('rolling');
    while (bowling.phase === 'rolling') bowling.step();
    expect(ending(bowling)).toEqual(ending(copy));
    copy.dispose();
    while (bowling.phase !== 'ready') bowling.step();
  }
  bowling.dispose();
});
