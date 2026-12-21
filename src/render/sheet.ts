import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  ExtrudeGeometry,
  Mesh,
  Shape,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { graphics } from '../config/graphics';
import { toon } from './toon';

/** Corners of a flat piece, going around it. */
export type Outline = [x: number, y: number][];

/** An outline that can also be asked for a little bigger. */
type Growing = (grow: number) => Outline;

/** Paints a whole shape in one color, so that it can be joined with shapes of other colors. */
export function painted(shape: BufferGeometry, color: string): BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  const { r, g, b } = new Color(color);
  const count = flat.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  flat.setAttribute('color', new BufferAttribute(colors, 3));
  flat.deleteAttribute('uv');
  return flat;
}

/** A flat piece of paper, standing up and facing the player. */
export function sheet(outline: Outline, color: string, thick = 0.02): BufferGeometry {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  return painted(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), color);
}

/**
 * A sheet with a pale cut edge. The edge is a bigger sheet right behind it. An outline like the one
 * round things have would split open at the corners.
 */
export const rimmed = (outline: Growing, color: string, rim: number, gap = 0.004) =>
  join(sheet(outline(rim), graphics.outline.color), sheet(outline(0), color).translate(0, 0, gap));

/** Makes one shape out of many. Whatever never moves by itself is then drawn in one go. */
export function join(...shapes: BufferGeometry[]): BufferGeometry {
  const joined = mergeGeometries(shapes);
  for (const shape of shapes) shape.dispose();
  return joined;
}

let paint: ReturnType<typeof toon> | null = null;

/** Turns painted shapes into something that can be put in the scene. */
export function paperwork(...shapes: BufferGeometry[]): Mesh {
  if (!paint) {
    paint = toon('#ffffff');
    paint.vertexColors = true;
  }
  return new Mesh(join(...shapes), paint);
}

/** Points around a middle. `reach` says how far away the edge is in each direction. */
export const around = (count: number, reach: (angle: number) => number, wide = 1): Outline =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [Math.sin(angle) * reach(angle) * wide, Math.cos(angle) * reach(angle)];
  });
