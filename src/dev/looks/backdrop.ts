import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Color } from 'three';

const [WIDTH, HEIGHT] = [900, 420];

/**
 * A painted sky far behind the machine.
 *
 * @param paint The body of a function from `vec2 at`, in meters from the horizon behind the machine, to a
 *   `vec3` color. It can use the colors by their names.
 */
export function createBackdrop(colors: Record<string, string>, paint: string) {
  const names = Object.keys(colors);
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: Object.fromEntries(
      names.map((name) => [name, { value: new Color(colors[name] ?? '') }]),
    ),
    vertexShader: `varying vec2 at;
      void main() {
        at = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 at;
      ${names.map((name) => `uniform vec3 ${name};`).join('\n')}
      vec3 paint() { ${paint} }
      void main() {
        gl_FragColor = vec4(paint(), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new PlaneGeometry(WIDTH, HEIGHT), material);
  sky.position.set(0, 0, -240);
  return sky;
}
