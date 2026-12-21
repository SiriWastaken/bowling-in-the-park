/** Slow motion, replays and shaking. Seconds are game time unless it says otherwise. */
export const feel = {
  /** When a strike or a split is on its way, time slows down around the moment the pins are hit. */
  slow: {
    /** Speed of time at its slowest. */
    speed: 0.25,
    /** It starts slowing this long before the hit, */
    lead: 0.15,
    /** stays slow this long after it, */
    hold: 0.3,
    /** and takes this long to speed up again. */
    recover: 0.4,
  },
  /** Something running into a pin. Measured by how much the pin's speed changes, in meters per second. */
  impact: {
    /** Anything less is only a wobble. */
    softest: 0.35,
    /** From here on it is a hard hit. */
    heavy: 2.5,
    /** This hard or harder counts in full. The ball hitting the first pin comes close. */
    full: 9,
  },
  /** Strikes and splits are shown again from another side. */
  replay: {
    /** How long the result stays up first. Has to be less than `physics.rack.pause`. */
    wait: 1,
    /** Speed of time. */
    speed: 0.4,
    /** It shows this much before the hit and this much after it. */
    before: 0.5,
    after: 1.3,
  },
};
