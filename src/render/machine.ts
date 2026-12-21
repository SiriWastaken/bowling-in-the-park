import {
  FrontSide,
  Group,
  Mesh,
  MeshToonMaterial,
  SphereGeometry,
  TorusGeometry,
  type Vector3,
} from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { laneEnd } from '../sim/layout';
import { box } from './box';
import { outlined } from './outline';
import { paperwork, rimmed, sheet } from './sheet';
import { toon } from './toon';

/** Height of the part above the pins, where the face is. */
const HEAD = 0.8;

const EYE = 0.19;

/** An eye that can look at a point, with a lid that keeps it from staring. */
function createEye(side: number) {
  const ball = outlined(new Mesh(new SphereGeometry(EYE, 32, 24), toon(graphics.machine.eye)));
  const pupil = new Mesh(new SphereGeometry(EYE * 0.5, 24, 16), toon(graphics.ink));
  pupil.position.z = EYE * 0.62;
  const gaze = new Group().add(ball, pupil);

  const lid = new Mesh(
    new SphereGeometry(EYE * 1.08, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.3),
    toon(graphics.machine.shell),
  );
  // Lower on the outside, which looks friendly. The other way around looks angry.
  lid.rotation.set(0.2, 0, -side * 0.3);
  return { group: new Group().add(gaze, outlined(lid)), gaze };
}

/** The bow it was gifted with. Built around the knot. */
function createBow(): Group {
  const cloth = toon(graphics.machine.ribbon);
  const bow = new Group().add(outlined(new Mesh(new SphereGeometry(0.09, 24, 16), cloth)));
  for (const side of [-1, 1]) {
    const loop = outlined(new Mesh(new TorusGeometry(0.15, 0.055, 16, 32), cloth));
    loop.position.set(side * 0.22, 0.07, 0);
    loop.rotation.z = side * 0.35;
    loop.scale.set(1.25, 0.75, 1);
    bow.add(loop);
  }
  return bow;
}

/** The bowling machine. The pins stand in its mouth and its eyes follow the ball. */
export function createMachine() {
  const { lane, gutter, pit } = physics;
  const colors = graphics.machine;
  const outer = lane.width / 2 + gutter.width;
  const edge = outer + pit.wall;
  const front = -lane.length + pit.lead;
  const back = laneEnd() - pit.length - pit.wall;
  const top = pit.ceiling + HEAD;

  const shell = [
    box(colors.shell, [-edge, -outer], [-pit.depth, pit.ceiling + 0.1], [back, front]),
    box(colors.shell, [outer, edge], [-pit.depth, pit.ceiling + 0.1], [back, front]),
    box(colors.shell, [-edge - 0.06, edge + 0.06], [pit.ceiling, top], [back, front + 0.08], 0.16),
    box(colors.inside, [-outer, outer], [-pit.depth, pit.ceiling], [back, back + pit.wall]),
    box(colors.inside, [-outer, outer], [-pit.depth, 0.01 - pit.depth], [back, laneEnd()], 0.004),
  ];
  // Shadows are normally cast by the far side of a box. Here that is the ceiling over the pins, which
  // would then be right at the edge of its own shadow and flicker.
  for (const part of shell) {
    part.traverse((drawn) => {
      if (drawn instanceof Mesh && drawn.material instanceof MeshToonMaterial) {
        drawn.material.shadowSide = FrontSide;
      }
    });
  }
  const ribbon = box(
    colors.ribbon,
    [-0.07, 0.07],
    [pit.ceiling - 0.01, top + 0.01],
    [back - 0.01, front + 0.1],
  );
  const bow = createBow();
  bow.position.set(0, top + 0.09, front - 0.1);

  const eyes = [-1, 1].map((side) => {
    const eye = createEye(side);
    eye.group.position.set(side * 0.34, pit.ceiling + HEAD * 0.52, front + 0.06);
    return eye;
  });

  // Stripes of wrapping paper on both sides of the face, and the tag it came with.
  const stripes = [-1, 1].flatMap((side) =>
    colors.stripes.map((color, i) =>
      sheet(
        [
          [-0.028, pit.ceiling + 0.06],
          [-0.028, top - 0.06],
          [0.028, top - 0.06],
          [0.028, pit.ceiling + 0.06],
        ],
        color,
        0.004,
      ).translate(side * (0.62 + i * 0.15), 0, front + 0.081),
    ),
  );
  const tag = rimmed(
    (grow) => [
      [-0.1 - grow, -0.2 - grow],
      [0.1 + grow, -0.2 - grow],
      [0.1 + grow, 0.02],
      [0, 0.1 + grow],
      [-0.1 - grow, 0.02],
    ],
    colors.tag,
    0.012,
  )
    .rotateZ(-0.45)
    .translate(0.5, top, front + 0.1);

  return {
    group: new Group().add(
      ...shell,
      ribbon,
      paperwork(...stripes, tag),
      bow,
      ...eyes.map((eye) => eye.group),
    ),
    lookAt: ({ x, y, z }: Vector3) => {
      // Once the ball is in its mouth it squints down, since eyes cannot turn backwards.
      for (const { gaze } of eyes) gaze.lookAt(x, y, Math.max(z, front + 0.7));
    },
  };
}
