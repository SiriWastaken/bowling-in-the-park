/** How the sounds are mixed. Volumes are 0 to 1, times are in seconds. */
export const audio = {
  /** How far the music goes down while a ball is on its way, and how long that takes. */
  duck: { level: 0.35, time: 0.4 },
  /** Loops change their volume this smoothly. */
  glide: 0.08,
  pins: {
    /** More pins than this at once are not told apart, and only get loud. */
    voices: 12,
    /** At most this many start in one drawn frame. The hardest ones are kept. */
    perFrame: 3,
    /** Every hit is a little higher or lower, up to this share. */
    variety: 0.12,
  },
  /** Speed at which the rolling ball is at full volume, in meters per second. */
  fastRoll: 9,
  /** The ball rolls quieter in the gutter. */
  gutterRoll: 0.4,
  /** Higher off the lane than this, in meters, and the ball does not rumble. */
  hop: 0.03,
  /** Pitch at the slowest time. Following time all the way down would be a growl. */
  slowPitch: 0.6,
};
