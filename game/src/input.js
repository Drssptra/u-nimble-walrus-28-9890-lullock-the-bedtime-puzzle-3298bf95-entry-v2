// Pointer and keyboard input: drag a ring to turn it, arrow keys turn the
// glowing ring, M mutes, R begins again. Coordinates are converted from the
// canvas box into the 1280x720 view the game draws in.
import { VIEW } from './config.js';
import { dragDegrees, ringAtPoint } from './world.js';

export function createInput(canvas, handlers) {
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragRing = -1;

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toView(event);
    if (handlers.onToggleSound(point.x, point.y)) return;
    const ring = ringAtPoint(handlers.world(), point.x, point.y);
    dragging = true;
    dragRing = ring;
    lastX = point.x;
    lastY = point.y;
    if (ring >= 0) handlers.onSelectRing(ring);
    handlers.onGesture();
    handlers.onDragStart(ring);
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = toView(event);
    const degrees = dragDegrees(point.x - lastX, point.y - lastY, point.x, point.y);
    handlers.onDrag(dragRing, degrees);
    lastX = point.x;
    lastY = point.y;
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dragRing = -1;
    handlers.onDragEnd();
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') handlers.onMute();
    else if (event.key === 'r' || event.key === 'R') handlers.onRestart();
    else if (event.key === 'Tab') {
      event.preventDefault();
      handlers.onCycleRing();
    } else if (event.key === 'ArrowLeft') handlers.onNudge(-2.4);
    else if (event.key === 'ArrowRight') handlers.onNudge(2.4);
  });
}

/** Consume this frame's drag turn for one ring; called once per step. */
export function consumeTurn(state, ringIndex) {
  if (state.ring !== ringIndex) return 0;
  const degrees = state.degrees;
  state.degrees = 0;
  return degrees;
}

export function createDragState() {
  return { ring: -1, degrees: 0 };
}
