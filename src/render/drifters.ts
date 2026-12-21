import { BoxGeometry, type BufferGeometry, Group, Mesh } from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { around, join, type Outline, painted, paperwork, rimmed, sheet } from './sheet';
import { toon } from './toon';

const bright = (i: number) => {
  const { bright: colors } = graphics.park;
  return colors[i % colors.length] ?? '';
};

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

/** Flags hang on strings along both sides of the lane. */
const FLAGS = { x: 1.9, first: -1.5, step: 4, spans: 4, height: 1.48, each: 8 };

function createPoles(): BufferGeometry {
  const { x, first, step, spans } = FLAGS;
  return join(
    ...[-1, 1].flatMap((side) =>
      Array.from({ length: spans + 1 }, (_, i) =>
        painted(new BoxGeometry(0.055, 1.52, 0.055), bright(i * 2 + 4)).translate(
          side * x,
          0.76,
          first - i * step,
        ),
      ),
    ),
  );
}

/** One string of flags, hanging from its own origin so that it can swing. */
function createSpan(side: number, span: number): Mesh {
  const { x, first, step, height, each } = FLAGS;
  const flags = Array.from({ length: each }, (_, i) => {
    const share = (i + 0.5) / each;
    const flag = (grow: number): Outline => [
      [-0.17 - grow, grow],
      [0.17 + grow, grow],
      [0, -0.32 - grow * 2],
    ];
    return rimmed(flag, bright(i + span * 3), 0.018)
      .rotateY(-side * (Math.PI / 2 - 0.35))
      .translate(0, -Math.sin(share * Math.PI) * 0.34, -share * step);
  });
  const mesh = paperwork(...flags);
  mesh.position.set(side * x, height, first - span * step);
  return mesh;
}

/** A balloon in stripes, far behind the trees. */
function createBalloon(): Mesh {
  const shape = (wide: number) => (grow: number) =>
    around(60, (a) => (Math.cos(a) < -0.4 ? 0.93 : 1) + grow / wide, wide);
  const stripes = [1, 0.66, 0.3].map((wide, i) =>
    rimmed(shape(wide), bright([3, 1, 0][i] ?? 0), i === 0 ? 0.035 : 0, 0.01).translate(
      0,
      0,
      i * 0.05,
    ),
  );
  const basket = rimmed(
    (grow) => [
      [-0.2 - grow, -1.32 + grow],
      [0.2 + grow, -1.32 + grow],
      [0.15 + grow, -1.6 - grow],
      [-0.15 - grow, -1.6 - grow],
    ],
    '#b9683a',
    0.03,
  );
  const ropes = [-1, 1].map((side) =>
    painted(new BoxGeometry(0.025, 0.52, 0.02), graphics.ink)
      .rotateZ(side * -0.5)
      .translate(side * 0.29, -1.08, 0),
  );
  const balloon = paperwork(...stripes, basket, ...ropes);
  balloon.scale.setScalar(5);
  return balloon;
}

/** A kite with bows on its tail. */
function createKite(): Mesh {
  const kite =
    (size: number) =>
    (grow: number): Outline => [
      [0, 0.6 * size + grow],
      [0.42 * size + grow, 0.1 * size],
      [0, -0.75 * size - grow],
      [-0.42 * size - grow, 0.1 * size],
    ];
  const bows = [0, 1, 2, 3].map((i) =>
    rimmed(
      (grow) => [
        [-0.12 - grow, 0.07 + grow],
        [0.12 + grow, -0.07 - grow],
        [0.12 + grow, 0.07 + grow],
        [-0.12 - grow, -0.07 - grow],
      ],
      bright(i + 2),
      0.012,
    ).translate(Math.sin(i * 1.4) * 0.14, -1 - i * 0.3, 0),
  );
  return paperwork(
    rimmed(kite(1), bright(3), 0.03),
    rimmed(kite(0.6), bright(1), 0.015).translate(0, 0.03, 0.04),
    ...bows,
  );
}

/** A folded boat. */
function createBoat(): Mesh {
  const hull = (grow: number): Outline => [
    [-0.52 - grow, 0.26 + grow],
    [0.52 + grow, 0.26 + grow],
    [0.3 + grow, -0.02],
    [-0.3 - grow, -0.02],
  ];
  const sail = (grow: number): Outline => [
    [-0.24 - grow, 0.24],
    [0, 0.66 + grow * 2],
    [0.24 + grow, 0.24],
  ];
  return paperwork(
    rimmed(sail, bright(1), 0.02).translate(0, 0, -0.05),
    rimmed(hull, bright(0), 0.02).translate(0, 0, 0.02),
  );
}

