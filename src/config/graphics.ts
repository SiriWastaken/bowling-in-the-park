/** How the park is lit and what is behind it. */
interface Hour {
  /** Where the light comes from: right, up and towards the player. */
  from: [number, number, number];
  light: string;
  power: number;
  /** What fills the shadows, from above and from below. */
  above: string;
  below: string;
  fill: number;
  /** The sheets of the sky, from the outermost to the sun. */
  sky: string[];
  /** Where the sun is, in meters from the horizon behind the machine: right and up. */
  sunAt: [number, number];
  /** From the nearest to the farthest. */
  hills: string[];
  clouds: string;
}

const noon: Hour = {
  from: [-8, 15, 9],
  light: '#fff4dc',
  power: 2.55,
  above: '#dff1ff',
  below: '#e6d3a4',
  fill: 1.5,
  sky: ['#2f86d8', '#3f9fe6', '#5fbcf0', '#86d6f2', '#b4ebe6', '#ffe9a0', '#ffc93c'],
  sunAt: [-40, 27],
  hills: ['#2fae7a', '#23a3a8', '#5b8fe0', '#a58be6'],
  clouds: '#fffaf0',
};

const sunset: Hour = {
  from: [-13, 10, 9],
  light: '#ffd3a0',
  power: 2.5,
  above: '#ffc9d8',
  below: '#d08a8a',
  fill: 1.45,
  sky: ['#4b3fa0', '#8a43b0', '#d6488f', '#f5605f', '#ff9143', '#ffc64a', '#fff3b8'],
  sunAt: [0, 19],
  hills: ['#1f8a7a', '#5a4db0', '#b0429a', '#f0577a'],
  clouds: '#ffd9c0',
};

/** Colors and camera numbers. Everything looks as if it were cut from colored paper. */
export const graphics = {
  times: { noon, sunset },
  /** Shading from shadow to light, in flat steps. */
  ramp: ['#83789c', '#d9cbd2', '#ffffff', '#ffffff'],
  sky: '#8fd6d2',
  grass: '#9ac653',
  hills: ['#7fb552', '#6aa650'],
  tree: { trunk: '#9a5b3c', leaves: ['#5fa04e', '#77b255', '#e9a23b'] },
  cloud: '#fff9ec',
  /** The darkest color, for the smallest things. */
  ink: '#3a2352',
  /** The pale edge where the scissors went. The width is a share of the distance to the camera. */
  outline: { color: '#fff4de', width: 0.0014 },
  park: {
    grass: '#6ccb5f',
    /** Bigger patches lying on the grass. */
    meadow: ['#86d966', '#57bd68', '#a3e06a'],
    path: '#ffd98f',
    water: ['#1f8fc4', '#36b3dc', '#78d8ea'],
    lily: '#3fb56b',
    trunk: '#8a4a5c',
    /** The three sheets of a tree, from the back to the front. */
    trees: {
      green: ['#178a62', '#2fb068', '#8bdc62'],
      teal: ['#0f7f8c', '#1fa9a5', '#6fdcc0'],
      pink: ['#c63a82', '#f0639f', '#ffa6c4'],
      orange: ['#d8432f', '#f8743a', '#ffb347'],
      yellow: ['#e08a1e', '#f9b52e', '#ffe067'],
      violet: ['#5e3fae', '#8a62d8', '#bd9bf2'],
    },
    /** Flags, flowers, butterflies and whatever else can be any color. */
    bright: ['#f2443c', '#ffc22e', '#1fa9a5', '#f0639f', '#8a62d8', '#f8743a', '#3a8ee6'],
    bench: { seat: '#f2443c', legs: '#3a2f8c' },
  },
  lane: { boards: ['#ffc870', '#f9b458'], body: '#17999c', gutter: '#4a3190', marks: '#c0357a' },
  ball: { body: '#2f7fb8', band: '#fff4de' },
  pin: { body: '#fffaf0', stripe: '#f2443c' },
  /** Sharpness is drawn pixels per screen pixel, at most. Shadows are the size of the shadow map. */
  quality: {
    low: { sharpness: 1, shadows: 0 },
    medium: { sharpness: 1.5, shadows: 2048 },
    high: { sharpness: 2, shadows: 4096 },
  },
  machine: {
    shell: '#f2443c',
    inside: '#3f2468',
    eye: '#fffaf0',
    ribbon: '#ffc22e',
    stripes: ['#ff8f6b', '#ffc22e'],
    tag: '#1fc0b4',
  },
  bumper: { rail: '#8a62d8', stripe: '#ffe067' },
  obstacles: {
    pot: { clay: '#ea653c', soil: '#6b3550', leaf: '#2fb068', petal: '#ff8fc0', heart: '#ffc22e' },
    hedge: { leaf: '#2aa45f', berry: '#f2443c' },
    duck: { body: '#ffd23f', beak: '#f8743a', wing: '#ffb52e' },
    roundabout: { deck: '#1fa9a5', bars: ['#f2443c', '#ffc22e'], hub: '#fff4de' },
    mud: { wet: '#80452f', shine: '#a86a48' },
    trampoline: { rim: '#3a8ee6', mat: '#3f2468', mark: '#ffc22e' },
    fan: { shell: '#8a62d8', blade: '#fff4de', wind: '#ffffff' },
    booster: { pad: '#f0639f', arrow: '#ffe067' },
    crate: { wood: '#d99148', frame: '#a5562f' },
    fence: { wood: '#3a9be6' },
    star: { body: '#ffd23f', edge: '#c0357a' },
    hoop: { wire: '#f2443c' },
  },
  aim: {
    soft: '#ffc22e',
    hard: '#f2443c',
    shortest: 0.5,
    longest: 2.4,
    /** Meters sideways after one meter at full spin. More than the ball does, so it can be seen. */
    bend: 0.07,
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

export type TimeOfDay = keyof typeof graphics.times;
