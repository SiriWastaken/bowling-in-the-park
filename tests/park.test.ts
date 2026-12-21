import { Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { graphics } from '../src/config/graphics';
import { physics } from '../src/config/physics';
import { createPark } from '../src/render/park';

test('nothing in the park ever gets in the way of the ball', () => {
  const park = createPark();
  const { width, length } = physics.lane;
  const at = new Vector3();
  for (let minute = 0; minute < 10; minute++) {
    park.update(60);
    park.group.updateMatrixWorld(true);
    park.group.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const spots = (part as Mesh).geometry.getAttribute('position');
      for (let i = 0; i < spots.count; i++) {
        at.fromBufferAttribute(spots, i).applyMatrix4(part.matrixWorld);
        const isOverLane = Math.abs(at.x) < width && at.z < 2 && at.z > -length - 1;
        if (isOverLane && at.y > -0.02 && at.y < 3) {
          throw new Error(
            `something at ${at
              .toArray()
              .map((n) => n.toFixed(2))
              .join(', ')}`,
          );
        }
      }
    });
  }
});

test('every time of day has the same number of sheets in the sky', () => {
  const { noon, ...others } = graphics.times;
  for (const time of Object.values(others)) {
    expect(time.sky).toHaveLength(noon.sky.length);
    expect(time.hills).toHaveLength(noon.hills.length);
  }
});
