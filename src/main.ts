import { createStage } from './render/stage';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('The page has no #game canvas');

const stage = createStage(canvas);

function frame() {
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
