/** Specifications are published in inches. */
const inch = 0.0254;

/**
 * Every number the simulation uses. Meters, kilograms, seconds, degrees.
 *
 * Numbers marked USBC come from the Equipment Specifications and Certifications Manual, March 2026.
 *
 * The lane runs along -z. The foul line is z = 0, the lane surface is y = 0 and x = 0 is the
 * middle of the lane.
 */
export const physics = {
  /** Length of one physics step. Smaller is steadier and slower. */
  timestep: 1 / 120,
  /** The most time one drawn frame may simulate, so a slow computer slows down and never freezes. */
  maxFrameTime: 0.1,
  gravity: 9.81,

  lane: {
    /** Foul line to the head pin. USBC: 60 feet. */
    length: 720 * inch,
    /** USBC: 41 1/2 inches. */
    width: 41.5 * inch,
    /** Floor in front of the foul line, where the ball starts. */
    approach: 3,
    /** Last row of pins to the pit. USBC: 3 inches. */
    tail: 3 * inch,
    /** Bare lane. USBC: at most 0.29. Studies of ball motion use about 0.2. */
    friction: 0.2,
    /** An estimate. */
    restitution: 0.3,
    /** The oiled front of the lane, where a ball slides more than it rolls. */
    oil: { length: 480 * inch, friction: 0.04 },
  },
  gutter: {
    /** USBC: 9 1/4 inches. */
    width: 9.25 * inch,
    /** USBC: 3 1/2 inches beside the back row. Real gutters start shallower. */
    depth: 3.5 * inch,
  },
  /** Rails that fill the gutters when they are up. An estimate: soft enough to not shoot the ball back. */
  bumpers: { height: 0.16, friction: 0.1, restitution: 0.45 },
  /** The machine around the pins. Its floor is the ground the lane stands on. */
  pit: {
    length: 1.2,
    depth: 0.35,
    /** How far the side walls reach in front of the head pin. USBC: up to 15 inches. */
    lead: 15 * inch,
    /** Lane surface to the ceiling, which keeps flying pins inside. */
    ceiling: 0.8,
    wall: 0.12,
    /** The floor and the rear cushion, which has to stop pins from coming back. */
    friction: 0.8,
    restitution: 0.05,
    /** The side walls, which send pins back across the lane. An estimate: the closest published
     * figure is the 0.66 USBC measured on a well braced gutter. */
    kickback: { friction: 0.3, restitution: 0.63 },
  },
  /** The park floor, which catches anything that leaves the lane. */
  ground: { reach: 60, thickness: 1 },
  ball: {
    /** USBC: 8.5 to 8.595 inches across. */
    radius: 4.27 * inch,
    /** 15 pounds. USBC allows up to 16. */
    mass: 6.8,
    /** USBC: at most 0.32. */
    friction: 0.3,
    /** USBC: 0.65 to 0.75. */
    restitution: 0.7,
    /** Where it waits, measured back from the foul line. */
    start: 0.4,
  },
  pins: {
    /** Center to center. USBC: 12 inches. */
    spacing: 12 * inch,
    /** USBC: 3 pounds 8 ounces, give or take 2 ounces. */
    mass: 1.588,
    /** Height of the center of gravity. USBC: 5 25/32 inches. */
    balance: 5.781 * inch,
    /**
     * How hard a pin is to tip and to twirl, as a radius of gyration squared. USBC gives 13.9
     * square inches for tipping. The other one is worked out from the outline.
     */
    gyration: { tip: 13.9 * inch ** 2, twirl: 1.89 * inch ** 2 },
    /** Height of the narrowest point. Has to match a row in the outline. */
    neck: 10 * inch,
    /** The flat part it stands on. Matches the first rows of the outline. */
    foot: { radius: (2.031 / 2) * inch, height: 0.156 * inch },
    /** An estimate. USBC does not publish one. */
    friction: 0.3,
    /** USBC: 0.67, give or take 0.065. */
    restitution: 0.67,
    /** Points around each ring of the collision shape. More is rounder and slower. */
    sides: 16,
    /** Slows the endless rolling a perfectly round pin would do. */
    spinDamping: 0.4,
    /**
     * The outline of a pin from its base up. The drawing and the collision shape both use it, so
     * what you see is what the ball hits. USBC: heights and diameters in inches, and the top is an
     * arc with a radius of 1.273.
     */
    profile: [
      [0, 2.031],
      [0.156, 2.25],
      [0.75, 2.828],
      [2.25, 3.906],
      [3.375, 4.51],
      [4.5, 4.766],
      [5.875, 4.563],
      [7.25, 3.703],
      [8.625, 2.472],
      [9.375, 1.965],
      [10, 1.797],
      [10.875, 1.87],
      [11.75, 2.094],
      [12.625, 2.406],
      [13.5, 2.547],
      [14.3, 2.273],
      [14.7, 1.642],
      [14.9, 0.989],
      [15, 0],
    ].map(([height = 0, diameter = 0]) => ({ y: height * inch, r: (diameter / 2) * inch })),
  },

  throw: {
    minSpeed: 4,
    maxSpeed: 11,
    /** Degrees left or right of straight. */
    maxAngle: 4,
    /**
     * Turns per second around the direction of travel at full spin, which is what makes it hook. At
     * a normal speed the ball drifts a third of the lane on its way to the pins.
     */
    maxSpin: 1.2,
    /** 1 would make half the spin hook half as much. Higher makes a little spin do less. */
    spinCurve: 1.5,
    /** How much of a full roll the ball leaves the hand with. 0 slides, 1 rolls. */
    roll: 0.6,
  },

  /** When a pin counts as down. A pin that slid but still stands does not. */
  fallen: {
    /** Degrees away from upright. */
    tilt: 20,
    /** How far its base is below the lane, for pins that drop into a gutter or the pit. */
    drop: 0.04,
  },

  /** A throw is over once nothing that matters has moved for `quietTime`. */
  settle: {
    speed: 0.03,
    spin: 0.3,
    quietTime: 0.6,
    /** A ball that comes forward slower than this is not going to make it. */
    crawl: 0.3,
    /** Stop waiting after this long, even if a pin is still wobbling. */
    timeLimit: 15,
  },

  /** The pinsetter. */
  rack: {
    /** How long the result stays up before the pins are cleared. */
    pause: 1.8,
    /** Height new pins come down from. High enough to start out of sight. */
    lift: 0.9,
    lowerTime: 0.9,
  },
};
