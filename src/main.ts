import { createCues } from './audio/cues';
import { createSound } from './audio/sound';
import { gameplay } from './config/gameplay';
import { bindingsFor, standardBindings } from './input/gamepad';
import { listenToKeyboard } from './input/keyboard';
import { connectedPads, createPadReader } from './input/pads';
import { createThrower } from './input/thrower';
import { Bumpers } from './modes/bumpers';
import { Classic } from './modes/classic';
import { ParkRules } from './modes/park-rules';
import { Practice } from './modes/practice';
import { Tutorial } from './modes/tutorial';
import { createAimArrow } from './render/aim';
import { createCameraman, laneXAt } from './render/camera';
import { createPark } from './render/park';
import { createStage } from './render/stage';
import { createView } from './render/view';
import { mixSeeds } from './obstacles/random';
import { createPlayer, type Match } from './rules/match';
import { defaultSettings, openSettings } from './settings';
import { Bowling, loadPhysics, type Phase } from './sim/bowling';
import { Director } from './sim/director';
import { listenForPresses } from './ui/clicks';
import { createControllerSettings } from './ui/controller';
import { createFinish } from './ui/finish';
import { hintFor } from './ui/hints';
import { createAbout, createMenu, createPause } from './ui/menu';
import { listenForArrows, openMenu, pressFocused, stepFocus, stepValue } from './ui/navigate';
import { createResult } from './ui/result';
import { drawScoreboard } from './ui/scoreboard';
import { createSettingsPanel } from './ui/settings';
import { createSetup, type Mode } from './ui/setup';

