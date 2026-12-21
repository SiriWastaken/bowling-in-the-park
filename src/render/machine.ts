import { Group, Mesh, SphereGeometry, type Vector3 } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { laneEnd } from '../sim/layout';
import { box } from './box';
import { outlined } from './outline';
import { toon } from './toon';

/** Height of the part above the pins, where the face is. */
const HEAD = 0.8;

const EYE = 0.19;

/** An eye that can look at a point, with a lid that keeps it from staring. */
function createEye() {
  const ball = outlined(new Mesh(new SphereGeometry(EYE, 32, 24), toon(graphics.machine.eye)));
  const pupil = new Mesh(new SphereGeometry(EYE * 0.5, 24, 16), toon(graphics.ink));
  pupil.position.z = EYE * 0.62;
  const gaze = new Group().add(ball, pupil);

  const lid = new Mesh(
    new SphereGeometry(EYE * 1.08, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.36),
    toon(graphics.machine.shell),
  );
  lid.rotation.x = 0.25;
  return { group: new Group().add(gaze, outlined(lid)), gaze };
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
  ];
  const eyes = [-0.34, 0.34].map((x) => {
    const eye = createEye();
    eye.group.position.set(x, pit.ceiling + HEAD * 0.52, front + 0.06);
    return eye;
  });

  return {
    group: new Group().add(...shell, ...eyes.map((eye) => eye.group)),
    lookAt: (target: Vector3) => {
      for (const { gaze } of eyes) gaze.lookAt(target);
    },
  };
}
