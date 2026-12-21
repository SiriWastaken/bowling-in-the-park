import { BackSide, Mesh, MeshBasicMaterial } from 'three';
import { graphics } from '../config/graphics';

let ink: MeshBasicMaterial | null = null;

/**
 * Draws a slightly bigger, inside-out copy in ink, which shows up as an outline. Needs a shape with
 * smooth normals: on a sharp corner the copy splits open.
 */
function makeInk() {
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

/** Gives a mesh an outline, if the look has any, and returns the same mesh. */
export function outlined(mesh: Mesh): Mesh {
  if (graphics.outline.width > 0) mesh.add(new Mesh(mesh.geometry, (ink ??= makeInk())));
  return mesh;
}
