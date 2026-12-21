import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { graphics } from '../config/graphics';

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  render(): void;
}

/** Sets up the renderer, scene and camera on a canvas that fills the page. */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  scene.background = new Color(graphics.sky);

  const { sun, sunPower, sky, ground, fill } = graphics.light;
  const sunlight = new DirectionalLight(sun, sunPower);
  sunlight.position.set(-8, 14, 6);
  scene.add(sunlight, new HemisphereLight(sky, ground, fill));

  const { fov, near, far } = graphics.camera;
  const camera = new PerspectiveCamera(fov, 1, near, far);

  const fit = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, graphics.maxPixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', fit);
  fit();

  return { scene, camera, render: () => renderer.render(scene, camera) };
}
