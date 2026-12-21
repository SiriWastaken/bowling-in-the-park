import { beforeAll, expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { POSE, readPoses, Recording } from '../src/sim/recording';

beforeAll(loadPhysics);

test('plays back what happened, and the moments in between', () => {
  const bowling = new Bowling();
  const recording = new Recording();
  expect(recording.at(0)).toBeNull();
  bowling.throwBall({ x: 0, power: 0.5, angle: 0 });
  recording.start(readPoses(bowling));
  for (let i = 0; i < 100; i++) {
    bowling.step();
    recording.add(readPoses(bowling));
  }
  expect(recording.length).toBeCloseTo(100 * physics.timestep);

  const last = recording.at(recording.length);
  expect(last?.to[2]).toBeCloseTo(bowling.ball.translation().z, 5);
  expect(last?.to[POSE + 2]).toBeCloseTo(-physics.lane.length, 2);
  const between = recording.at(10.25 * physics.timestep);
  expect(between?.mix).toBeCloseTo(0.25);
  expect(between?.from).not.toEqual(between?.to);
  // Before the start and after the end it holds still.
  expect(recording.at(-1)?.from).toEqual(recording.at(0)?.from);
  expect(recording.at(99)?.to).toEqual(last?.to);
  bowling.dispose();
});
