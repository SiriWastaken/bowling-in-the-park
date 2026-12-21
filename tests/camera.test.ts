import { PerspectiveCamera } from 'three';
import { beforeAll, expect, test } from 'vitest';
import { type Action, createCameraman, laneXAt, type Shot, shotFor } from '../src/render/camera';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const waiting: Action = { phase: 'ready', ballZ: 0.4, replay: null };

/** The shots used during one throw, in order. */
function film(still: boolean): Shot[] {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0.05, power: 0.5, angle: 0 });
  const shots: Shot[] = [];
  while (bowling.phase !== 'ready') {
    const shot = shotFor(
      { phase: bowling.phase, ballZ: bowling.ball.translation().z, replay: null },
      still,
    );
    if (shot !== shots.at(-1)) shots.push(shot);
    bowling.step();
  }
  bowling.dispose();
  return shots;
}

test('the camera follows the ball, watches the pins and comes back', () => {
  expect(film(false)).toEqual(['follow', 'deck', 'aim']);
  expect(film(true)).toEqual(['aim', 'deck', 'aim']);
});

test('a replay rides along and never leaves early for the pins', () => {
  const ride = { ...waiting, ballZ: -17, replay: 'ride' } as const;
  expect(shotFor(ride, false)).toBe('follow');
  expect(shotFor(ride, true)).toBe('deck');
  expect(shotFor({ ...ride, replay: 'pins' }, false)).toBe('replay');
});

test('it glides between shots, but cuts to a replay and with reduced motion', () => {
  const travel = (replay: Action['replay'], still: boolean) => {
    const camera = new PerspectiveCamera(38, 1.5);
    const move = createCameraman(camera);
    move(waiting, [], 0, still);
    const start = camera.position.z;
    const next: Action = { phase: 'rolling', ballZ: -17, replay };
    move(next, [], 1 / 60, still);
    const moved = start - camera.position.z;
    move(next, [], 100, still);
    return moved / (start - camera.position.z);
  };
  expect(travel(null, false)).toBeLessThan(0.2);
  expect(travel('pins', false)).toBe(1);
  expect(travel('ride', false)).toBe(1);
  expect(travel(null, true)).toBe(1);
});

test('a hard hit shakes it for a moment, but never with reduced motion or while aiming', () => {
  const hit = [{ force: 9, x: 0 }];
  const shake = (phase: 'rolling' | 'ready', still: boolean) => {
    const camera = new PerspectiveCamera(38, 1.5);
    const move = createCameraman(camera);
    const xs = Array.from({ length: 60 }, (_, i) => {
      move({ ...waiting, phase }, i === 0 ? hit : [], 1 / 60, still);
      return Math.abs(camera.position.x);
    });
    return { most: Math.max(...xs), end: xs.at(-1) };
  };
  expect(shake('rolling', false).most).toBeGreaterThan(0.01);
  expect(shake('rolling', false).end).toBe(0);
  expect(shake('rolling', true).most).toBe(0);
  expect(shake('ready', false).most).toBe(0);
});

test('the middle of the screen is the middle of the lane', () => {
  Object.assign(globalThis, { innerWidth: 1000 });
  const camera = new PerspectiveCamera(38, 1.5);
  createCameraman(camera)(waiting, [], 0, false);
  camera.updateMatrixWorld();
  expect(laneXAt(camera, 500)).toBeCloseTo(0);
  expect(laneXAt(camera, 600)).toBeGreaterThan(0.1);
});
