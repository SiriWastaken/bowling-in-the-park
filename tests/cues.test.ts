import { beforeAll, expect, test, vi } from 'vitest';
import { createCues } from '../src/audio/cues';
import type { Course, Kind } from '../src/obstacles/course';
import type { Throw } from '../src/sim/ball';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { Director } from '../src/sim/director';

beforeAll(loadPhysics);

/** Everything that is played during one throw and its replay, and how loud the ball rolls. */
function listen(wanted: Throw, isPaused = false, course: Course = []) {
  const sound = { play: vi.fn(), loop: vi.fn(), duck: vi.fn() };
  const cues = createCues(sound);
  const bowling = new Bowling({ course: () => course });
  const director = new Director(bowling, { deserves: () => true, wantsReplay: () => true });
  const inReplay: string[] = [];
  director.throwBall(wanted);
  while (bowling.phase !== 'racking') {
    director.advance(1 / 60);
    const before = sound.play.mock.calls.length;
    cues.frame(bowling, director, isPaused);
    if (director.isReplaying) {
      inReplay.push(...sound.play.mock.calls.slice(before).map(([event]) => String(event)));
    }
  }
  director.dispose();
  bowling.dispose();
  const played = sound.play.mock.calls.map(([event]) => String(event));
  const loudness = (loop: string) =>
    sound.loop.mock.calls.filter(([event]) => event === loop).map(([, volume]) => Number(volume));
  const rolling = loudness('ball-roll-lane');
  const grass = loudness('ball-roll-grass');
  return {
    played,
    inReplay,
    rolling,
    grass,
    ducks: sound.duck.mock.calls.map(([wanted]) => wanted),
  };
}

test('a strike is a rumble and then a crash, and the crash comes back in the replay', () => {
  const { played, inReplay, rolling, ducks } = listen({ x: 0.06, power: 0.5, angle: 0 });
  expect(Math.max(...rolling)).toBeGreaterThan(0.5);
  expect(rolling.at(-1)).toBe(0);
  expect(played).toContain('pin-hit-light');
  expect(played).toContain('pin-hit-heavy');
  expect(played).not.toContain('ball-gutter');
  expect(inReplay).toContain('pin-hit-heavy');
  expect(ducks[0]).toBe(true);
  expect(ducks.at(-1)).toBe(false);
});

test('a gutter ball clunks once and hits nothing', () => {
  expect(listen({ x: 0.4, power: 0.5, angle: 4 }).played).toEqual(['ball-gutter']);
});

test('the ball is silent while the game is paused', () => {
  const { played, rolling } = listen({ x: 0.06, power: 0.5, angle: 0 }, true);
  expect(Math.max(...rolling)).toBe(0);
  expect(played).toEqual([]);
});

const put = (kind: Kind, z: number) => ({ kind, x: 0, z, side: 1, phase: 0 });

test('what is on the lane can be heard, and again in the replay', () => {
  const course = [put('mud', -5), put('trampoline', -9), put('crate', -13), put('star', -16)];
  const { played, inReplay, grass } = listen({ x: 0, power: 0.7, angle: 0 }, false, course);
  const deeds = played.filter((event) => !event.startsWith('pin-'));
  expect(deeds.slice(0, 4)).toEqual(['squelch', 'boing', 'smash', 'bonus']);
  // The replay starts just before the pins, so only the last thing is in it.
  expect(inReplay).not.toContain('squelch');
  expect(Math.max(...grass)).toBe(0);
});
