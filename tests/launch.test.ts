import { expect, test } from 'vitest';
import { gameplay } from '../src/config/gameplay';
import { physics } from '../src/config/physics';
import {
  type Controls,
  idle,
  newLaunch,
  newOneHanded,
  stepLaunch,
  stepOneHanded,
} from '../src/input/launch';

/** Holds the controls for a while, in small steps, and says what came of it. */
function hold(launch: ReturnType<typeof newLaunch>, controls: Partial<Controls>, seconds: number) {
  let thrown = false;
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    const next = stepLaunch(launch, { ...idle, ...controls }, 0.05);
    launch = next.launch;
    thrown ||= next.thrown;
  }
  return { launch, thrown };
}

const ready = () => hold(newLaunch(), {}, 0.05).launch;

test('holding charges, and letting go throws once', () => {
  const charged = hold(ready(), { hold: true }, gameplay.launch.chargeTime / 2);
  expect(charged.launch.power).toBeCloseTo(0.5, 1);
  expect(charged.thrown).toBe(false);
  expect(hold(charged.launch, {}, 0.05).thrown).toBe(true);
  expect(hold(hold(charged.launch, {}, 0.05).launch, {}, 0.05).thrown).toBe(false);
});

test('a button still down from the last throw does nothing until it is let go', () => {
  const stuck = hold(newLaunch(), { hold: true }, 1);
  expect(stuck.launch.power).toBe(0);
  expect(hold(stuck.launch, {}, 0.05).thrown).toBe(false);
});

test('position, aim, spin and power stop at their limits', () => {
  const { launch } = hold(ready(), { slide: 1, aim: 1, spin: 1, hold: true }, 10);
  expect(launch.x).toBeCloseTo(physics.lane.width / 2 - physics.ball.radius);
  expect(launch).toMatchObject({ angle: physics.throw.maxAngle, spin: 1, power: 1 });
});

test('a stick sets the spin and takes it away again', () => {
  const spun = hold(ready(), { spinTo: -0.7 }, 0.05).launch;
  expect(spun.spin).toBe(-0.7);
  expect(hold(spun, {}, 0.05).launch.spin).toBe(-0.7);
  expect(hold(spun, { spinTo: 0 }, 0.05).launch.spin).toBe(0);
});

test('one hand sets position, aim, spin and power in turn', () => {
  let launch = newOneHanded();
  const step = (controls: Partial<Controls>, seconds: number) => {
    const next = stepOneHanded(launch, { ...idle, ...controls }, seconds);
    launch = next.launch;
    return next.thrown;
  };
  const press = () => step({ hold: true }, 0) || step({}, 0);

  step({}, 0);
  step({ slide: 1 }, 0.5);
  expect(launch).toMatchObject({ angle: 0, spin: 0, power: 0 });
  expect(launch.x).toBeGreaterThan(0);
  expect(press()).toBe(false);
  step({ aim: -1 }, 0.5);
  expect(launch.angle).toBeLessThan(0);
  expect(press()).toBe(false);
  step({ slide: 1 }, 0.5);
  expect(launch.spin).toBeGreaterThan(0);
  expect(press()).toBe(false);
  step({}, gameplay.launch.swingTime / 4);
  expect(launch.power).toBeCloseTo(0.5);
  step({}, gameplay.launch.swingTime / 2);
  expect(launch.power).toBeCloseTo(0.5);
  expect(press()).toBe(true);
});
