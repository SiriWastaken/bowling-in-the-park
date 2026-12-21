/** Colors and camera numbers. Provisional until the art direction is chosen. */
export const graphics = {
  /** Colors of the shading from shadow to light, and whether they run into each other. */
  ramp: { steps: ['#787878', '#c8c8c8', '#ffffff'], isSoft: false },
  sky: '#8fd6d2',
  grass: '#9ac653',
  hills: ['#7fb552', '#6aa650'],
  tree: { trunk: '#9a5b3c', leaves: ['#5fa04e', '#77b255', '#e9a23b'] },
  cloud: '#fff9ec',
  /** The darkest color, a plum. Black looks harsh next to the warm colors. */
  ink: '#43233a',
  /** The width is a share of the distance to the camera, so it looks even near and far. 0 is none. */
  outline: { color: '#43233a', width: 0.0016 },
  lane: { boards: ['#f0b566', '#e8a956'], body: '#b9693a', gutter: '#7c4a4a', marks: '#8c4630' },
  ball: { body: '#2f6f9f', band: '#fff6e3' },
  pin: { body: '#fff6e3', stripe: '#e2483d' },
  /** Sharpness is drawn pixels per screen pixel, at most. Shadows are the size of the shadow map. */
  quality: {
    low: { sharpness: 1, shadows: 0 },
    medium: { sharpness: 1.5, shadows: 2048 },
    high: { sharpness: 2, shadows: 4096 },
  },
  machine: { shell: '#e2574c', inside: '#5c2f45', eye: '#fff6e3', ribbon: '#f7c548' },
  bumper: { rail: '#7a5fc0', stripe: '#fff6e3' },
  obstacles: {
    pot: { clay: '#cf6a3c', soil: '#5c3a2e', leaf: '#4f9d4a', petal: '#f39abb', heart: '#f7c548' },
    hedge: { leaf: '#4c9447', berry: '#e2483d' },
    duck: { body: '#ffd23f', beak: '#ee7f2d', wing: '#f5b82e' },
    roundabout: { deck: '#3f9fae', bars: ['#e2483d', '#f7c548'], hub: '#fff6e3' },
    mud: { wet: '#7a4a2f', shine: '#9a6644' },
    trampoline: { rim: '#2f7fb8', mat: '#43233a', mark: '#f7c548' },
    fan: { shell: '#2f7fb8', blade: '#fff6e3', wind: '#ffffff' },
    booster: { pad: '#3f9fae', arrow: '#f7c548' },
    crate: { wood: '#c98746', frame: '#9a5b2c' },
    fence: { wood: '#fff6e3' },
    star: { body: '#f7c548' },
    hoop: { wire: '#e2483d' },
  },
  aim: {
    soft: '#f7c548',
    hard: '#e2483d',
    shortest: 0.5,
    longest: 2.4,
    /** Meters sideways after one meter at full spin. More than the ball does, so it can be seen. */
    bend: 0.07,
  },
  /** `from` is where the sun is: right, up and towards the player. */
  light: {
    from: [-10, 14, 8],
    sun: '#fff0cf',
    sunPower: 2.6,
    sky: '#d9f3ee',
    ground: '#c9a86a',
    fill: 1.5,
  },
  /** The camera shakes when pins are hit hard. Never with reduced motion. */
  shake: {
    /** Meters, and degrees, at the very most. */
    move: 0.05,
    turn: 1.1,
    /** Seconds until it is still again after the hardest hit. */
    fade: 0.7,
  },
  camera: {
    fov: 38,
    near: 0.1,
    far: 300,
    /** Above the lane, and behind the ball. */
    height: 1.55,
    behind: 3.2,
    /** Degrees it looks down. */
    tilt: 8,
    /** How quickly it catches up. Higher is snappier. */
    ease: 5,
    /** The ball is this close to the head pin when the camera leaves it for the pins. */
    leave: 5,
    /**
     * Where it stands for the pins, and for a replay, and what it looks at. Meters from the head
     * pin: to the right, up from the lane, and back towards the player.
     */
    deck: { from: [0.45, 1.05, 3.3], to: [0, 0.42, -0.3] },
    replay: { from: [-0.42, 0.24, 1.9], to: [0.06, 0.22, -0.35] },
    /** On a screen narrower than this, those two step back, up to this many times as far. */
    narrow: { aspect: 0.8, farthest: 1.75 },
  },
};
