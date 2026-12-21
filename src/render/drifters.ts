import { Group, Mesh } from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { around, paperwork, sheet } from './sheet';
import { toon } from './toon';

/** Right, up, away, size, and how fast it goes in meters per second. */
const CLOUDS: [x: number, y: number, z: number, size: number, speed: number][] = [
  [-70, 40, -205, 11, 0.9],
  [14, 32, -215, 8, 0.5],
  [62, 43, -200, 13, 0.8],
  [-26, 60, -210, 12, 0.6],
  [118, 30, -212, 9, 0.7],
];
/** A cloud that has gone this far to the right comes back on the left. */
const FAR = 170;

/** Puffs on top and nearly flat below. */
const puffy = (size: number) => (grow: number) =>
  around(
    90,
    (a) => {
      const isLow = Math.cos(a) < 0;
      const puff = isLow ? 0.32 : 0.5 + 0.13 * Math.abs(Math.sin(a * 3.5 + 0.9));
      return size * (puff + (1 - Math.abs(Math.cos(a))) * (isLow ? 0.24 : 0.06)) + grow;
    },
    1.9,
  );

/**
 * Everything in the park that moves a little. None of it is ever near the ball.
 */
export function createDrifters() {
  const cloudPaint = toon('#ffffff');
  const clouds = CLOUDS.map(([x, y, z, size]) => {
    const edge = paperwork(sheet(puffy(size)(0.35), graphics.outline.color));
    const front = new Mesh(sheet(puffy(size)(0), '#ffffff').translate(0, 0, 1), cloudPaint);
    const cloud = new Group().add(edge, front);
    cloud.position.set(x, y, z);
    return cloud;
  });

  const update = (seconds: number) => {
    clouds.forEach((cloud, i) => {
      cloud.position.x += (CLOUDS[i]?.[4] ?? 0) * seconds;
      if (cloud.position.x > FAR) cloud.position.x -= 2 * FAR;
    });
  };
  update(0);

  return {
    group: new Group().add(...clouds),
    setTime: (time: TimeOfDay) => cloudPaint.color.set(graphics.times[time].clouds),
    update,
  };
}
