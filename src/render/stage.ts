import {
  type BufferGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshToonMaterial,
  type Object3D,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { graphics, type TimeOfDay } from '../config/graphics';
import { setGrain } from './toon';

export type Quality = keyof typeof graphics.quality;

export interface Stage {
  /** Puts something in the scene and lets it cast and catch shadows. */
  add(thing: Object3D): void;
  remove(thing: Object3D): void;
  camera: PerspectiveCamera;
  setQuality(quality: Quality): void;
  setTime(time: TimeOfDay): void;
  render(): void;
}

/** Meters of shadow to each side of the middle of the lane, along the lane. */
const SHADOW_REACH = 18;

/** Shadows falling on round things get a ragged edge, so those only cast them. */
const isRound = (shape: BufferGeometry) =>
  shape instanceof SphereGeometry ||
  shape instanceof LatheGeometry ||
  shape instanceof TorusGeometry;

/** Lets everything in a thing cast shadows, and catch them where that looks right. */
export function shade(thing: Object3D) {
  thing.traverse((part) => {
    const drawn =
      part instanceof Mesh &&
      [part.material].flat().some((paint) => paint instanceof MeshToonMaterial);
    part.castShadow = drawn;
    part.receiveShadow = drawn && !isRound(part.geometry);
  });
}

/** Sets up the renderer, scene and camera on a canvas that fills the page. */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();

  const sunlight = new DirectionalLight();
  // The shadow area covers the lane, the machine and the nearest trees.
  sunlight.target.position.set(0, 0, -9);
  Object.assign(sunlight.shadow.camera, {
    left: -SHADOW_REACH,
    right: SHADOW_REACH,
    top: 12,
    bottom: -12,
    far: 60,
  });
  const skylight = new HemisphereLight();
  scene.add(sunlight.target, sunlight, skylight);
  const setTime = (time: TimeOfDay) => {
    const { from, light, power, above, below, fill } = graphics.times[time];
    sunlight.color.set(light);
    sunlight.intensity = power;
    sunlight.position.fromArray(from);
    skylight.color.set(above);
    skylight.groundColor.set(below);
    skylight.intensity = fill;
  };

  const { fov, near, far } = graphics.camera;
  const camera = new PerspectiveCamera(fov, 1, near, far);

  let sharpness = 1;
  const fit = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', fit);

  let current: Quality | null = null;
  const setQuality = (quality: Quality) => {
    // Building the shadows again is slow, and this is called for every change to any setting.
    if (quality === current) return;
    current = quality;
    const { shadows, grain, ...rest } = graphics.quality[quality];
    sharpness = rest.sharpness;
    setGrain(grain);
    sunlight.castShadow = shadows > 0;
    sunlight.shadow.mapSize.set(shadows, shadows / 2);
    // Two dots of the shadow map, in meters. Any less and lit walls get stripes.
    if (shadows > 0) sunlight.shadow.normalBias = (2 * SHADOW_REACH * 2) / shadows;
    // The old shadow map keeps its size until it is thrown away.
    sunlight.shadow.map?.dispose();
    sunlight.shadow.map = null;
    fit();
  };
  fit();

  const add = (thing: Object3D) => {
    shade(thing);
    scene.add(thing);
  };

  return {
    add,
    remove: (thing) => scene.remove(thing),
    camera,
    setQuality,
    setTime,
    render: () => renderer.render(scene, camera),
  };
}
