import { Group, type Object3D, Quaternion, Vector3 } from 'three';
import type { Bowling } from '../sim/bowling';
import { isPresent, type Moment, POSE, readPoses } from '../sim/recording';
import { createBall } from './ball';
import { createLane } from './lane';
import { createMachine } from './machine';
import { createPark } from './park';
import { createPin } from './pin';

/** Nothing moves this many meters in one step. It was put somewhere else, so it must not glide. */
const JUMP = 0.3;

const place = new Vector3();
const turn = new Quaternion();

/** Puts a drawing where its body was at a moment. */
function follow(drawing: Object3D, { from, to, mix }: Moment, body: number) {
  const start = body * POSE;
  drawing.position.fromArray(from, start);
  drawing.quaternion.fromArray(from, start + 3);
  place.fromArray(to, start);
  turn.fromArray(to, start + 3);
  const share = drawing.position.distanceTo(place) > JUMP ? 1 : mix;
  drawing.position.lerp(place, share);
  drawing.quaternion.slerp(turn, share);
}

/** Draws the park with one lane in it and keeps it matching the simulation. */
export function createView(bowling: Bowling) {
  const ball = createBall();
  const pins = bowling.pins.map(createPin);
  const machine = createMachine();
  const group = new Group().add(createPark(), createLane(), machine.group, ball.group, ...pins);

  /**
   * Draws a moment and says how far along the lane the ball is in it. Steps are further apart than
   * frames in slow motion, so it can be between two.
   */
  const update = (moment: Moment) => {
    follow(ball.group, moment, 0);
    machine.lookAt(ball.group.position);
    pins.forEach((pin, i) => {
      pin.visible = isPresent(moment.to, i + 1);
      follow(pin, moment, i + 1);
    });
    return ball.group.position.z;
  };
  const now = readPoses(bowling);
  update({ from: now, to: now, mix: 0, course: bowling.course });
  return { group, update, setBallColor: ball.setColor };
}
