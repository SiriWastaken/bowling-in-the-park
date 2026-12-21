import type { Group, MeshToonMaterial } from 'three';
import type { graphics } from '../../config/graphics';

/** One way the whole game could look. */
export interface Look {
  /** Replaces these parts of the look settings. */
  settings: Partial<typeof graphics>;
  /** Changes how every surface is drawn. */
  finish?: (shader: Parameters<MeshToonMaterial['onBeforeCompile']>[0]) => void;
  /** Everything around the lane, with the ground at zero. */
  createPark(): Group;
  /** Adds details to the machine. `front` starts at the middle of its front, level with the lane. */
  dressMachine?(machine: Group, front: Group): void;
}
