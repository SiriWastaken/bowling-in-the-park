import { expect, test } from 'vitest';
import { Practice } from '../src/modes/practice';
import { Tutorial } from '../src/modes/tutorial';
import { createPlayer } from '../src/rules/match';

const alone = [createPlayer('You', '#fff')];
const straight = { x: 0, power: 0.5, angle: 0, spin: 0 };

test('each lesson waits until its thing has been tried', () => {
  const tutorial = new Tutorial(alone);
  tutorial.slid(0.01);
  expect(tutorial.lesson).toBe('slide');
  tutorial.slid(0.3);
  expect(tutorial.lesson).toBe('throw');
  tutorial.threw(straight);
  expect(tutorial.lesson).toBe('aim');
  tutorial.threw(straight);
  expect(tutorial.lesson).toBe('aim');
  tutorial.threw({ ...straight, angle: -1 });
  expect(tutorial.lesson).toBe('spin');
  tutorial.threw({ ...straight, spin: 1 });
  expect(tutorial.lesson).toBeNull();
});

test('practice names every throw as a first ball and always sets new pins', () => {
  const practice = new Practice(alone);
  for (let i = 0; i < 30; i++) {
    expect(practice.judge(Array<boolean>(10).fill(false))).toBe(true);
    expect(practice.last?.call).toBe('strike');
  }
});
