import {
  Color,
  DataTexture,
  LinearFilter,
  LinearSRGBColorSpace,
  MeshToonMaterial,
  ShaderChunk,
} from 'three';
import { graphics } from '../config/graphics';

/** The shading from shadow to light. Few flat steps are what make it look drawn. */
let ramp: DataTexture | null = null;

function makeRamp() {
  const { steps, isSoft } = graphics.ramp;
  const bytes = steps.flatMap((step) => {
    // These are amounts of light and not colors, so they are used exactly as they are written.
    const { r, g, b } = new Color().setStyle(step, LinearSRGBColorSpace);
    return [r * 255, g * 255, b * 255, 255].map(Math.round);
  });
  const texture = new DataTexture(new Uint8Array(bytes), steps.length, 1);
  if (isSoft) texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The engine only reads how bright a step is. This keeps its color as well. */
const colored = ShaderChunk.gradientmap_pars_fragment.replace(
  'texture2D( gradientMap, coord ).r',
  'texture2D( gradientMap, coord ).rgb',
);

type Shader = Parameters<MeshToonMaterial['onBeforeCompile']>[0];

let finish: (shader: Shader) => void = () => {};

/** Changes how every surface made from now on is drawn, for a look that needs more than colors. */
export const setFinish = (change: typeof finish) => {
  finish = change;
};

export function toon(color: string) {
  const material = new MeshToonMaterial({ color, gradientMap: (ramp ??= makeRamp()) });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <gradientmap_pars_fragment>',
      colored,
    );
    finish(shader);
  };
  return material;
}
