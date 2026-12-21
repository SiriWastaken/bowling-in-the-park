import { graphics } from './config/graphics';
import { physics } from './config/physics';
import { createPark } from './render/park';
import { createStage } from './render/stage';
import { createView } from './render/view';
import { Bowling, loadPhysics } from './sim/bowling';
import { createClock } from './sim/clock';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('The page has no #game canvas');

const stage = createStage(canvas);
await loadPhysics();
const bowling = new Bowling();
const view = createView(bowling);
stage.add(view.group);
stage.add(createPark());
stage.camera.position.set(0, graphics.camera.height, physics.ball.start + graphics.camera.behind);
stage.camera.rotation.x = (-graphics.camera.tilt * Math.PI) / 180;

const stepsFor = createClock();
let last = performance.now();

function frame(now: number) {
  for (let i = stepsFor((now - last) / 1000); i > 0; i--) bowling.step();
  last = now;
  view.update();
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
