import { BackSide, Mesh, MeshBasicMaterial } from 'three';
import { graphics } from '../config/graphics';

/**
 * Draws a slightly bigger, inside-out copy in ink, which shows up as an outline. Needs a shape with
 * smooth normals: on a sharp corner the copy splits open.
 */
const ink = new MeshBasicMaterial({ color: graphics.ink, side: BackSide });
ink.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <project_vertex>',
    `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
     mvPosition.xyz -= normalize(normalMatrix * normal) * mvPosition.z * ${graphics.inkWidth};
     gl_Position = projectionMatrix * mvPosition;`,
  );
};

/** Gives a mesh an ink outline and returns the same mesh. */
export function outlined(mesh: Mesh): Mesh {
  mesh.add(new Mesh(mesh.geometry, ink));
  return mesh;
}
