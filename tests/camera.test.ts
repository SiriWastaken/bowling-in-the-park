import { PerspectiveCamera } from 'three';
import { beforeAll, expect, test } from 'vitest';
import { createCameraman, laneXAt, type Shot, shotFor } from '../src/render/camera';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

/** The shots used during one throw, in order. */
function film(still: boolean): Shot[] {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0.05, power: 0.5, angle: 0 });
  const shots: Shot[] = [];
  while (bowling.phase !== 'ready') {
    const shot = shotFor(bowling, false, still);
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

test('it glides between shots, but cuts to a replay and with reduced motion', () => {
  const bowling = new Bowling();
  const travel = (isReplaying: boolean, still: boolean) => {
    const camera = new PerspectiveCamera(38, 1.5);
    const move = createCameraman(camera);
    move(bowling, false, 0, still);
    const start = camera.position.z;
    bowling.ball.setTranslation({ x: 0, y: 0.1, z: -17 }, true);
    bowling.phase = 'rolling';
    move(bowling, isReplaying, 1 / 60, still);
    const moved = start - camera.position.z;
    move(bowling, isReplaying, 100, still);
    bowling.phase = 'ready';
    return moved / (start - camera.position.z);
  };
  expect(travel(false, false)).toBeLessThan(0.2);
  expect(travel(true, false)).toBe(1);
  expect(travel(false, true)).toBe(1);
  bowling.dispose();
});

test('the middle of the screen is the middle of the lane', () => {
  Object.assign(globalThis, { innerWidth: 1000 });
  const bowling = new Bowling();
  const camera = new PerspectiveCamera(38, 1.5);
  createCameraman(camera)(bowling, false, 0, false);
  camera.updateMatrixWorld();
  expect(laneXAt(camera, 500)).toBeCloseTo(0);
  expect(laneXAt(camera, 600)).toBeGreaterThan(0.1);
  bowling.dispose();
});
