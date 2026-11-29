// The night's state: three rings, twelve stars, a dim that deepens as stars
// settle, fireflies that fade, and a breathing cue that closes the session.
// Nothing here counts, times or fails the player.
import {
  BREATH,
  CONSTELLATIONS,
  DIM_EASE_PER_SECOND,
  DRAG_DEGREES_PER_PIXEL,
  MAGNET_DEGREES,
  MOON,
  RINGS,
  SNAP_DEGREES,
  SPIN_FRICTION_PER_SECOND,
} from './config.js';
import { angleDifference, clamp, createRandom, easeInOut } from './random.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_DONE = 'done';

export const TOTAL_STARS = CONSTELLATIONS.reduce((n, c) => n + c.stars.length, 0);

/** Build a fresh night: sky stars, hills, fireflies and the three rings. */
export function createWorld(seed) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 600,
      radius: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.4,
    });
  }
  const hills = [];
  for (let i = 0; i <= 28; i += 1) {
    hills.push(636 + Math.sin(i * 0.5 + (seed % 9)) * 42 + (random() - 0.5) * 20);
  }
  const fireflies = [];
  for (let i = 0; i < 26; i += 1) {
    fireflies.push({
      x: 60 + random() * 1160,
      y: 420 + random() * 220,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
      drift: (random() - 0.5) * 14,
    });
  }
  const rings = RINGS.map((spec, index) => ({
    index,
    name: spec.name,
    radius: spec.radius,
    color: spec.color,
    angle: 0,
    spin: 0,
    dragging: false,
    stars: CONSTELLATIONS[index].stars.map((star) => ({
      home: star.home,
      angle: star.home + star.offset,
      settled: false,
      settleAnim: 0,
      glow: 0,
    })),
  }));
  return {
    seed,
    time: 0,
    stars,
    hills,
    fireflies,
    rings,
    phase: PHASE_PLAY,
    breathTime: 0,
    breathsDone: 0,
    dim: 0,
    quiet: 0,
    draggingRing: -1,
    selectedRing: 1,
    notes: [],
    settledChime: 0,
  };
}

/** Stars settled so far, across all three rings. */
export function settledCount(world) {
  let n = 0;
  for (const ring of world.rings) {
    for (const star of ring.stars) if (star.settled) n += 1;
  }
  return n;
}

/** How far the wind-down has gone, 0 at the first turn, 1 at goodnight. */
export function progress(world) {
  if (world.phase === PHASE_DONE) return 1;
  const settled = settledCount(world) / TOTAL_STARS;
  if (world.phase === PHASE_BREATHING) {
    return 0.9 + 0.1 * clamp(world.breathTime / (BREATH.seconds * BREATH.count), 0, 1);
  }
  return settled * 0.9;
}

/** The dim and quiet targets: they follow the settled stars, never jump. */
export function dimTarget(world) {
  return (settledCount(world) / TOTAL_STARS) * 0.82;
}

/** Turn one ring by `degrees`, settling any star that finds its home. */
export function turnRing(world, ringIndex, degrees) {
  const ring = world.rings[ringIndex];
  if (!ring) return;
  ring.angle += degrees;
  for (const star of ring.stars) {
    if (star.settled) continue;
    star.angle += degrees;
    const diff = angleDifference(star.angle, star.home);
    if (Math.abs(diff) < MAGNET_DEGREES) {
      // The home notch pulls the star gently the last few degrees.
      star.angle += diff * 0.25;
    }
    if (Math.abs(angleDifference(star.angle, star.home)) <= SNAP_DEGREES) {
      star.angle = star.home;
      star.settled = true;
      star.settleAnim = 0.0001;
      world.settledChime += 1;
      spawnNote(world, star, ring);
    }
  }
}

