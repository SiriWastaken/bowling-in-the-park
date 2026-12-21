import { listenToPointer } from './input/pointer';
import { createAimArrow } from './render/aim';
import { followBall, laneXAt } from './render/camera';
import { createPark } from './render/park';
import { createStage } from './render/stage';
import { createView } from './render/view';
import { limitThrow } from './sim/ball';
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
const moveCamera = followBall(stage.camera, bowling);

const arrow = createAimArrow();
stage.add(arrow.group);

listenToPointer(canvas, {
  slide: (clientX) => bowling.aimFrom(laneXAt(stage.camera, clientX)),
  pull: (pull) => {
    const aiming = pull && bowling.phase === 'ready';
    arrow.show(aiming ? limitThrow({ x: bowling.ball.translation().x, ...pull }) : null);
  },
  release: (pull) => bowling.throwBall({ x: bowling.ball.translation().x, ...pull }),
});

const stepsFor = createClock();
let last = performance.now();

function frame(now: number) {
  const seconds = (now - last) / 1000;
  last = now;
  for (let i = stepsFor(seconds); i > 0; i--) bowling.step();
  view.update();
  moveCamera(seconds);
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