/** Right, up and towards the player. Each flutters around its own spot. */
const BUTTERFLIES: [x: number, y: number, z: number][] = [
  [-2.7, 1, -3.4],
  [2.9, 0.8, -5.2],
  [-3.2, 1.3, -9.5],
];

function createButterfly(i: number) {
  const wing = (grow: number): Outline =>
    around(40, (a) => 0.075 * (1 + 0.35 * Math.cos(a * 2 - 0.9)) + grow).map(([x, y]) => [
      x + 0.08,
      y,
    ]);
  const wings = [1, -1].map((side) => {
    const mesh = paperwork(
      rimmed(wing, bright(i * 2 + 3), 0.01),
      sheet(
        around(16, () => 0.03),
        bright(i * 2 + 1),
        0.01,
      ).translate(0.09, 0, 0.02),
    );
    mesh.scale.x = side;
    return mesh;
  });
  const body = painted(new BoxGeometry(0.014, 0.12, 0.014), graphics.ink);
  return { group: new Group().add(paperwork(body), ...wings), wings };
}

/**
 * Everything in the park that moves a little. None of it is ever near the ball.
 *
 * @param pond The middle of the pond, for the boat.
 */
export function createDrifters(pond: { x: number; z: number }) {
  const cloudPaint = toon('#ffffff');
  const clouds = CLOUDS.map(([x, y, z, size]) => {
    const edge = paperwork(sheet(puffy(size)(0.35), graphics.outline.color));
    const front = new Mesh(sheet(puffy(size)(0), '#ffffff').translate(0, 0, 1), cloudPaint);
    const cloud = new Group().add(edge, front);
    cloud.position.set(x, y, z);
    return cloud;
  });
  const spans = [-1, 1].flatMap((side) =>
    Array.from({ length: FLAGS.spans }, (_, i) => createSpan(side, i)),
  );
  const [balloon, kite, boat] = [createBalloon(), createKite(), createBoat()];
  const butterflies = BUTTERFLIES.map((_, i) => createButterfly(i));
  let time = 0;

  const update = (seconds: number) => {
    time += seconds;
    clouds.forEach((cloud, i) => {
      cloud.position.x += (CLOUDS[i]?.[4] ?? 0) * seconds;
      if (cloud.position.x > FAR) cloud.position.x -= 2 * FAR;
    });
    spans.forEach((span, i) => {
      span.rotation.z = 0.1 * Math.sin(time * 1.3 + i * 0.8) + 0.04 * Math.sin(time * 3.1 + i);
    });
    balloon.position.set(34 + 5 * Math.sin(time * 0.05), 25 + 1.5 * Math.sin(time * 0.3), -135);
    kite.position.set(-9.5 + 0.8 * Math.sin(time * 0.5), 7.6 + 0.5 * Math.sin(time * 0.9), -26);
    kite.rotation.z = 0.35 + 0.2 * Math.sin(time * 0.7);
    const sail = time * 0.12;
    boat.position.set(pond.x + 1.7 * Math.sin(sail), 0.1, pond.z + 0.2 + 1.1 * Math.cos(sail));
    boat.rotation.set(0, 0.3 * Math.sin(sail), 0.05 * Math.sin(time * 1.4));
    butterflies.forEach(({ group, wings }, i) => {
      const [x, y, z] = BUTTERFLIES[i] ?? [0, 0, 0];
      const at = time * 0.6 + i * 2;
      group.position.set(
        x + 0.5 * Math.sin(at),
        y + 0.18 * Math.sin(at * 2.3),
        z + 0.6 * Math.cos(at * 0.8),
      );
      group.rotation.set(-0.5, 0, 0.3 * Math.sin(at));
      wings.forEach((wing, side) => {
        wing.rotation.y = (side ? 1 : -1) * (0.55 + 0.5 * Math.sin(time * 11 + i));
      });
    });
  };
  update(0);

  return {
    group: new Group().add(
      paperwork(createPoles()),
      ...clouds,
      ...spans,
      balloon,
      kite,
      boat,
      ...butterflies.map(({ group }) => group),
    ),
    setTime: (time: TimeOfDay) => cloudPaint.color.set(graphics.times[time].clouds),
    update,
  };
}
