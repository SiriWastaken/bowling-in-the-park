/**
 * Every number the simulation uses. Meters, kilograms, seconds, degrees.
 *
 * The lane runs along -z. The foul line is z = 0, the lane surface is y = 0 and x = 0 is the
 * middle of the lane. Sizes start from real bowling and may be bent where that is more fun.
 */
export const physics = {
  /** Length of one physics step. Smaller is steadier and slower. */
  timestep: 1 / 120,
  /** The most time one drawn frame may simulate, so a slow computer slows down and never freezes. */
  maxFrameTime: 0.1,
  gravity: 9.81,
};
