import {
  BackSide,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { graphics } from '../config/graphics';
import { obstacles } from '../config/obstacles';
import type { Kind, Obstacle } from '../obstacles/course';
import { box } from './box';
import { outlined } from './outline';
import { toon } from './toon';

const colors = graphics.obstacles;

/** How high flat things lie above the boards, so the two do not flicker. */
const FLAT = 0.004;

/** An outlined ball, wherever it is needed. */
function blob(color: string, radius: number, x: number, y: number, z = 0) {
  const made = outlined(new Mesh(new SphereGeometry(radius, 24, 16), toon(color)));
  made.position.set(x, y, z);
  return made;
}

/** Something flat, lying on the lane. */
function lay(shape: ShapeGeometry | CircleGeometry, color: string, lift = 0) {
  const made = new Mesh(shape, toon(color));
  made.rotation.x = -Math.PI / 2;
  made.position.y = FLAT + lift;
  return made;
}

/** A drawing, and what it does all the time if it does anything. */
interface Drawing {
  group: Group;
  /** Moves the parts that turn or bob, after this many seconds. */
  live?(time: number): void;
}

function pot(): Drawing {
  const { radius, height } = obstacles.pot;
  const { clay, soil, leaf, petal, heart } = colors.pot;
  // The pot is what the ball hits, and the flower is only there to be looked at.
  const outline = [
    [0, 0],
    [0.7, 0],
    [0.92, 0.6],
    [1, 0.62],
    [1, 0.78],
    [0.86, 0.8],
  ].map(([r = 0, y = 0]) => new Vector2(r * radius, y * height));
  const body = outlined(new Mesh(new LatheGeometry(outline, 24), toon(clay)));
  const earth = lay(new CircleGeometry(radius * 0.88, 24), soil, height * 0.74);
  const stem = outlined(new Mesh(new CylinderGeometry(0.01, 0.01, 0.16, 8), toon(leaf)));
  stem.position.y = height * 0.76 + 0.08;
  const flower = new Group().add(
    ...Array.from({ length: 5 }, (_, i) => {
      const angle = (i / 5) * Math.PI * 2;
      return blob(petal, 0.036, Math.sin(angle) * 0.045, Math.cos(angle) * 0.045);
    }),
    blob(heart, 0.032, 0, 0, 0.022),
  );
  flower.position.y = height * 0.76 + 0.18;
  const leaves = [-1, 1].map((side) => {
    const made = blob(leaf, 0.04, side * 0.04, height * 0.8);
    made.scale.set(1.2, 0.5, 0.7);
    made.rotation.z = side * 0.5;
    return made;
  });
  return {
    group: new Group().add(body, earth, stem, flower, ...leaves),
    live: (time) => (flower.rotation.z = Math.sin(time * 1.6) * 0.18),
  };
}

function hedge(): Drawing {
  const { width, height, depth } = obstacles.hedge;
  const { leaf, berry } = colors.hedge;
  const [w, d] = [width / 2, depth / 2];
  const body = box(leaf, [-w, w], [0, height - 0.05], [-d, d], 0.07);
  // Lumps along the top keep it from looking like a crate that was painted green.
  const lumps = [-0.13, 0, 0.13].map((x, i) => {
    const lump = blob(leaf, 0.09, x, height - 0.075 + (i % 2) * 0.01);
    lump.scale.set(1, 0.85, 1.15);
    return lump;
  });
  const berries = [
    [-0.13, 0.15],
    [-0.05, 0.07],
    [0.05, 0.14],
    [0.13, 0.08],
    [0, 0.21],
  ].map(([x = 0, y = 0], i) => blob(berry, 0.016, x, y, i === 4 ? 0.1 : d));
  return { group: new Group().add(body, ...lumps, ...berries) };
}

function duck(): Drawing {
  const { body, beak, wing } = colors.duck;
  const belly = blob(body, 0.13, 0, 0.115);
  belly.scale.set(0.95, 0.85, 1.15);
  const tail = outlined(new Mesh(new ConeGeometry(0.05, 0.12, 16), toon(body)));
  tail.position.set(0, 0.17, -0.14);
  tail.rotation.x = -0.9;
  const head = blob(body, 0.085, 0, 0.27, 0.06);
  const bill = blob(beak, 0.045, 0, 0.255, 0.145);
  bill.scale.set(1.1, 0.45, 1);
  const eyes = [-1, 1].map((side) => {
    const eye = new Mesh(new SphereGeometry(0.014, 12, 8), toon(graphics.ink));
    eye.position.set(side * 0.05, 0.295, 0.125);
    return eye;
  });
  const wings = [-1, 1].map((side) => {
    const made = blob(wing, 0.07, side * 0.11, 0.13, -0.01);
    made.scale.set(0.35, 0.7, 1.1);
    return made;
  });
  // It faces z in here, and the simulation turns it to where it is going.
  const bird = new Group().add(belly, tail, head, bill, ...eyes, ...wings);
  return {
    group: new Group().add(bird),
    // It waddles.
    live: (time) => (bird.rotation.z = Math.sin(time * 7) * 0.09),
  };
}

function roundabout(): Drawing {
  const { radius, height } = obstacles.roundabout;
  const { deck, bars, hub } = colors.roundabout;
  const plate = new Mesh(new CylinderGeometry(radius * 1.02, radius * 1.02, 0.012, 40), toon(deck));
  plate.position.y = 0.007;
  const made = bars.map((color, i) => {
    const bar = box(color, [-radius, radius], [0.02, height], [-0.025, 0.025], 0.02);
    bar.rotation.y = (i * Math.PI) / 2;
    return bar;
  });
  const middle = outlined(new Mesh(new CylinderGeometry(0.05, 0.06, height, 20), toon(hub)));
  middle.position.y = height / 2;
  return {
    group: new Group().add(plate, ...made, middle, blob(bars[0] ?? hub, 0.045, 0, height + 0.02)),
  };
}

function mud(): Drawing {
  const { width, length } = obstacles.mud;
  const { wet, shine } = colors.mud;
  // An oval with a wobbly edge.
  const puddle = new Shape(
    Array.from({ length: 48 }, (_, i) => {
      const angle = (i / 48) * Math.PI * 2;
      const wobble = 1 + 0.07 * Math.sin(angle * 5) + 0.04 * Math.sin(angle * 3 + 1);
      return new Vector2(
        (Math.cos(angle) * wobble * width) / 2,
        (Math.sin(angle) * wobble * length) / 2,
      );
    }),
  );
  const gloss = [
    [-0.1, 0.25, 0.07],
    [0.12, -0.1, 0.05],
    [-0.04, -0.32, 0.04],
  ].map(([x = 0, z = 0, size = 0]) => {
    const spot = lay(new CircleGeometry(size, 20), shine, 0.002);
    spot.scale.y = 2;
    spot.position.set(x, spot.position.y, z);
    return spot;
  });
  return { group: new Group().add(lay(new ShapeGeometry(puddle), wet), ...gloss) };
}

function trampoline(): Drawing {
  const { radius } = obstacles.trampoline;
  const { rim, mat, mark } = colors.trampoline;
  const ring = outlined(new Mesh(new TorusGeometry(radius, 0.022, 12, 40), toon(rim)));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.012;
  const target = new Mesh(new CircleGeometry(radius * 0.35, 24), toon(mark));
  target.rotation.x = -Math.PI / 2;
  target.position.y = FLAT + 0.003;
  return { group: new Group().add(lay(new CircleGeometry(radius, 32), mat), target, ring) };
}

function fan({ side }: Obstacle): Drawing {
  const { length } = obstacles.fan;
  const { shell, blade, wind } = colors.fan;
  const foot = outlined(new Mesh(new CylinderGeometry(0.13, 0.17, 0.06, 24), toon(shell)));
  foot.position.y = 0.03;
  const pole = outlined(new Mesh(new CylinderGeometry(0.03, 0.03, 0.5, 12), toon(shell)));
  pole.position.y = 0.3;
  const cage = outlined(new Mesh(new TorusGeometry(0.24, 0.022, 12, 40), toon(shell)));
  const blades = new Group().add(
    ...Array.from({ length: 4 }, (_, i) => {
      const made = blob(blade, 0.1, 0, 0);
      made.scale.set(0.55, 1, 0.12);
      const arm = new Group().add(made);
      made.position.y = 0.11;
      arm.rotation.z = (i * Math.PI) / 2;
      return arm;
    }),
    blob(shell, 0.05, 0, 0, 0.02),
  );
  const head = new Group().add(cage, blades);
  head.position.y = 0.62;
  // The head faces z in here. This points it across the lane, and a little towards the player.
  head.rotation.y = side * 1.1;

  const material = new MeshBasicMaterial({
    color: wind,
    transparent: true,
    opacity: 0.55,
    side: DoubleSide,
    depthWrite: false,
  });
  const across = 1.7;
  const gusts = Array.from({ length: 7 }, (_, i) => {
    const gust = new Mesh(new PlaneGeometry(0.34, 0.014), material);
    gust.position.set(0, 0.4 + (i % 3) * 0.09, (i / 6 - 0.5) * length * 0.9);
    gust.rotation.x = -0.5;
    return gust;
  });
  return {
    group: new Group().add(foot, pole, head, ...gusts),
    live: (time) => {
      blades.rotation.z = time * 14;
      gusts.forEach((gust, i) => {
        const share = (time * 0.8 + i * 0.37) % 1;
        gust.position.x = side * (0.3 + share * across);
        gust.scale.x = Math.sin(share * Math.PI);
      });
    },
  };
}

function booster(): Drawing {
  const { width, length } = obstacles.booster;
  const { pad, arrow } = colors.booster;
  const [w, l] = [width / 2, length / 2];
  const plate = lay(
    new ShapeGeometry(
      new Shape([new Vector2(-w, -l), new Vector2(w, -l), new Vector2(w, l), new Vector2(-w, l)]),
    ),
    pad,
  );
  const chevron = new Shape(
    [
      [-0.12, -0.06],
      [0, 0.05],
      [0.12, -0.06],
      [0.12, 0.01],
      [0, 0.12],
      [-0.12, 0.01],
    ].map(([x, y]) => new Vector2(x, y)),
  );
  const paint = toon(arrow);
  const chevrons = [0, 1, 2].map((i) => {
    const made = new Mesh(new ShapeGeometry(chevron), paint);
    made.rotation.x = -Math.PI / 2;
    made.position.set(0, FLAT + 0.002, (1 - i) * 0.24);
    return made;
  });
  return {
    group: new Group().add(plate, ...chevrons),
    // The arrows light up one after the other.
    live: (time) =>
      chevrons.forEach((made, i) => {
        made.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(time * 6 - i * 1.4)));
      }),
  };
}

