const PINS = 10;
const FRAMES = 10;

/** How many pins each throw knocked over, in order, for one player's game. */
export type Rolls = readonly number[];

/** The pins a frame's next throw is aimed at, and whether they were just set. */
function rackAfter(frame: Rolls): { up: number; fresh: boolean } {
  let rack = { up: PINS, fresh: true };
  for (const pins of frame) {
    const up = rack.up - pins;
    rack = up === 0 ? { up: PINS, fresh: true } : { up, fresh: false };
  }
  return rack;
}

/** Whether a frame needs no more throws. */
function isDone(frame: Rolls, index: number): boolean {
  const [first = 0, second = 0] = frame;
  const cleared = first + second >= PINS;
  if (index < FRAMES - 1) return cleared || frame.length === 2;
  // Clearing the pins in the last frame earns a third throw.
  return frame.length === (cleared ? 3 : 2);
}

/** Splits a game into frames. The last one may be unfinished. */
export function toFrames(rolls: Rolls): number[][] {
  const frames: number[][] = [];
  for (const pins of rolls) {
    const last = frames.at(-1);
    if (last && !isDone(last, frames.length - 1)) last.push(pins);
    else frames.push([pins]);
  }
  return frames;
}

/** How many frames are finished. */
export const framesDone = (rolls: Rolls): number =>
  toFrames(rolls).filter((frame, i) => isDone(frame, i)).length;

export const isGameOver = (rolls: Rolls): boolean => framesDone(rolls) === FRAMES;

/** The pins the next throw is aimed at, and whether they were just set. */
export function nextRack(rolls: Rolls) {
  const frames = toFrames(rolls);
  const last = frames.at(-1);
  return rackAfter(last && !isDone(last, frames.length - 1) ? last : []);
}

/** Adds a throw to a game. Throws an error for anything that could not have happened. */
export function addRoll(rolls: Rolls, pins: number): Rolls {
  if (isGameOver(rolls)) throw new RangeError('The game is over');
  if (!Number.isInteger(pins)) throw new TypeError(`A throw needs a pin count, not ${pins}`);
  const { up } = nextRack(rolls);
  if (pins < 0 || pins > up) throw new RangeError(`Cannot knock over ${pins} of ${up} pins`);
  return [...rolls, pins];
}

/**
 * The running total after each frame. A strike adds the next two throws and a spare the next one,
 * so a total is null until those have been thrown.
 */
export function totals(rolls: Rolls): (number | null)[] {
  let total: number | null = 0;
  let start = 0;
  return toFrames(rolls).map((frame, i) => {
    const [first = 0, second = 0] = frame;
    const cleared = first + second >= PINS;
    // The last frame counts its own extra throws, and there are never more than three.
    const counted = rolls.slice(start, start + (cleared ? 3 : 2));
    const ready = isDone(frame, i) && counted.length === (cleared ? 3 : 2);
    start += frame.length;
    total = total === null || !ready ? null : total + counted.reduce((a, b) => a + b, 0);
    return total;
  });
}

/** How a frame is written on a scoreboard: X for a strike, / for a spare and - for a miss. */
export function marksFor(frame: Rolls): string[] {
  return frame.map((pins, i) => {
    const { up, fresh } = rackAfter(frame.slice(0, i));
    if (pins === up) return fresh ? 'X' : '/';
    return pins === 0 ? '-' : String(pins);
  });
}
