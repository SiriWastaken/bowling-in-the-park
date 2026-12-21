import { listenToPointer } from './input/pointer';
import { createAimArrow } from './render/aim';
import { followBall, laneXAt } from './render/camera';
import { createPark } from './render/park';
import { createStage } from './render/stage';
import { createView } from './render/view';
import { limitThrow } from './sim/ball';
import { Bowling, loadPhysics, type Phase } from './sim/bowling';
import { createClock } from './sim/clock';
import { createResult } from './ui/result';

function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The page has no ${selector}`);
  return element;
}

const canvas = find<HTMLCanvasElement>('#game');
const hint = find('#hint');
const result = createResult(find('#result'));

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

/** Keeps the words on the page in step with the lane. */
function showPhase(phase: Phase) {
  hint.hidden = phase !== 'ready';
  if (phase === 'settled') result.show(bowling.standing);
  if (phase === 'racking') result.clear();
}

let shown: Phase = bowling.phase;

function frame(now: number) {
  const seconds = (now - last) / 1000;
  last = now;
  for (let i = stepsFor(seconds); i > 0; i--) bowling.step();
  if (bowling.phase !== shown) showPhase((shown = bowling.phase));
  view.update();
  moveCamera(seconds);
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
