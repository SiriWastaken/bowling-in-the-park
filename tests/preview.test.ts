import { expect, test } from 'vitest';
import { Classic } from '../src/modes/classic';
import { createPlayer } from '../src/rules/match';

test('a preview names the throw without scoring it', () => {
  const game = new Classic([createPlayer('Ada', '')]);
  const none = Array<boolean>(10).fill(false);
  expect(game.preview(none).call).toBe('strike');
  expect(game.last).toBeNull();
  expect(game.match[0]?.rolls).toEqual([]);
  // The seven and ten pins.
  const split = none.map((_, i) => i === 6 || i === 9);
  expect(game.preview(split).call).toBe('split');
  game.judge(split);
  expect(game.preview(none).call).toBe('spare');
});
