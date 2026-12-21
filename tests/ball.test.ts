import { beforeAll, expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const { radius } = physics.ball;

/** Rolls a ball to just before the head pin and watches it on the way. */
function rollToPins(power: number) {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0, power, angle: 0 });
  let hop = 0;
  while (bowling.ball.translation().z > 0.3 - physics.lane.length) {
    bowling.step();
    hop = Math.max(hop, bowling.ball.translation().y - radius);
  }
  return { hop, speed: -bowling.ball.linvel().z, spin: -bowling.ball.angvel().x * radius };
}

test('the ball stays on the lane all the way down', () => {
  for (const power of [0, 0.5, 1]) expect(rollToPins(power).hop).toBeLessThan(0.002);
});
