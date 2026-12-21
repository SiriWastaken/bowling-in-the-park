import { Group, type Object3D } from 'three';
import type { RigidBody } from '@dimforge/rapier3d-compat';
import type { Bowling } from '../sim/bowling';
import { createBall } from './ball';
import { createLane } from './lane';
import { createMachine } from './machine';
import { createPark } from './park';
import { createPin } from './pin';

function follow(drawing: Object3D, body: RigidBody) {
  drawing.position.copy(body.translation());
  drawing.quaternion.copy(body.rotation());
}

/** Draws the park with one lane in it and keeps it matching the simulation. */
export function createView(bowling: Bowling) {
  const ball = createBall();
  const pins = bowling.pins.map(createPin);
  const machine = createMachine();
  const group = new Group().add(createPark(), createLane(), machine.group, ball, ...pins);

  const update = () => {
    follow(ball, bowling.ball);
    machine.lookAt(ball.position);
    bowling.pins.forEach((body, i) => pins[i] && follow(pins[i], body));
  };
  update();
  return { group, update };
}
