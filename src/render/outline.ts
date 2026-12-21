import { BackSide, Mesh, MeshBasicMaterial } from 'three';
import { graphics } from '../config/graphics';

let edge: MeshBasicMaterial | null = null;

/**
 * Draws a slightly bigger, inside-out pale copy, which shows up as a cut edge. Needs a shape with
 * smooth normals: on a sharp corner the copy splits open.
 */
function makeEdge() {
  const material = new MeshBasicMaterial({ color: graphics.outline.color, side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
     mvPosition.xyz -= normalize(normalMatrix * normal) * mvPosition.z * ${graphics.outline.width};
     gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  return material;
}

/** Gives a mesh a pale edge and returns the same mesh. */
export function outlined(mesh: Mesh): Mesh {
  mesh.add(new Mesh(mesh.geometry, (edge ??= makeEdge())));
  return mesh;
}
