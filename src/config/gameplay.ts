/** How the controls feel. */
export const gameplay = {
  pull: {
    /** Pulling back this share of the screen height is full power. */
    fullPower: 0.35,
    /** Shorter pulls than this put the ball back down. */
    cancel: 0.03,
    /** Degrees of aim for a sideways pull of one screen height. */
    aim: 12,
    /** A pull that bows out less than this share of its length is meant to be straight. */
    straight: 0.06,
    /** Bowing out this much is full spin. */
    fullSpin: 0.25,
  },

  /** Lining up with keys or a controller, at normal sensitivity. */
  launch: {
    /** Meters per second. */
    slideSpeed: 0.6,
    /** Degrees per second. */
    aimSpeed: 2.5,
    /** Share of full spin per second. */
    spinSpeed: 1.2,
    /** Seconds of holding from no power to full. */
    chargeTime: 1.6,
    /** Seconds for the one-handed power meter to go up and come back down. */
    swingTime: 3,
  },

  pad: {
    /** Sticks rarely rest at exactly zero. Anything below this counts as the middle. */
    deadZone: 0.15,
    /** How far down a button or trigger has to be. */
    press: 0.3,
  },

  players: {
    most: 8,
    nameLength: 12,
    /** One ball color each, picked to stay apart from each other. Always shown next to a name. */
    colors: [
      { name: 'blue', value: '#2f7fb8' },
      { name: 'red', value: '#e2483d' },
      { name: 'yellow', value: '#f7c548' },
      { name: 'purple', value: '#8a5fbf' },
      { name: 'green', value: '#4f9d4a' },
      { name: 'orange', value: '#ee7f2d' },
      { name: 'pink', value: '#f39abb' },
      { name: 'plum', value: '#5c3a52' },
    ],
    /**
     * The same places in the list for the colorblind-safe setting. Found by searching for the set
     * whose closest pair stays furthest apart with any kind of color blindness.
     */
    safeColors: [
      { name: 'indigo', value: '#3733a4' },
      { name: 'brick', value: '#8b170f' },
      { name: 'lemon', value: '#fafa90' },
      { name: 'violet', value: '#b15dec' },
      { name: 'green', value: '#339073' },
      { name: 'gold', value: '#e9ae0f' },
      { name: 'ice', value: '#9cccd3' },
      { name: 'navy', value: '#0f0f41' },
    ],
  },
};
