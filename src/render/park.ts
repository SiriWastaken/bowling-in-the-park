import { CircleGeometry, Group } from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { physics } from '../config/physics';
import { painted, paperwork } from './sheet';
import { createSky } from './sky';

/** Everything around the lane. It is made once and stays for as long as the page is open. */
export function createPark() {
  const grass = painted(new CircleGeometry(238, 64).rotateX(-Math.PI / 2), graphics.park.grass);
  const sky = createSky();
  const still = paperwork(grass);
  const group = new Group().add(still, sky.mesh);
  group.position.y = -physics.pit.depth;

  return {
    group,
    setTime: (time: TimeOfDay) => {
      sky.setTime(time);
    },
  };
}
