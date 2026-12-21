import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';

/** Meters from the sun to the hole in the outermost sheet, and how much smaller each one is. */
const [OUTER, STEP] = [94, 15.5];

/**
 * The sky: sheets of paper far behind the machine, each with a hole in it that is smaller than the one
 * in front. Through the last one shows the sun.
 */
export function createSky() {
  const sheets = graphics.times.noon.sky.length;
  const uniforms = {
    colors: { value: Array.from({ length: sheets }, () => new Color()) },
    sun: { value: new Vector2() },
    rim: { value: new Color(graphics.outline.color) },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() {
        at = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 at;
      uniform vec3 colors[${sheets}];
      uniform vec2 sun;
      uniform vec3 rim;
      void main() {
        vec2 from = at - sun;
        float turn = atan(from.y, from.x);
        vec3 color = colors[0];
        for (int i = 1; i < ${sheets}; i++) {
          float n = float(i - 1);
          float hole = ${OUTER.toFixed(1)} - n * ${STEP.toFixed(1)} + 0.9 * sin(turn * (7.0 + n) + n * 2.0);
          float inside = hole - length(from);
          if (inside > 0.0) {
            // Every sheet throws a soft shadow on the one behind it. The sun itself has none.
            float shadow = i == ${sheets - 1} ? 0.0 : 1.0 - smoothstep(0.0, 4.5, inside);
            color = colors[i] * mix(vec3(1.0), vec3(0.8, 0.72, 0.82), shadow * 0.7);
          } else if (inside > -0.42) {
            color = rim;
          }
        }
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(900, 500), material);
  mesh.position.set(0, 0, -240);

  return {
    mesh,
    setTime: (time: TimeOfDay) => {
      const { sky, sunAt } = graphics.times[time];
      sky.forEach((color, i) => uniforms.colors.value[i]?.set(color));
      uniforms.sun.value.fromArray(sunAt);
    },
  };
}
