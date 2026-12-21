import { beforeAll, expect, test } from 'vitest';
import { type Throw } from '../src/sim/ball';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { createImpacts, type Impact } from '../src/sim/impacts';

beforeAll(loadPhysics);

function listen(wanted: Throw) {
  const bowling = new Bowling();
  const impactsOf = createImpacts(bowling);
  bowling.throwBall(wanted);
  const heard: { time: number; impacts: Impact[] }[] = [];
  while (bowling.phase !== 'ready') {
    bowling.step();
    const impacts = impactsOf(bowling.phase === 'rolling');
    if (impacts.length) heard.push({ time: bowling.time, impacts });
  }
  bowling.dispose();
  return heard;
}

const hardest = (wanted: Throw) =>
  Math.max(...listen(wanted).flatMap(({ impacts }) => impacts.map(({ force }) => force)));

test('hears every pin of a strike, harder for a harder throw', () => {
  const heard = listen({ x: 0.06, power: 0.5, angle: 0 });
  expect(heard.flatMap(({ impacts }) => impacts).length).toBeGreaterThanOrEqual(10);
  expect(hardest({ x: 0, power: 1, angle: 0 })).toBeGreaterThan(
    hardest({ x: 0, power: 0, angle: 0 }) * 1.3,
  );
});

test('a gutter ball and the pinsetter are not hits', () => {
  expect(listen({ x: 0.4, power: 0.5, angle: 4 })).toEqual([]);
});