function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The page has no ${selector}`);
  return element;
}

const canvas = find<HTMLCanvasElement>('#game');
const board = find('#board');
const hint = find('#hint');
const pauseButton = find('#pause');
const skipButton = find('#skip');
const againButton = find('#again');
const replayTag = find('#replay');
const quietNote = find('#quiet');
const menuScreen = find('#menu');
const setupScreen = find<HTMLFormElement>('#setup');
const pausePanel = find<HTMLDialogElement>('#paused');
const aboutPanel = find<HTMLDialogElement>('#about');
const settingsPanel = find<HTMLDialogElement>('#settings');
const resultPlace = find('#result');
const result = createResult(resultPlace);

const settings = openSettings(() => localStorage, {
  ...defaultSettings,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
});
const colors = () =>
  settings.current.colorSafe ? gameplay.players.safeColors : gameplay.players.colors;

const sound = createSound();
const cues = createCues(sound);
settings.watch(sound.setVolumes);
// Browsers only count some of these as pressing something, and they do not agree on which.
for (const press of ['pointerup', 'click', 'keydown']) addEventListener(press, sound.wake);
document.addEventListener('visibilitychange', () => sound.rest(document.hidden));

const stage = createStage(canvas);
const park = createPark();
stage.add(park.group);
await loadPhysics();

/** What is being played, or null in the menus. */
let game: Classic | Practice | null = null;

/** Whether a throw is worth slowing down for. */
function deservesMore(standing: boolean[]): boolean {
  const call = game?.bowler ? game.preview(standing).call : null;
  return call === 'strike' || call === 'split';
}

/** The tutorial has enough to say already. */
const wantsReplay = () => settings.current.replays && !(game instanceof Tutorial);

/** A lane and everything that depends on its measurements. */
function openLane() {
  const bowling = new Bowling({
    judge: (standing, points) => game?.judge(standing, points) ?? true,
    course: () => (game instanceof Classic ? game.course : []),
    hasBumpers: game instanceof Classic && game.hasBumpers,
  });
  const view = createView(bowling);
  stage.add(view.group);
  const director = new Director(bowling, { deserves: deservesMore, wantsReplay });
  return { bowling, view, director, moveCamera: createCameraman(stage.camera) };
}

let lane = openLane();
let shown: Phase = lane.bowling.phase;

const arrow = createAimArrow();
stage.add(arrow.group);

function renewLane() {
  stage.remove(lane.view.group);
  lane.director.dispose();
  lane.bowling.dispose();
  lane = openLane();
  shown = lane.bowling.phase;
}

const isPaused = () => document.querySelector('dialog[open]') !== null;
const isPlaying = () => game !== null && openMenu() === null;
const canThrow = () =>
  isPlaying() &&
  lane.bowling.phase === 'ready' &&
  !lane.director.isReplaying &&
  Boolean(game?.bowler);
/** The tutorial has enough to say already, and after the last throw the winner is on the screen. */
const canReplay = () => isPlaying() && !(game instanceof Tutorial) && lane.director.canReplay;

const keyboard = listenToKeyboard(isPlaying);
const thrower = createThrower({
  canvas,
  keyboard,
  laneXAt: (clientX) => laneXAt(stage.camera, clientX),
  settings: () => settings.current,
});

/** Shows one screen, or none while playing. */
function show(screen: HTMLElement | null) {
  for (const each of [menuScreen, setupScreen]) each.hidden = each !== screen;
  finish.hide();
  thrower.reset();
  if (screen) stepFocus(screen, 0);
  // Otherwise the space bar would press the button that was clicked last.
  else canvas.focus();
}

function play(next: Classic | Practice) {
  if (game instanceof ParkRules) game.dispose();
  game = next;
  renewLane();
  show(null);
  nextBowler();
  showPhase(shown);
}

function leaveGame(screen: HTMLElement) {
  if (game instanceof ParkRules) game.dispose();
  game = null;
  renewLane();
  showPhase(shown);
  show(screen);
}

const alone = (): Match => [createPlayer('You', colors()[0]?.value ?? '')];

/** Adding `?seed=5` to the address always brings the same obstacles. */
const newSeed = () =>
  Number(new URLSearchParams(location.search).get('seed') ?? NaN) || mixSeeds(Date.now());

/** The same players with nothing scored yet. */
const rematch = () => {
  if (game instanceof Classic) play(game.again());
};

const newGame = (match: Match, mode: Mode): Classic => {
  if (mode === 'park') return new ParkRules(match, newSeed());
  return mode === 'bumpers' ? new Bumpers(match) : new Classic(match);
};

/** Where to go after the tutorial. */
let afterTutorial = setupScreen as HTMLElement;

function playTutorial(next: HTMLElement) {
  afterTutorial = next;
  play(new Tutorial(alone()));
}

function endTutorial() {
  settings.change({ tutorialSeen: true });
  leaveGame(afterTutorial);
}
skipButton.onclick = () => (lane.director.isReplaying ? stopReplay() : endTutorial());

const finish = createFinish(find('#finish'), rematch, () => leaveGame(setupScreen));

const openSettingsPanel = () => {
  controller.draw();
  settingsPanel.showModal();
};
createMenu(menuScreen, {
  play: () => (settings.current.tutorialSeen ? show(setupScreen) : playTutorial(setupScreen)),
  practice: () => play(new Practice(alone())),
  settings: openSettingsPanel,
  about: () => aboutPanel.showModal(),
});
const setup = createSetup(setupScreen, {
  start: (match, mode) => play(newGame(match, mode)),
  back: () => show(menuScreen),
  colors,
});
const pauseMenu = createPause(pausePanel, {
  skip: () => {
    pausePanel.close();
    endTutorial();
  },
  settings: openSettingsPanel,
  quit: () => {
    pausePanel.close();
    leaveGame(menuScreen);
  },
});
createAbout(aboutPanel, () => {
  aboutPanel.close();
  playTutorial(menuScreen);
});
const controller = createControllerSettings(createSettingsPanel(settingsPanel, settings), settings);

function pause() {
  if (!isPlaying()) return;
  thrower.reset();
  pauseMenu.showSkip(game instanceof Tutorial);
  pausePanel.showModal();
}
pauseButton.onclick = pause;
pausePanel.addEventListener('close', () => {
  if (!game) return;
  thrower.reset();
  canvas.focus();
});
// While a button is being chosen, Escape only stops that.
settingsPanel.addEventListener('cancel', (event) => {
  if (!controller.isListening) return;
  event.preventDefault();
  controller.stop();
});
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (isPlaying()) {
    event.preventDefault();
    pause();
  } else if (openMenu() === setupScreen) setup.goBack();
});

/** Shows the last throw again. Whatever is being lined up starts over, or it would go off by itself. */
function watchAgain() {
  if (!canReplay()) return;
  lane.director.replay();
  thrower.reset();
  canvas.focus();
}
function stopReplay() {
  if (!lane.director.isReplaying) return;
  lane.director.stopReplay();
  thrower.reset();
}
againButton.onclick = watchAgain;
// Any of the usual ways to go on skips a replay. This has to come before the pointer lines up the ball.
canvas.addEventListener('pointerdown', stopReplay, { capture: true });
addEventListener('keydown', ({ key, code, repeat, ctrlKey, metaKey, altKey }) => {
  if (!isPlaying() || repeat || ctrlKey || metaKey || altKey) return;
  if (code === 'KeyR' && !lane.director.isReplaying) watchAgain();
  else if (code === 'KeyR' || key === ' ' || key === 'Enter') stopReplay();
});
// Keys and buttons let go somewhere else are never reported, which would throw the ball.
addEventListener('blur', pause);
addEventListener('gamepaddisconnected', () => {
  if (thrower.device === 'pad') pause();
  controller.draw();
});
addEventListener('gamepadconnected', controller.draw);
listenForArrows();
listenForPresses((isBack) => sound.play(isBack ? 'ui-back' : 'ui-click'));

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
  board.hidden = !(game instanceof Classic);
  board.classList.toggle('over', phase === 'ready' && game?.turn === null);
  pauseButton.hidden = !game;
  skipButton.hidden = !(game instanceof Tutorial);
  if (phase === 'settled' && game?.last) {
    result.show(game.last, lane.bowling.standing);
    drawScoreboard(board, game.match, marked);
  } else {
    result.clear();
  }
  if (phase === 'racking') nextBowler();
  if (phase !== 'ready') return;
  if (game instanceof Tutorial && !game.lesson) endTutorial();
  else if (game && !game.bowler) {
    pauseButton.hidden = true;
    finish.show(game.match);
  }
}

/** Swaps the result for the word Replay while one is on, with a way to skip it. */
function showReplay() {
  againButton.hidden = !canReplay();
  const isOn = lane.director.isReplaying;
  if (replayTag.hidden !== isOn) return;
  replayTag.hidden = !isOn;
  resultPlace.hidden = isOn;
  skipButton.hidden = !isOn && !(game instanceof Tutorial);
}

/** Tells the bowler what to do, in the words of whatever they are holding. */
function showHint() {
  hint.hidden = !canThrow();
  if (hint.hidden || !game) return;
  const pad = connectedPads()[0];
  const text = hintFor({
    device: thrower.device,
    stage: thrower.stage,
    lesson: game instanceof Tutorial ? game.lesson : null,
    bindings: (pad && bindingsFor(pad, settings.current.pads)) ?? standardBindings,
    isStandard: pad?.mapping === 'standard',
  });
  const name = game.match.length > 1 ? game.bowler?.name : null;
  const words = name ? `${name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}` : text;
  if (hint.textContent !== words) hint.textContent = words;
}

settings.watch(({ quality, reducedMotion, time }) => {
  stage.setQuality(quality);
  stage.setTime(time);
  park.setTime(time);
  document.documentElement.classList.toggle('still', reducedMotion);
});
let palette = colors();
settings.watch(() => {
  const before = palette;
  palette = colors();
  if (palette === before) return;
  setup.draw();
  if (!game) return;
  // Everyone keeps their place in the list of colors.
  game.match = game.match.map((player) => {
    const place = before.findIndex(({ value }) => value === player.color);
    return { ...player, color: palette[place]?.value ?? player.color };
  });
  drawScoreboard(board, game.match, marked);
  if (game.bowler) lane.view.setBallColor(game.bowler.color);
});

if (new URLSearchParams(location.search).has('dev')) {
  const { openPanel } = await import('./dev/panel');
  // New measurements need a new lane, and the game starts over with it.
  openPanel(() => (game instanceof Classic ? rematch() : renewLane()));
}

const readPads = createPadReader();

/** Moves through menus with a controller, and returns what it asks of a throw. */
function usePad(seconds: number) {
  controller.update(seconds);
  const news = readPads(settings.current.pads, seconds);
  if (!news || controller.isListening) return null;
  // Not every browser counts a controller button as pressing something. If this one does not, say so.
  if (news.confirm && !sound.isPlaying) {
    sound.wake();
    quietNote.hidden = false;
  }
  const menu = openMenu();
  if (!menu) {
    if (news.pause) pause();
    if (news.replay && !lane.director.isReplaying) watchAgain();
    else if (news.replay || news.confirm) stopReplay();
    return news.controls;
  }
  if (news.down) stepFocus(menu, news.down);
  if (news.across) stepValue(news.across);
  if (news.confirm) pressFocused(menu);
  if (news.back || (news.pause && menu === pausePanel)) {
    if (menu instanceof HTMLDialogElement) menu.close();
    else if (menu === setupScreen) setup.goBack();
  }
  return null;
}

function aim(pad: ReturnType<typeof usePad>, seconds: number) {
  if (!canThrow()) {
    thrower.ignore();
    return arrow.show(null);
  }
  const { x, aim: aimed, thrown } = thrower.update(pad, seconds);
  lane.bowling.aimFrom(x);
  if (game instanceof Tutorial) game.slid(x);
  arrow.show(aimed);
  if (!thrown) return;
  lane.director.throwBall(thrown);
  cues.threw();
  if (game instanceof Tutorial) game.threw(thrown);
  thrower.reset();
}

let last = performance.now();

function frame(now: number) {
  const seconds = (now - last) / 1000;
  last = now;
  if (game instanceof ParkRules) game.prepare();
  aim(usePad(seconds), seconds);
  if (!isPaused()) lane.director.advance(seconds);
  cues.frame(lane.bowling, lane.director, isPaused());
  if (lane.bowling.phase !== shown) {
    shown = lane.bowling.phase;
    showPhase(shown);
    cues.phase(shown);
    if (shown === 'settled' && game?.last) cues.result(game.last.call);
  }
  if (sound.isPlaying) quietNote.hidden = true;
  showReplay();
  showHint();
  const { moment, impacts, scene } = lane.director;
  lane.moveCamera(
    {
      phase: lane.bowling.phase,
      ballZ: lane.view.update(moment, isPaused() ? 0 : seconds, settings.current.reducedMotion),
      replay: scene,
    },
    impacts,
    seconds,
    settings.current.reducedMotion,
  );
  if (!settings.current.reducedMotion) park.update(seconds);
  stage.render();
  requestAnimationFrame(frame);
}
sound.loop('ambience-park', 1);
sound.loop('music-loop', 1);
show(menuScreen);
requestAnimationFrame(frame);
