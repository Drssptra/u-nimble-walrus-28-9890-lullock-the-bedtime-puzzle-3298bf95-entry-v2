// The screenshot scenes behind ?shot=start|play|dim|end. Each one stages
// the real puzzle at a point in a real session, so the pictures are what the
// game genuinely looks like: the brighter opening, the dimmed middle, the
// deep late night, and the closing breathing cue. The same seed always
// gives the same frame.
import { PHASE_BREATHING, PHASE_DONE, TOTAL_STARS, stepWorld, turnRing } from './world.js';
import { angleDifference } from './random.js';

const STEP = 1 / 60;

/** Turn each ring, a little at a time, until `count` stars are home. */
function settleCount(world, count) {
  let guard = 0;
  while (world.rings.flatMap((ring) => ring.stars).filter((star) => star.settled).length < count && guard < 60 * 900) {
    for (let index = 0; index < world.rings.length; index += 1) {
      const ring = world.rings[index];
      const open = ring.stars.filter((star) => !star.settled);
      if (open.length === 0) continue;
      // Turn toward the nearest unsettled star's home.
      let best = open[0];
      let bestGap = Math.abs(angleDifference(open[0].angle, open[0].home));
      for (const star of open) {
        const gap = Math.abs(angleDifference(star.angle, star.home));
        if (gap < bestGap) {
          bestGap = gap;
          best = star;
        }
      }
      const diff = angleDifference(best.angle, best.home);
      turnRing(world, index, Math.max(-3, Math.min(3, diff)));
    }
    stepWorld(world, STEP, { ring: -1, degrees: 0 });
    guard += 1;
  }
  // Let the dim ease toward its target so the frame shows the true light.
  let settle = 0;
  while (settle < 60 * 12) {
    stepWorld(world, STEP, { ring: -1, degrees: 0 });
    settle += 1;
  }
}

/**
 * Stage the named scene. Any other name is the start scene.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    // Half the stars home, the scene dimmed, a ring mid-turn.
    settleCount(world, 6);
    return 'play';
  }
  if (name === 'dim') {
    // Ten stars home: the late night, deep dim, lullaby nearly a whisper.
    settleCount(world, 10);
    return 'play';
  }
  if (name === 'end') {
    // Every star home, one breath in: the breathing circle swelling.
    settleCount(world, TOTAL_STARS);
    world.phase = PHASE_BREATHING;
    world.breathTime = 0;
    let guard = 0;
    while (world.breathTime < 7 && guard < 60 * 60) {
      stepWorld(world, STEP, { ring: -1, degrees: 0 });
      guard += 1;
    }
    return 'breathing';
  }
  if (name === 'done') {
    settleCount(world, TOTAL_STARS);
    world.phase = PHASE_DONE;
    world.breathTime = 0;
    return 'done';
  }
  // The start: a bright night, the rings untouched, nothing settled yet.
  return 'play';
}
