import { Group } from 'three';
import { graphics } from '../../config/graphics';
import { physics } from '../../config/physics';
import { createBall } from '../../render/ball';
import { createLane } from '../../render/lane';
import { createMachine } from '../../render/machine';
import { createPin } from '../../render/pin';
import { createStage } from '../../render/stage';
import { setFinish } from '../../render/toon';
import { pinSpots } from '../../sim/layout';
import { clay } from './clay';
import { comic } from './comic';
import type { Look } from './look';
import { paper } from './paper';

const LOOKS: Record<string, Look> = { comic, clay, paper };

const wanted = new URLSearchParams(location.search);
const look = LOOKS[wanted.get('look') ?? ''] ?? comic;

// This has to happen before anything is made, since things take their colors when they are made.
Object.assign(graphics, look.settings);
if (look.finish) setFinish(look.finish);

const canvas = document.querySelector('canvas');
if (!canvas) throw new Error('The page has no canvas');
const stage = createStage(canvas);
stage.setQuality('high');

const front = -physics.lane.length + physics.pit.lead;
const { radius, start } = physics.ball;

const park = look.createPark();
park.position.y = -physics.pit.depth;
const machine = createMachine();
const trim = new Group();
trim.position.z = front;
look.dressMachine?.(machine.group, trim);
machine.group.add(trim);
const ball = createBall();
ball.group.position.set(0, radius, start);
const pins = pinSpots().map(({ x, z }) => {
  const pin = createPin();
  pin.position.set(x, 0, z);
  return pin;
});
for (const thing of [park, createLane(false), machine.group, ball.group, ...pins]) {
  stage.add(thing);
}

/** Where the camera stands and what it looks at. */
const VIEWS = {
  lane: { from: [0, 1.75, start + 3.4], to: [0, 0, -7] },
  machine: { from: [1.15, 1.05, front + 3.3], to: [0, 0.72, front - 0.2] },
  pieces: { from: [0.14, 0.42, start + 1.28], to: [0.07, 0.17, start] },
} satisfies Record<string, { from: [number, number, number]; to: [number, number, number] }>;

const view = VIEWS[(wanted.get('view') ?? 'lane') as keyof typeof VIEWS];
if (view === VIEWS.pieces) {
  // The ball and two pins side by side, with one that has fallen over.
  ball.group.position.set(-0.16, radius, start);
  ball.group.rotation.set(0.5, -0.5, 0.2);
  for (const [i, x] of [0.12, 0.33].entries()) {
    pins[i]?.position.set(x, 0, start - i * 0.14);
  }
  pins[2]?.position.set(0.02, 0.06, start + 0.24);
  pins[2]?.rotation.set(0.1, 0, -Math.PI / 2 + 0.03);
}
machine.lookAt(view === VIEWS.machine ? stage.camera.position : ball.group.position);

function draw() {
  stage.camera.position.fromArray(view.from);
  stage.camera.lookAt(view.to[0] ?? 0, view.to[1] ?? 0, view.to[2] ?? 0);
  if (view === VIEWS.machine) machine.lookAt(stage.camera.position);
  stage.render();
}
addEventListener('resize', draw);
draw();
document.documentElement.dataset.ready = '';
