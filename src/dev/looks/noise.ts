/** Smooth random bumps between 0 and 1 for a shader, the same at the same place. */
export const noise = /* glsl */ `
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

/** Where on a thing a dot is, in meters, for a shader. It turns and moves with the thing. */
export const placeOnThing = {
  declare: 'varying vec3 vPlace;\n',
  compute: `vPlace = transformed * length(modelMatrix[0].xyz);\n`,
};