function crate(): Drawing {
  const half = obstacles.crate.width / 2;
  const { wood, frame } = colors.crate;
  const group = new Group().add(
    box(
      wood,
      [-half + 0.01, half - 0.01],
      [0.01, half * 2 - 0.01],
      [-half + 0.01, half - 0.01],
      0.01,
    ),
  );
  const beam = 0.034;
  for (const side of [-1, 1]) {
    const outer = side * half;
    const inner = side * (half - beam);
    const [a, b] = [Math.min(outer, inner), Math.max(outer, inner)];
    for (const z of [-half, half - 0.02]) {
      group.add(box(frame, [a, b], [0, half * 2], [z, z + 0.02], 0.008));
      const y = side > 0 ? half * 2 - beam : 0;
      group.add(box(frame, [-half, half], [y, y + beam], [z, z + 0.022], 0.008));
    }
  }
  const plank = new Mesh(new BoxGeometry(half * 2.4, beam, 0.012), toon(frame));
  plank.position.set(0, half, half);
  plank.rotation.z = 0.78;
  return { group: group.add(plank) };
}

function fence(): Drawing {
  const { width, height, depth } = obstacles.fence;
  const { wood } = colors.fence;
  const count = 5;
  const step = width / count;
  const group = new Group();
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + step * (i + 0.5);
    const board = step * 0.36;
    group.add(box(wood, [x - board, x + board], [0, height], [-depth / 2, 0.005], 0.02));
  }
  for (const y of [0.05, 0.15]) {
    group.add(box(wood, [-width / 2, width / 2], [y, y + 0.03], [0, depth / 2], 0.01));
  }
  return { group };
}

