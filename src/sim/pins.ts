import RAPIER, { type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { pinSpots, type Spot } from './layout';

/** Points around the pin for each ring of its outline. */
const SIDES = 16;

function hull(rings: typeof physics.pins.profile) {
  const points = rings.flatMap(({ y, r }) =>
    Array.from({ length: SIDES }, (_, i) => {
      const angle = (i / SIDES) * Math.PI * 2;
      return [Math.cos(angle) * r, y, Math.sin(angle) * r];
    }).flat(),
  );
  const shape = RAPIER.ColliderDesc.convexHull(new Float32Array(points));
  if (!shape) throw new Error('The pin outline does not make a solid shape');
  return shape;
}

/** Sets up ten pins. Each body's origin is the middle of its base. */
export function addPins(world: World): RigidBody[] {
  const { profile, neck, mass, headShare, friction, restitution, spinDamping, foot } = physics.pins;
  // A hull cannot curve inwards, so a pin is one hull below the neck and one above.
  // It stands on a small cylinder because a many-sided hull base slowly rocks until the pin falls.
  const parts = [
    hull(profile.filter(({ y }) => y > 0 && y <= neck)).setMass(mass * (1 - headShare)),
    hull(profile.filter(({ y }) => y >= neck)).setMass(mass * headShare),
    RAPIER.ColliderDesc.cylinder(foot.height / 2, foot.radius)
      .setTranslation(0, foot.height / 2, 0)
      .setMass(0),
  ].map((part) => part.setFriction(friction).setRestitution(restitution));

  return pinSpots().map(({ x, z }) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 0, z)
        .setAngularDamping(spinDamping)
        .setCcdEnabled(true),
    );
    for (const part of parts) world.createCollider(part, body);
    return body;
  });
}

/** Holds the pins above their spots, 1 being fully lifted, 0 touching the lane. */
export function holdPins(pins: RigidBody[], height: number) {
  const spots = pinSpots();
  pins.forEach((pin, i) => {
    const { x, z } = spots[i] as Spot;
    pin.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    pin.setTranslation({ x, y: height * physics.rack.lift, z }, true);
    pin.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
  });
}

/** Lets go of held pins. */
export function dropPins(pins: RigidBody[]) {
  for (const pin of pins) {
    pin.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    pin.setLinvel({ x: 0, y: 0, z: 0 }, true);
    pin.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
}
