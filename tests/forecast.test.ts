import { beforeAll, expect, test } from 'vitest';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { Forecast } from '../src/sim/forecast';

beforeAll(loadPhysics);

test('knows which pins will be left before the ball gets there', () => {
  const bowling = new Bowling();
  // The hardest throw there is leaves the least time.
  bowling.throwBall({ x: 0.05, power: 1, angle: 0 });
  const forecast = new Forecast(bowling);
  while (!forecast.standing) {
    bowling.step();
    forecast.step(8);
  }
  const { hitAt, standing } = forecast;
  expect(hitAt).not.toBeNull();
  expect(bowling.time).toBeLessThan(hitAt ?? 0);
  expect(bowling.standing).not.toContain(false);

  while (bowling.phase === 'rolling') bowling.step();
  expect(bowling.standing).toEqual(standing);
  bowling.dispose();
});

test('a gutter ball never hits a pin', () => {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0.4, power: 0.5, angle: 4 });
  const forecast = new Forecast(bowling);
  forecast.step(5000);
  expect(forecast.hitAt).toBeNull();
  expect(forecast.standing).toEqual(Array(10).fill(true));
  bowling.dispose();
});
