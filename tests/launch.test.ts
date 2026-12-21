import { expect, test } from 'vitest';
import { gameplay } from '../src/config/gameplay';
import { type Controls, idle, newLaunch, stepLaunch } from '../src/input/launch';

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
