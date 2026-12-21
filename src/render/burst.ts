import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { toon } from './toon';

const COUNT = 12;
/** Seconds until the pieces are gone. */
const LIFE = 0.8;

const shape = new BoxGeometry(1, 1, 1);

/**
 * A handful of pieces that fly apart where something broke or was picked up. They are only drawn, so
 * they never touch the ball or a pin.
 */
export function createBursts() {
  const group = new Group();
  let bursts: { pieces: { mesh: Mesh; speed: Vector3 }[]; age: number }[] = [];

  return {
    group,
    start: (at: Vector3, color: string) => {
      const paint = toon(color);
      const pieces = Array.from({ length: COUNT }, (_, i) => {
        const angle = (i / COUNT) * Math.PI * 2;
        const mesh = new Mesh(shape, paint);
        mesh.scale.set(0.03 + (i % 3) * 0.02, 0.02, 0.05 + (i % 2) * 0.04);
        mesh.position.copy(at).y += 0.12;
        mesh.rotation.set(i, i * 2, i * 3);
        const pace = 0.7 + (i % 4) * 0.25;
        const speed = new Vector3(
          Math.sin(angle) * pace,
          1.4 + (i % 3) * 0.5,
          Math.cos(angle) * pace,
        );
        group.add(mesh);
        return { mesh, speed };
      });
      bursts.push({ pieces, age: 0 });
    },
    update: (seconds: number) => {
      for (const burst of bursts) {
        burst.age += seconds;
        for (const { mesh, speed } of burst.pieces) {
          speed.y -= 6 * seconds;
          mesh.position.addScaledVector(speed, seconds);
          mesh.rotation.x += seconds * 7;
          mesh.scale.multiplyScalar(Math.max(0, 1 - seconds * 1.8));
          if (burst.age > LIFE) group.remove(mesh);
        }
      }
      bursts = bursts.filter(({ age }) => age <= LIFE);
    },
  };
}
