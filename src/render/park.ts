import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Group,
  Mesh,
  Vector3,
} from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { physics } from '../config/physics';
import { createDrifters } from './drifters';
import { around, join, type Outline, painted, paperwork, rimmed, sheet } from './sheet';
import { createSky } from './sky';
import { toon } from './toon';
import { createTrees } from './trees';

/** The middle of the pond, right and towards the player. */
const POND = { x: 6.7, z: -11 };

/** A sheet lying on the ground. Its outline is a map, with the far side up. */
const laid = (outline: (grow: number) => Outline, color: string, rim: number, height: number) =>
  rimmed(outline, color, rim, 0.012)
    .rotateX(-Math.PI / 2)
    .translate(0, height, 0);

/** Wavy patches in other greens: right, towards the player, size, and how much wider than deep. */
const MEADOW: [x: number, z: number, size: number, wide: number][] = [
  [-7, -3, 4.2, 1.4],
  [8.5, -1.5, 4.6, 1.5],
  [-12, -20, 6, 1.7],
  [13, -24, 7, 1.6],
  [-3, -34, 6, 2.6],
];

const createMeadow = () =>
  MEADOW.map(([x, z, size, wide], i) => {
    const { meadow } = graphics.park;
    const edge = (grow: number) =>
      around(
        260,
        (a) => size * (1 + 0.07 * Math.sin(a * 5 + i) + 0.04 * Math.sin(a * 11)) + grow,
        wide,
      );
    return laid(edge, meadow[i % meadow.length] ?? '', 0.035, 0.004).translate(x, 0, z);
  });

/** Comes in from the left, passes the bench and goes around behind the machine. */
function createPath(): BufferGeometry {
  const middle = new CatmullRomCurve3(
    [
      [-3.4, 6],
      [-4.4, -1],
      [-3, -6.5],
      [-4.2, -13],
      [-7.6, -19],
      [-4, -25.5],
      [3, -25],
      [8, -21.5],
      [17, -20],
      [30, -26],
    ].map(([x = 0, z = 0]) => new Vector3(x, 0, z)),
  );
  const edge = (grow: number): Outline => {
    const side = (which: number) =>
      Array.from({ length: 121 }, (_, i): [number, number] => {
        const at = middle.getPoint(i / 120);
        const { x, z } = middle.getTangent(i / 120);
        const away = which * (0.5 + 0.05 * Math.sin(i * 0.9) + grow);
        return [at.x - z * away, -(at.z + x * away)];
      });
    return [...side(-1), ...side(1).toReversed()];
  };
  return laid(edge, graphics.park.path, 0.04, 0.022);
}

/** Water in three sheets, darker towards the middle, with lilies on it. */
function createPond(): BufferGeometry {
  const { water, lily, bright } = graphics.park;
  const layers = water.toReversed().map((color, i) => {
    const size = 2.7 - i * 0.62;
    const edge = (grow: number) =>
      around(90, (a) => size * (1 + 0.05 * Math.sin(a * 6 + i * 2)) + grow, 1.25);
    return laid(edge, color, 0.06, 0.024 + i * 0.02);
  });
  const lilies = [
    [-1.9, 1.5],
    [-1.35, 1.9],
    [2.2, 0.9],
    [1.6, -1.5],
    [-2.2, -0.6],
  ].flatMap(([x = 0, z = 0], i) => {
    // A leaf with a slice missing.
    const leaf = (grow: number): Outline => [[0, 0], ...around(30, () => 0.24 + grow).slice(2, -1)];
    const pad = laid(leaf, lily, 0.02, 0.1).rotateY(i * 1.9);
    const flower = createFlower(bright[(i + 3) % bright.length] ?? '', 0.09, 0.02).translate(
      0,
      0.12,
      0,
    );
    return i % 2 ? [pad.translate(x, 0, z)] : [join(pad, flower).translate(x, 0, z)];
  });
  return join(...layers, ...lilies).translate(POND.x, 0, POND.z);
}

/** A flower on a stem, `size` from its middle to the tip of a petal. */
function createFlower(color: string, size: number, stem: number): BufferGeometry {
  const { bright, trees } = graphics.park;
  const petals = (grow: number) => around(50, (a) => size * (0.72 + 0.28 * Math.cos(a * 5)) + grow);
  const middle = color === bright[1] ? bright[0] : bright[1];
  return join(
    sheet(
      [
        [-0.008, 0],
        [-0.008, stem + size],
        [0.008, stem + size],
        [0.008, 0],
      ],
      trees.green[0] ?? '',
      0.006,
    ),
    rimmed(petals, color, 0.008).translate(0, stem + size, 0.006),
    sheet(
      around(16, () => size * 0.3),
      middle ?? '',
      0.01,
    ).translate(0, stem + size, 0.03),
  );
}

/** Flowers in the grass on both sides, scattered by hand-picked steps so they never line up. */
const createFlowers = () =>
  Array.from({ length: 52 }, (_, i) => {
    const { bright } = graphics.park;
    const x = (i % 2 ? 1 : -1) * (1.45 + ((i * 2.37) % 6.5));
    const z = 2 - ((i * 1.73) % 20);
    const isWet = Math.hypot((x - POND.x) / 1.25, z - POND.z) < 3;
    const size = 0.07 + (i % 4) * 0.012;
    return isWet
      ? null
      : createFlower(bright[i % bright.length] ?? '', size, 0.12 + (i % 3) * 0.06)
          .rotateY(Math.sin(i) * 0.5)
          .translate(x, 0, z);
  }).filter((flower) => flower !== null);

function createBench(): BufferGeometry {
  const { seat, legs } = graphics.park.bench;
  const plank = (y: number, z: number, lean: number) =>
    painted(new BoxGeometry(1.5, 0.11, 0.035), seat)
      .rotateX(lean)
      .translate(0, y, z);
  const frame = [-0.55, 0.55].flatMap((x) => [
    painted(new BoxGeometry(0.06, 0.44, 0.06), legs).translate(x, 0.22, 0.2),
    painted(new BoxGeometry(0.06, 0.92, 0.06), legs)
      .rotateX(-0.12)
      .translate(x, 0.45, -0.17),
    painted(new BoxGeometry(0.06, 0.05, 0.42), legs).translate(x, 0.43, 0.02),
  ]);
  const flat = Math.PI / 2;
  return join(
    ...frame,
    plank(0.47, -0.08, flat),
    plank(0.47, 0.06, flat),
    plank(0.47, 0.2, flat),
    plank(0.68, -0.15, -0.12),
    plank(0.83, -0.17, -0.12),
  )
    .rotateY(0.75)
    .translate(-4.5, 0, -7.6);
}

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
  const drifters = createDrifters(POND);
  const still = paperwork(
    grass,
    ...createMeadow(),
    createPath(),
    createPond(),
    createBench(),
    ...createTrees(),
    ...createFlowers(),
    ...hills.map(({ edge }) => edge),
  );
  const group = new Group().add(
    still,
    sky.mesh,
    ...hills.map(({ front }) => front),
    drifters.group,
  );
  group.position.y = -physics.pit.depth;

  return {
    group,
    setTime: (time: TimeOfDay) => {
      sky.setTime(time);
      hills.forEach(({ paint }, i) => paint.color.set(graphics.times[time].hills[i] ?? ''));
      drifters.setTime(time);
    },
    update: drifters.update,
  };
}
