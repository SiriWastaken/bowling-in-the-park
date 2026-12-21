import { Color, DataTexture, LinearSRGBColorSpace, MeshToonMaterial, ShaderChunk } from 'three';
import { graphics } from '../config/graphics';

/** The shading from shadow to light. Few flat steps are what make it look cut from paper. */
let ramp: DataTexture | null = null;

function makeRamp() {
  const bytes = graphics.ramp.flatMap((step) => {
    // These are amounts of light and not colors, so they are used exactly as they are written.
    const { r, g, b } = new Color().setStyle(step, LinearSRGBColorSpace);
    return [r * 255, g * 255, b * 255, 255].map(Math.round);
  });
  const texture = new DataTexture(new Uint8Array(bytes), graphics.ramp.length, 1);
  texture.needsUpdate = true;
  return texture;
}

/** The engine only reads how bright a step is. This keeps its color as well. */
const colored = ShaderChunk.gradientmap_pars_fragment.replace(
  'texture2D( gradientMap, coord ).r',
  'texture2D( gradientMap, coord ).rgb',
);

/** Smooth random numbers from 0 to 1, always the same in the same place. */
const noise = /* glsl */ `
float speck(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float bumps(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x),
        mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x),
        mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}`;

/** Paper is never one even color. It has soft clouds in it, and up close short fibers. */
const grain = /* glsl */ `
  if (hasGrain) {
    float near = 1.0 - smoothstep(4.0, 30.0, vViewPosition.z);
  outgoingLight *= 1.0 + (bumps(vPlace * 5.0) - 0.5) * 0.09;
  if (near > 0.0) outgoingLight *= 1.0 + (bumps(vPlace * vec3(60.0, 190.0, 60.0)) - 0.5) * 0.13 * near;
  }`;

/** Shared by everything, so switching it reaches the whole park at once. */
const hasGrain = { value: true };

export const setGrain = (on: boolean) => {
  hasGrain.value = on;
};

/** Colored paper, which is what everything in the park is made of. */
export function toon(color: string) {
  const material = new MeshToonMaterial({ color, gradientMap: (ramp ??= makeRamp()) });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hasGrain = hasGrain;
    // The grain goes by the place on the thing, so it turns with a rolling ball.
    const place = 'varying vec3 vPlace;\n';
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${place}void main() {`)
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvPlace = transformed * length(modelMatrix[0].xyz);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', colored)
      .replace('void main() {', `${place}uniform bool hasGrain;\n${noise}\nvoid main() {`)
      .replace('#include <opaque_fragment>', `${grain}\n#include <opaque_fragment>`);
  };
  return material;
}
