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
  const group = new Group().add(createPark(), createLane(), machine.group, ball.group, ...pins);

  const update = () => {
    follow(ball.group, bowling.ball);
    machine.lookAt(ball.group.position);
    bowling.pins.forEach((body, i) => {
      const pin = pins[i];
      if (!pin) return;
      pin.visible = body.isEnabled();
      follow(pin, body);
    });
  };
  update();
  return { group, update, setBallColor: ball.setColor };
}
