import { CircleGeometry, Group, Mesh } from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { physics } from '../config/physics';
import { type Outline, painted, paperwork, sheet } from './sheet';
import { createSky } from './sky';
import { toon } from './toon';
import { createTrees } from './trees';

/** Sheets of hills: distance, height, and how wavy. Their colors come with the time of day. */
const HILLS: [z: number, height: number, wave: number][] = [
  [-62, 5.5, 0.09],
  [-84, 10, 0.062],
  [-112, 16.5, 0.045],
  [-146, 24, 0.034],
];

function createHill([z, height, wave]: (typeof HILLS)[number], i: number) {
  const width = 240;
  const ridge = (grow: number): Outline => {
    const top = Array.from({ length: 121 }, (_, n): [number, number] => {
      const x = (n / 120 - 0.5) * width * 2;
      // Lower in the middle, to leave the sky behind the machine open.
      const dip = 1 - 0.5 * Math.exp(-((x / (34 + i * 12)) ** 2));
      const y = height * dip * (0.8 + 0.2 * Math.sin(x * wave + i * 1.9));
      return [x, y + 0.12 * Math.sin(x * 1.1 + i) + grow];
    });
    return [...top, [width, -2], [-width, -2]];
  };
  const paint = toon('#ffffff');
  const front = new Mesh(sheet(ridge(0), '#ffffff').translate(0, 0, z + 1), paint);
  // The edge never changes its color, so it goes with everything else that stands still.
  const edge = sheet(ridge(0.16 + i * 0.05), graphics.outline.color).translate(0, 0, z);
  return { front, edge, paint };
}

/** Everything around the lane. It is made once and stays for as long as the page is open. */
export function createPark() {
  const grass = painted(new CircleGeometry(238, 64).rotateX(-Math.PI / 2), graphics.park.grass);
  const hills = HILLS.map(createHill);
  const sky = createSky();
  const still = paperwork(grass, ...createTrees(), ...hills.map(({ edge }) => edge));
  const group = new Group().add(still, sky.mesh, ...hills.map(({ front }) => front));
  group.position.y = -physics.pit.depth;

  return {
    group,
    setTime: (time: TimeOfDay) => {
      sky.setTime(time);
      hills.forEach(({ paint }, i) => paint.color.set(graphics.times[time].hills[i] ?? ''));
    },
  };
}
