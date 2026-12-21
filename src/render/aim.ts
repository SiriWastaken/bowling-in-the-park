import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { curlOf, type Throw } from '../sim/ball';

const SHAFT = 0.075;
const HEAD = 0.11;
const BORDER = 0.016;
/** Pieces the shaft is made of, so that it can bend. */
const PIECES = 16;

/** One arrow lying on the lane. `grow` makes a bigger one to use as the border. */
function flatArrow(color: string, grow: number, height: number) {
  const points = new Float32Array(((PIECES + 1) * 2 + 3) * 3);
  const corners = Array.from({ length: PIECES }, (_, i) => {
    const a = i * 2;
    return [a, a + 1, a + 2, a + 1, a + 3, a + 2];
  }).flat();
  const tip = (PIECES + 1) * 2;
  const shape = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(points, 3))
    .setIndex([...corners, tip, tip + 1, tip + 2]);
  const material = new MeshBasicMaterial({ color, side: DoubleSide });
  const mesh = new Mesh(shape, material);
  // The points move, so a box measured once would hide the arrow at the wrong moment.
  mesh.frustumCulled = false;

  /** Lays the arrow out. `bend` is how far sideways it is after one meter. */
  const setShape = (length: number, bend: number) => {
    let at = 0;
    /** Adds a point `along` the arrow and `side` meters to the right of its middle. */
    const put = (along: number, side: number, ahead = 0) => {
      const slope = 2 * bend * along;
      const unit = Math.hypot(1, slope);
      const x = bend * along ** 2 + (side + ahead * slope) / unit;
      const z = -along + (side * slope - ahead) / unit;
      points.set([x, height, z], at);
      at += 3;
    };
    for (let i = 0; i <= PIECES; i++) {
      const along = -grow + ((length + grow) * i) / PIECES;
      put(along, -SHAFT / 2 - grow);
      put(along, SHAFT / 2 + grow);
    }
    put(length, -HEAD - grow * 2, -grow);
    put(length, HEAD + grow * 2, -grow);
    put(length, 0, HEAD * 3.2 + grow * 2);
    shape.getAttribute('position').needsUpdate = true;
  };
  return { mesh, material, setShape };
}

/** The arrow that shows where a throw will go. Longer and redder is harder. Spin bends it. */
export function createAimArrow() {
  const { soft, hard, shortest, longest, bend } = graphics.aim;
  const border = flatArrow(graphics.ink, BORDER, 0.006);
  const fill = flatArrow(soft, 0, 0.01);
  const group = new Group().add(border.mesh, fill.mesh);
  group.visible = false;

  const show = (aim: Throw | null) => {
    group.visible = aim !== null;
    if (!aim) return;
    group.position.set(aim.x, 0, physics.ball.start - physics.ball.radius * 1.4);
    group.rotation.y = (-aim.angle * Math.PI) / 180;
    fill.material.color.lerpColors(new Color(soft), new Color(hard), aim.power);
    const length = shortest + aim.power * (longest - shortest);
    for (const arrow of [border, fill]) arrow.setShape(length, curlOf(aim.spin ?? 0) * bend);
  };
  return { group, show };
}
