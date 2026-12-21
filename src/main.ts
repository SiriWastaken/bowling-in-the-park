import { listenToPointer } from './input/pointer';
import { Classic } from './modes/classic';
import { createAimArrow } from './render/aim';
import { followBall, laneXAt } from './render/camera';
import { createStage } from './render/stage';
import { createView } from './render/view';
import { createPlayer, type Match } from './rules/match';
import { limitThrow } from './sim/ball';
import { defaultSettings, openSettings } from './settings';
import { Bowling, loadPhysics, type Phase } from './sim/bowling';
import { createClock } from './sim/clock';
import { createFinish } from './ui/finish';
import { createResult } from './ui/result';
import { drawScoreboard } from './ui/scoreboard';
import { createSetup } from './ui/setup';

function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The page has no ${selector}`);
  return element;
}

const canvas = find<HTMLCanvasElement>('#game');
const board = find('#board');
const hint = find('#hint');
const setup = find<HTMLFormElement>('#setup');
const result = createResult(find('#result'));

const settings = openSettings(() => localStorage, {
  ...defaultSettings,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
});

const stage = createStage(canvas);
settings.watch(({ quality, reducedMotion }) => {
  stage.setQuality(quality);
  document.documentElement.classList.toggle('still', reducedMotion);
});
await loadPhysics();

/** The game being played, or null while the players are being chosen. */
let game: Classic | null = null;

/** A lane and everything that depends on its measurements. */
function openLane() {
  const bowling = new Bowling((standing) => game?.judge(standing) ?? true);
  const view = createView(bowling);
  stage.add(view.group);
  return { bowling, view, moveCamera: followBall(stage.camera, bowling) };
}

let lane = openLane();
let shown: Phase = lane.bowling.phase;

function renewLane() {
  stage.remove(lane.view.group);
  lane.bowling.dispose();
  lane = openLane();
  shown = lane.bowling.phase;
}

function start(match: Match) {
  game = new Classic(match);
  renewLane();
  setup.hidden = true;
  board.hidden = false;
  finish.hide();
  nextBowler();
  showPhase(shown);
}

/** The same players with nothing scored yet. */
const rematch = () => game && start(game.match.map(({ name, color }) => createPlayer(name, color)));

const finish = createFinish(find('#finish'), rematch, () => {
  game = null;
  finish.hide();
  board.hidden = true;
  setup.hidden = false;
});

createSetup(setup, start);

/** Whose line is marked on the scoreboard. Moves on once the pins are being set again. */
let marked: number | null = null;

/** Hands the ball to whoever is up. */
function nextBowler() {
  if (!game) return;
  marked = game.turn;
  drawScoreboard(board, game.match, marked);
  if (game.bowler) lane.view.setBallColor(game.bowler.color);
}

/** Keeps the page in step with the lane. */
function showPhase(phase: Phase) {
  board.classList.toggle('over', phase === 'ready' && game?.turn === null);
  hint.hidden = phase !== 'ready' || !game?.bowler;
  if (!game) return;
  if (phase === 'settled' && game.last) {
    result.show(game.last, lane.bowling.standing);
    drawScoreboard(board, game.match, marked);
  } else {
    result.clear();
  }
  if (phase === 'racking') nextBowler();
  if (phase !== 'ready') return;
  if (!game.bowler) finish.show(game.match);
  else if (game.match.length > 1) hint.textContent = `${game.bowler.name}, pull back and let go`;
  else hint.textContent = 'Pull back and let go';
}

if (new URLSearchParams(location.search).has('dev')) {
  const { openPanel } = await import('./dev/panel');
  // New measurements need a new lane, and the game starts over with it.
  openPanel(() => (game ? rematch() : renewLane()));
}

const arrow = createAimArrow();
stage.add(arrow.group);

const canThrow = () => lane.bowling.phase === 'ready' && Boolean(game?.bowler);

listenToPointer(canvas, {
  slide: (clientX) => {
    if (canThrow()) lane.bowling.aimFrom(laneXAt(stage.camera, clientX));
  },
  pull: (pull) => {
    const aiming = pull && canThrow();
    arrow.show(aiming ? limitThrow({ x: lane.bowling.ball.translation().x, ...pull }) : null);
  },
  release: (pull) => {
    if (canThrow()) lane.bowling.throwBall({ x: lane.bowling.ball.translation().x, ...pull });
  },
});

const stepsFor = createClock();
let last = performance.now();

function frame(now: number) {
  const seconds = (now - last) / 1000;
  last = now;
  for (let i = stepsFor(seconds); i > 0; i--) lane.bowling.step();
  if (lane.bowling.phase !== shown) showPhase((shown = lane.bowling.phase));
  lane.view.update();
  lane.moveCamera(seconds, settings.current.reducedMotion);
  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
