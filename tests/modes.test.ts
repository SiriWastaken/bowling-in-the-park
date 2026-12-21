import { beforeAll, expect, test } from 'vitest';
import { Bumpers } from '../src/modes/bumpers';
import { Classic } from '../src/modes/classic';
import { ParkRules } from '../src/modes/park-rules';
import { budgetFor, costOf } from '../src/obstacles/generate';
import { createPlayer } from '../src/rules/match';
import { loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const NONE = Array<boolean>(10).fill(false);
const ALL = Array<boolean>(10).fill(true);
const players = () => [createPlayer('Ada', '#111'), createPlayer('Bo', '#222')];

test('only Bumpers has bumpers, and only Park Rules has things in the way', () => {
  const [classic, bumpers] = [new Classic(players()), new Bumpers(players())];
  expect([classic.hasBumpers, bumpers.hasBumpers]).toEqual([false, true]);
  expect([classic.course, bumpers.course]).toEqual([[], []]);
});

test('everybody gets the same course in the same frame, and both balls of it', () => {
  const game = new ParkRules(players(), 5);
  const first = game.course;
  expect(costOf(first)).toBe(budgetFor(0));
  game.judge(ALL);
  expect(game.bowler?.name).toBe('Ada');
  expect(game.course).toBe(first);
  game.judge(ALL);
  expect(game.bowler?.name).toBe('Bo');
  expect(game.course).toBe(first);
  game.judge(NONE, 5);
  expect(game.match[1]?.bonus).toBe(5);
  expect(game.bowler?.name).toBe('Ada');
  expect(game.course).not.toEqual(first);
  game.dispose();
});

test('playing again keeps the mode and the players, and starts from nothing', () => {
  const bumpers = new Bumpers(players());
  bumpers.judge(NONE);
  const next = bumpers.again();
  expect(next).toBeInstanceOf(Bumpers);
  expect(next.match).toEqual(players());

  const park = new ParkRules(players(), 5);
  const another = park.again();
  expect(another).toBeInstanceOf(ParkRules);
  expect(another.course).not.toEqual(park.course);
  park.dispose();
  another.dispose();
});
