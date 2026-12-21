/**
 * Everything about the things that get in the way in Park Rules. Meters, kilograms, seconds, degrees.
 *
 * `cost` is how much of a frame's budget one takes, and `from` the first frame it can turn up in.
 */
export const obstacles = {
  /** Difficulty of the first frame, and how much is added for every one after it. */
  budget: { first: 1, perFrame: 0.8 },
  /** Obstacles stand in rows across the lane, one in each. Distances from the foul line. */
  rows: { first: 4, last: 14, count: 6 },
  /** The ball always has this much room to get past, as a multiple of its width. */
  room: 1.3,

  /** Stand still. */
  pot: { cost: 1, from: 1, radius: 0.12, height: 0.3 },
  hedge: { cost: 2, from: 2, width: 0.42, height: 0.26, depth: 0.24 },
  /** Move. */
  duck: {
    cost: 2,
    from: 2,
    radius: 0.13,
    height: 0.32,
    /** How far it goes to each side of the middle, and how long there and back takes. */
    reach: 0.38,
    period: 5,
  },
  roundabout: {
    cost: 3,
    from: 4,
    /** Middle to the end of a bar. */
    radius: 0.24,
    height: 0.15,
    /** Seconds for one turn. */
    period: 4,
  },
  /** Change how the ball rolls. */
  mud: {
    cost: 1,
    from: 1,
    width: 0.6,
    length: 1.3,
    /** Share of its speed the ball loses in each meter. */
    drag: 0.16,
  },
  trampoline: {
    cost: 1,
    from: 1,
    radius: 0.24,
    /** Upwards, in meters per second. Enough to clear a hedge. */
    kick: 2.5,
  },
  /** Push the ball. */
  fan: {
    cost: 2,
    from: 3,
    /** Length of lane the wind blows across. */
    length: 2,
    /** Meters per second, per second. */
    push: 0.6,
  },
  booster: { cost: 1, from: 1, width: 0.36, length: 0.8, push: 16, fastest: 12 },
  /** Break. The ball keeps the `keeps` share of its speed. */
  crate: { cost: 1, from: 1, width: 0.26, keeps: 0.85, need: 0 },
  fence: {
    cost: 2,
    from: 3,
    width: 0.62,
    height: 0.24,
    depth: 0.05,
    keeps: 0.85,
    /** Slower than this, in meters per second, and it holds. */
    need: 7,
  },
  /** Give points. */
  star: { cost: 0, from: 1, radius: 0.12, points: 5 },
  hoop: { cost: 0, from: 1, width: 0.42, height: 0.44, post: 0.014, points: 10 },

  /** How bouncy and slippery the solid ones are. */
  surface: { friction: 0.2, restitution: 0.45 },
  /** A change of speed this big while touching one counts as running into it. */
  bump: 0.6,
};
