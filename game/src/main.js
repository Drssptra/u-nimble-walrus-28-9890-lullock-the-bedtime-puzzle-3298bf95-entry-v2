// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints the night. One session: three
// slow rotating rings that dim and quiet as their stars settle, ending on a
// short breathing cue. No score, no timer, no fail state.
//
// ?seed=N fixes the night's layout. ?shot=start|play|dim|end|done (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { VIEW } from './config.js';
import { createAudio, playChime, startAudio, toggleMute, updateAudio } from './audio.js';
import { consumeTurn, createDragState, createInput } from './input.js';
import { createRenderer, SOUND_TOGGLE } from './render.js';
import { createWorld, stepWorld } from './world.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(seed);
const audio = createAudio();
const renderer = createRenderer(canvas);
const dragState = createDragState();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(VIEW.width * dpr);
  canvas.height = Math.floor(VIEW.height * dpr);
  renderer.setScale(dpr);
}
window.addEventListener('resize', resize);
resize();

function inToggle(x, y) {
  return (
    x >= SOUND_TOGGLE.x &&
    x <= SOUND_TOGGLE.x + SOUND_TOGGLE.width &&
    y >= SOUND_TOGGLE.y &&
    y <= SOUND_TOGGLE.y + SOUND_TOGGLE.height
  );
}

const input = createInput(canvas, {
  world: () => world,
  onGesture() {
    startAudio(audio);
  },
  onDragStart(ring) {
    world.draggingRing = ring;
    dragState.ring = ring;
    dragState.degrees = 0;
  },
  onDragEnd() {
    world.draggingRing = -1;
    dragState.ring = -1;
  },
  onDrag(ring, degrees) {
    if (ring < 0) return;
    dragState.ring = ring;
    dragState.degrees += degrees;
  },
  onSelectRing(ring) {
    world.selectedRing = ring;
  },
  onCycleRing() {
    world.selectedRing = (world.selectedRing + 1) % 3;
  },
  onNudge(degrees) {
    dragState.ring = world.selectedRing;
    dragState.degrees += degrees;
  },
  onToggleSound(x, y) {
    if (!inToggle(x, y)) return false;
    startAudio(audio);
    toggleMute(audio);
    return true;
  },
  onMute() {
    startAudio(audio);
    toggleMute(audio);
  },
  onRestart() {
    world = createWorld(seed);
  },
});

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, audio);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let lastSettled = 0;
  let lastPhase = world.phase;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const drag = { ring: dragState.ring, degrees: consumeTurn(dragState, dragState.ring) };
      stepWorld(world, STEP, drag);
      updateAudio(audio, world);
      const settled = world.rings.flatMap((ring) => ring.stars).filter((star) => star.settled).length;
      if (settled !== lastSettled) {
        playChime(audio, settled);
        announce(`${settled} of 12 stars home. The night dims a little more.`);
        lastSettled = settled;
      }
      if (world.phase !== lastPhase) {
        if (world.phase === 'breathing') announce('Every star is home. Breathe in… breathe out…');
        if (world.phase === 'done') announce('Goodnight. Lullock will keep the dark for you.');
        lastPhase = world.phase;
      }
    }
    renderer.draw(world, audio);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
