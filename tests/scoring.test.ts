import { expect, test } from 'vitest';
import { toFrames } from '../src/rules/scoring';

test('a strike ends its frame at once and other frames take two throws', () => {
  expect(toFrames([10, 3, 4, 0, 10, 5])).toEqual([[10], [3, 4], [0, 10], [5]]);
});
