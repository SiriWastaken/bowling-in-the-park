import { DataTexture, MeshToonMaterial, RedFormat } from 'three';

/** Shadow, middle and light. Three flat steps are what make the shading look drawn. */
const ramp = new DataTexture(new Uint8Array([120, 200, 255]), 3, 1, RedFormat);
ramp.needsUpdate = true;

export const toon = (color: string) => new MeshToonMaterial({ color, gradientMap: ramp });
