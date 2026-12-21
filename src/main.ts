import { listenToPointer } from './input/pointer';
import { createAimArrow } from './render/aim';
import { followBall, laneXAt } from './render/camera';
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

/** A lane and everything that depends on its measurements. */
function setUp() {
  const bowling = new Bowling();
  const view = createView(bowling);
  stage.add(view.group);
  return { bowling, view, moveCamera: followBall(stage.camera, bowling) };
}

let game = setUp();

if (new URLSearchParams(location.search).has('dev')) {
  const { openPanel } = await import('./dev/panel');
  openPanel(() => {
    stage.remove(game.view.group);
    game.bowling.dispose();
    game = setUp();
  });
}

const arrow = createAimArrow();
stage.add(arrow.group);

listenToPointer(canvas, {
  slide: (clientX) => game.bowling.aimFrom(laneXAt(stage.camera, clientX)),
  pull: (pull) => {
    const aiming = pull && game.bowling.phase === 'ready';
    arrow.show(aiming ? limitThrow({ x: game.bowling.ball.translation().x, ...pull }) : null);
  },
  release: (pull) => game.bowling.throwBall({ x: game.bowling.ball.translation().x, ...pull }),
});

const stepsFor = createClock();
let last = performance.now();

/** Keeps the words on the page in step with the lane. */
function showPhase(phase: Phase) {
  hint.hidden = phase !== 'ready';
  if (phase === 'settled') result.show(game.bowling.standing);
  if (phase === 'racking') result.clear();
}

let shown: Phase = game.bowling.phase;

function frame(now: number) {
  const seconds = (now - last) / 1000;
  last = now;
  for (let i = stepsFor(seconds); i > 0; i--) game.bowling.step();
  if (game.bowling.phase !== shown) showPhase((shown = game.bowling.phase));
  game.view.update();
  game.moveCamera(seconds);
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
