// Lullock v2 — Three Rings of the Night.
// Shared constants: one slow session, three concentric rings, twelve stars
// in three named constellations. No score, no timer, no fail state. The
// scene dims and the lullaby quiets as stars settle, and the session closes
// on a slow breathing cue under the moon.
export const VIEW = { width: 1280, height: 720 };

/** The moon at the centre of the rings; the rings turn around it. */
export const MOON = { x: 640, y: 348, radius: 58 };

/** The three rings, inside out: each turns on its own, at its own pace. */
export const RINGS = [
  { name: 'Moon Ring', radius: 118, autoDegreesPerSecond: 1.9, color: '#c9b8ff' },
  { name: 'Star Ring', radius: 182, autoDegreesPerSecond: -1.4, color: '#9fd8ff' },
  { name: 'Dream Ring', radius: 246, autoDegreesPerSecond: 1.1, color: '#ffd9a0' },
];

/** A star settles when its angle is this close to its home notch. */
export const SNAP_DEGREES = 6;
/** Inside this many degrees the home notch gently pulls the star in. */
export const MAGNET_DEGREES = 16;
/** Drag turns the ring; a full sweep of the screen is about one turn. */
export const DRAG_DEGREES_PER_PIXEL = 0.5;
/** How fast leftover spin settles after a drag. */
export const SPIN_FRICTION_PER_SECOND = 1.5;
/** The dim eases toward its target this fast, so light never jumps. */
export const DIM_EASE_PER_SECOND = 0.12;

/**
 * Twelve stars in three constellations. Each star rides one ring: `home` is
 * the angle of its notch on the still sky, `offset` is how far around the
 * ring it starts from home, so the stars settle one at a time as the rings
 * turn. Angles are degrees, 0 = east, growing clockwise.
 */
export const CONSTELLATIONS = [
  {
    name: 'The Sleepy Fox',
    ring: 0,
    stars: [
      { home: -64, offset: 128 },
      { home: 18, offset: 214 },
      { home: 96, offset: 88 },
    ],
  },
  {
    name: 'The Paper Boat',
    ring: 1,
    stars: [
      { home: -112, offset: 172 },
      { home: -38, offset: 96 },
      { home: 42, offset: 238 },
      { home: 128, offset: 154 },
    ],
  },
  {
    name: 'The Lantern Moth',
    ring: 2,
    stars: [
      { home: -148, offset: 118 },
      { home: -82, offset: 204 },
      { home: -8, offset: 142 },
      { home: 68, offset: 226 },
      { home: 152, offset: 96 },
    ],
  },
];

/** One breath: in, hold, out, hold — ten slow seconds. Three breaths close. */
export const BREATH = { seconds: 10, count: 3 };
export const BREATH_CIRCLE = { minRadius: 96, maxRadius: 168 };

/** Words the player sees, in order, as the night deepens. */
export const LINES = {
  start: 'drag a ring — turn it slowly, settle each star into its place',
  mid: 'the night is dimming… the lullaby is growing quiet…',
  late: 'almost there… let the dark gather around you',
  breatheIn: 'breathe in…',
  breatheOut: 'breathe out…',
  hold: 'hold…',
  goodnight: 'goodnight.',
  keepDark: 'Lullock will keep the dark for you.',
  again: 'press R to begin again, or just rest here',
  soundHint: 'tap anywhere for soft sound · M to mute · ← → turn the glowing ring',
  objective: 'Settle all 12 stars home — three rings, three constellations',
};