/** A rounded five-pointed star standing up. */
function starShape(radius: number) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2;
    const reach = i % 2 === 0 ? radius : radius * 0.52;
    return new Vector2(Math.sin(angle) * reach, Math.cos(angle) * reach);
  });
  return new Shape(points);
}

function star(): Drawing {
  const { radius } = obstacles.star;
  const extrude = (size: number, thick: number, bevel: number) => {
    const shape = new ExtrudeGeometry(starShape(size), {
      depth: thick,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    });
    return shape.translate(0, 0, -thick / 2);
  };
  const body = new Mesh(extrude(radius * 0.8, 0.03, 0.015), toon(colors.star.body));
  // Its corners are too sharp for the usual outline, so a bigger one turned inside out makes the edge.
  const edge = new Mesh(
    extrude(radius * 0.88, 0.05, 0.015),
    new MeshBasicMaterial({ color: colors.star.edge, side: BackSide }),
  );
  const spinner = new Group().add(body, edge);
  spinner.position.y = 0.17;
  return {
    group: new Group().add(spinner),
    live: (time) => {
      spinner.rotation.y = Math.sin(time * 2) * 0.7;
      spinner.position.y = 0.17 + Math.sin(time * 3) * 0.02;
    },
  };
}

function hoop(): Drawing {
  const { width, height, post } = obstacles.hoop;
  const material = toon(colors.hoop.wire);
  const top = height - width / 2;
  const posts = [-1, 1].map((side) => {
    const made = outlined(new Mesh(new CapsuleGeometry(post, top, 6, 12), material));
    made.position.set((side * width) / 2, top / 2, 0);
    return made;
  });
  const arch = outlined(new Mesh(new TorusGeometry(width / 2, post, 12, 32, Math.PI), material));
  arch.position.y = top;
  return { group: new Group().add(...posts, arch) };
}

const DRAW: Record<Kind, (obstacle: Obstacle) => Drawing> = {
  pot,
  hedge,
  duck,
  roundabout,
  mud,
  trampoline,
  fan,
  booster,
  crate,
  fence,
  star,
  hoop,
};

export const drawObstacle = (obstacle: Obstacle): Drawing => DRAW[obstacle.kind](obstacle);

/** Gives the memory of a drawing back to the graphics card. */
export function discard(thing: Object3D) {
  thing.traverse((part) => {
    if (part instanceof Mesh) (part as Mesh).geometry.dispose();
  });
}
