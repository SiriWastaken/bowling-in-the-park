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
};