/** A drifting lullaby note rises from a star the moment it settles. */
function spawnNote(world, star, ring) {
  const angle = ((star.home * Math.PI) / 180);
  world.notes.push({
    x: MOON.x + Math.cos(angle) * ring.radius,
    y: MOON.y + Math.sin(angle) * ring.radius,
    vy: -14 - Math.random() * 10,
    life: 0,
    maxLife: 2.6,
    glyph: ['♪', '♫', '♪'][world.notes.length % 3],
  });
  if (world.notes.length > 24) world.notes.shift();
}

/**
 * Advance the night by `dt` seconds. `drag` carries the pointer's turn for
 * the ring being dragged, in degrees, or 0. Rings drift on their own when
 * nobody is turning them; the dim eases toward its target; settled stars
 * glow; and once every star is home the breathing cue begins.
 */
export function stepWorld(world, dt, drag) {
  world.time += dt;
  const dragging = drag && drag.ring >= 0;

  world.rings.forEach((ring, index) => {
    if (dragging && drag.ring === index) {
      turnRing(world, index, drag.degrees);
      ring.spin = drag.degrees / Math.max(dt, 1 / 240);
    } else {
      // Leftover spin decays, then the ring resumes its slow drift.
      ring.spin *= Math.max(0, 1 - SPIN_FRICTION_PER_SECOND * dt);
      const drift = RINGS[index].autoDegreesPerSecond * dt;
      turnRing(world, index, ring.spin * dt * 0.2 + drift);
    }
  });

  // The dim and the quiet ease toward the settled stars — never a jump.
  const target = dimTarget(world);
  const ease = 1 - Math.exp(-DIM_EASE_PER_SECOND * dt * 8);
  world.dim += (target - world.dim) * ease;
  world.quiet = world.dim;

  for (const ring of world.rings) {
    for (const star of ring.stars) {
      if (star.settled) {
        star.settleAnim = Math.min(1, star.settleAnim + dt * 0.8);
        star.glow = 0.6 + 0.4 * Math.sin(world.time * 1.4 + star.home);
      }
    }
  }
  for (const note of world.notes) {
    note.life += dt;
    note.y += note.vy * dt;
    note.vy *= 1 - 0.4 * dt;
  }
  world.notes = world.notes.filter((note) => note.life < note.maxLife);

  if (world.phase === PHASE_PLAY && settledCount(world) >= TOTAL_STARS) {
    world.phase = PHASE_BREATHING;
    world.breathTime = 0;
  }
  if (world.phase === PHASE_BREATHING) {
    world.breathTime += dt;
    const breaths = Math.floor(world.breathTime / BREATH.seconds);
    world.breathsDone = Math.min(BREATH.count, breaths);
    if (world.breathTime >= BREATH.seconds * BREATH.count) {
      world.phase = PHASE_DONE;
    }
  }
}

/** Where one breath is: 0 = empty, 1 = full, with in/hold/out/hold phases. */
export function breathState(world) {
  const cycle = world.breathTime % BREATH.seconds;
  const phase = cycle < 4 ? 'in' : cycle < 5.5 ? 'hold' : cycle < 9 ? 'out' : 'hold';
  let fill;
  if (phase === 'in') fill = easeInOut(cycle / 4);
  else if (phase === 'hold' && cycle < 5.5) fill = 1;
  else if (phase === 'out') fill = 1 - easeInOut((cycle - 5.5) / 3.5);
  else fill = 0;
  return { phase, fill, cycle, breathsDone: world.breathsDone };
}

/** Which ring, if any, the point (x, y) in view coordinates is touching. */
export function ringAtPoint(world, x, y) {
  const dx = x - MOON.x;
  const dy = y - MOON.y;
  const dist = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = 34;
  world.rings.forEach((ring, index) => {
    const gap = Math.abs(dist - ring.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  });
  return best;
}

/** Drag sensitivity: turning a big ring takes a gentler hand. */
export function dragDegrees(dx, dy, x, y) {
  const px = x - MOON.x;
  const py = y - MOON.y;
  const radius = Math.max(60, Math.hypot(px, py));
  const cross = (px * dy - py * dx) / (radius * radius);
  return (cross * 180) / Math.PI + dx * DRAG_DEGREES_PER_PIXEL * 0.12;
}
