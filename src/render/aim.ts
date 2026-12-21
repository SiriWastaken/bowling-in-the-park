import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import type { Throw } from '../sim/ball';

const SHAFT = 0.075;
const HEAD = 0.11;
const BORDER = 0.016;

/** One arrow lying on the lane. `grow` makes a bigger one to use as the border. */
function flatArrow(material: MeshBasicMaterial, grow: number, height: number) {
  const shaft = new Mesh(new PlaneGeometry(SHAFT + grow * 2, 1), material);
  const width = HEAD + grow * 2;
  const tip = HEAD * 3.2 + grow * 2;
  const head = new Mesh(
    new ShapeGeometry(
      new Shape([new Vector2(-width, -grow), new Vector2(0, tip), new Vector2(width, -grow)]),
    ),
    material,
  );
  shaft.rotation.x = head.rotation.x = -Math.PI / 2;
  const setLength = (length: number) => {
    shaft.scale.y = length + grow;
    shaft.position.set(0, height, -(length - grow) / 2);
    head.position.set(0, height, -length);
  };
  return { parts: [shaft, head], setLength };
}

/** The arrow that shows where a throw will go. Longer and redder is harder. */
export function createAimArrow() {
  const { soft, hard, shortest, longest } = graphics.aim;
  const fill = new MeshBasicMaterial();
  const arrows = [
    flatArrow(new MeshBasicMaterial({ color: graphics.ink }), BORDER, 0.006),
    flatArrow(fill, 0, 0.01),
  ];
  const group = new Group().add(...arrows.flatMap(({ parts }) => parts));
  group.visible = false;

  const show = (aim: Throw | null) => {
    group.visible = aim !== null;
    if (!aim) return;
    group.position.set(aim.x, 0, physics.ball.start - physics.ball.radius * 1.4);
    group.rotation.y = (-aim.angle * Math.PI) / 180;
    fill.color.lerpColors(new Color(soft), new Color(hard), aim.power);
    for (const arrow of arrows) arrow.setLength(shortest + aim.power * (longest - shortest));
  };
  return { group, show };
}
