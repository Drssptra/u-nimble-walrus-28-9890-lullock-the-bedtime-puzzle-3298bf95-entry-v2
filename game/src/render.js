// The painter: a deep indigo night, three glowing rings around a waxing
// moon, and a full wind-down HUD — objective, constellation list, dim and
// quiet meters, stars home, and the closing breathing cue. The scene dims
// first; the HUD is drawn after the dim so it stays readable in the dark.
import { BREATH, BREATH_CIRCLE, CONSTELLATIONS, LINES, MOON, RINGS, VIEW } from './config.js';
import { breathState, progress, settledCount, TOTAL_STARS } from './world.js';
import { clamp, easeInOut, lerp, toRadians } from './random.js';

export const SOUND_TOGGLE = { x: 1148, y: 14, width: 108, height: 36 };

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  return {
    setScale(next) {
      scale = next;
    },
    draw(world, audio) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawSky(ctx, world);
      drawHills(ctx, world);
      drawFireflies(ctx, world);
      drawMoon(ctx, world);
      drawRings(ctx, world);
      drawNotes(ctx, world);
      drawDim(ctx, world);
      drawHud(ctx, world, audio);
      if (world.phase === 'breathing' || world.phase === 'done') {
        drawBreath(ctx, world);
      }
    },
  };
}

function drawSky(ctx, world) {
  const dim = world.dim;
  const top = `rgb(${Math.round(lerp(24, 8, dim))},${Math.round(lerp(28, 10, dim))},${Math.round(lerp(64, 26, dim))})`;
  const bottom = `rgb(${Math.round(lerp(58, 16, dim))},${Math.round(lerp(48, 18, dim))},${Math.round(lerp(104, 40, dim))})`;
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of world.stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(world.time * star.speed * 3 + star.twinkle);
    ctx.globalAlpha = clamp(twinkle * (1 - dim * 0.45), 0.08, 1);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, world) {
  ctx.fillStyle = `rgba(10, 14, 34, ${0.85})`;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let i = 0; i < world.hills.length; i += 1) {
    ctx.lineTo((i / (world.hills.length - 1)) * VIEW.width, world.hills[i]);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  // A sleepy cottage on the left hill: body, roof and two lit windows that
  // fade with the dim, so the valley sleeps along with the player.
  const glow = 1 - world.dim * 0.85;
  if (glow > 0.05) {
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#232a47';
    ctx.fillRect(82, 612, 64, 30);
    ctx.beginPath();
    ctx.moveTo(76, 614);
    ctx.lineTo(114, 594);
    ctx.lineTo(152, 614);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(94, 622, 12, 11);
    ctx.fillRect(122, 622, 12, 11);
    ctx.globalAlpha = 1;
  }
}

function drawFireflies(ctx, world) {
  const fade = clamp(1 - world.dim * 1.4, 0, 1);
  if (fade <= 0.02) return;
  for (const fly of world.fireflies) {
    const x = fly.x + Math.sin(world.time * fly.speed + fly.phase) * fly.drift;
    const y = fly.y + Math.cos(world.time * fly.speed * 0.7 + fly.phase) * 8;
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(world.time * fly.speed * 2 + fly.phase));
    ctx.globalAlpha = glow * fade * 0.8;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, world) {
  const p = progress(world);
  const { x, y, radius } = MOON;
  const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.6);
  glow.addColorStop(0, `rgba(255, 240, 200, ${0.28 * (1 - world.dim * 0.5)})`);
  glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffedbe';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  // The moon waxes as the stars come home: shadow shrinks with progress.
  const shadow = 1 - (0.35 + 0.65 * p);
  if (shadow > 0.02) {
    ctx.fillStyle = `rgba(38, 44, 84, ${0.85})`;
    ctx.beginPath();
    ctx.arc(x + radius * shadow * 0.9, y - radius * 0.12, radius * (0.92 - shadow * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }
  // Sleepy closed-eye curve and a soft smile on the moon.
  ctx.strokeStyle = 'rgba(120, 96, 48, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - 18, y - 6, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 18, y - 6, 9, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + 14, 12, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function starPath(ctx, x, y, radius, points = 4) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * 0.38;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawRings(ctx, world) {
  world.rings.forEach((ring, index) => {
    const selected = world.selectedRing === index && world.phase === 'play';
    // Track.
    ctx.strokeStyle = selected ? ring.color : 'rgba(180, 190, 230, 0.28)';
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    if (selected) {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(world.time * 2);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(MOON.x, MOON.y, ring.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    // Home notches: faint crescents on the still sky.
    for (const star of ring.stars) {
      const angle = toRadians(star.home);
      const nx = MOON.x + Math.cos(angle) * ring.radius;
      const ny = MOON.y + Math.sin(angle) * ring.radius;
      ctx.globalAlpha = star.settled ? 0.95 : 0.5;
      ctx.strokeStyle = star.settled ? '#ffd98a' : 'rgba(220, 228, 255, 0.8)';
      ctx.lineWidth = star.settled ? 3 : 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 12, angle - 0.9, angle + 0.9);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Stars riding the ring.
    for (const star of ring.stars) {
      const angle = toRadians(star.angle);
      const sx = MOON.x + Math.cos(angle) * ring.radius;
      const sy = MOON.y + Math.sin(angle) * ring.radius;
      const size = star.settled ? 13 + star.settleAnim * 5 : 10;
      if (star.settled) {
        const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
        glow.addColorStop(0, `rgba(255, 217, 138, ${0.55 * star.glow})`);
        glow.addColorStop(1, 'rgba(255, 217, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe9ad';
      } else {
        ctx.fillStyle = '#cdd8ff';
      }
      starPath(ctx, sx, sy, size);
      ctx.fill();
      if (!star.settled) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        starPath(ctx, sx, sy, size * 0.45);
        ctx.fill();
      }
    }
    // Ring name, set along the bottom of its track on a dark pill so it
    // stays readable even when a settled star glows right behind it.
    const label = ring.name.toUpperCase();
    ctx.font = `600 13px ${FONT}`;
    const labelWidth = ctx.measureText(label).width;
    const labelX = MOON.x - labelWidth / 2 - 8;
    const labelY = MOON.y + ring.radius + 8;
    ctx.fillStyle = 'rgba(8, 10, 26, 0.66)';
    roundRect(ctx, labelX, labelY, labelWidth + 16, 22, 11);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = selected ? ring.color : 'rgba(200, 208, 240, 0.9)';
    ctx.fillText(label, MOON.x, labelY + 15);
  });
}

function drawNotes(ctx, world) {
  ctx.font = `16px ${FONT}`;
  ctx.textAlign = 'center';
  for (const note of world.notes) {
    ctx.globalAlpha = clamp(1 - note.life / note.maxLife, 0, 1) * 0.9;
    ctx.fillStyle = '#ffe9ad';
    ctx.fillText(note.glyph, note.x, note.y);
  }
  ctx.globalAlpha = 1;
}

/** The dim: a slow veil over the scene, never over the HUD. */
function drawDim(ctx, world) {
  if (world.dim <= 0.001) return;
  ctx.fillStyle = `rgba(4, 6, 20, ${world.dim * 0.52})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function meter(ctx, x, y, width, label, value, color) {
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220, 226, 248, 0.85)';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(value * 100)}%`, x + width, y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, x, y + 6, width, 8, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y + 6, Math.max(8, width * clamp(value, 0, 1)), 8, 4);
  ctx.fill();
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = 'rgba(12, 16, 38, 0.62)';
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 190, 235, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawHud(ctx, world, audio) {
  const settled = settledCount(world);
  const p = progress(world);
  const dimPct = Math.round(world.dim * 100);
  const quietPct = Math.round(world.quiet * 100);

  // Top bar.
  ctx.textAlign = 'left';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillStyle = '#f2ecff';
  ctx.fillText('☾  LULLOCK', 24, 36);
  ctx.font = `500 13px ${FONT}`;
  ctx.fillStyle = 'rgba(210, 216, 244, 0.85)';
  ctx.fillText('the bedtime puzzle that dims you to sleep', 24, 56);
  ctx.textAlign = 'center';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#ffe9ad';
  ctx.fillText(LINES.objective, 640, 30);
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(210, 216, 244, 0.85)';
  const line = world.phase === 'play'
    ? (settled === 0 ? LINES.start : settled < TOTAL_STARS / 2 ? LINES.start : settled < TOTAL_STARS ? LINES.mid : LINES.late)
    : world.phase === 'breathing' ? 'every star is home — now breathe with the moon' : 'the night is done';
  ctx.fillText(line, 640, 50);
  // Sound toggle.
  ctx.fillStyle = 'rgba(12, 16, 38, 0.62)';
  roundRect(ctx, SOUND_TOGGLE.x, SOUND_TOGGLE.y, SOUND_TOGGLE.width, SOUND_TOGGLE.height, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 190, 235, 0.3)';
  ctx.stroke();
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ecff';
  ctx.fillText(audio.muted ? '♪  muted' : '♪  lullaby on', SOUND_TOGGLE.x + SOUND_TOGGLE.width / 2, SOUND_TOGGLE.y + 23);

  // Left panel: tonight's sky — the three constellations.
  panel(ctx, 24, 84, 216, 196);
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#ffe9ad';
  ctx.fillText("TONIGHT'S SKY", 40, 108);
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(210, 216, 244, 0.9)';
  ctx.fillText(`${settled} of ${TOTAL_STARS} stars home`, 40, 128);
  CONSTELLATIONS.forEach((constellation, index) => {
    const ring = world.rings[index];
    const done = ring.stars.filter((star) => star.settled).length;
    const y = 156 + index * 40;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = ring.color;
    ctx.fillText(constellation.name, 40, y);
    ctx.font = `500 12px ${FONT}`;
    ctx.fillStyle = 'rgba(210, 216, 244, 0.9)';
    ctx.textAlign = 'right';
    ctx.fillText(`${done}/${ring.stars.length}`, 224, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRect(ctx, 40, y + 7, 184, 6, 3);
    ctx.fill();
    ctx.fillStyle = ring.color;
    roundRect(ctx, 40, y + 7, Math.max(6, 184 * (done / ring.stars.length)), 6, 3);
    ctx.fill();
  });

  // Right panel: winding down — dim, quiet, stars, breaths.
  panel(ctx, 1040, 84, 216, 196);
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#ffe9ad';
  ctx.fillText('WINDING DOWN', 1056, 108);
  meter(ctx, 1056, 132, 184, 'DIM', world.dim, '#8fa8ff');
  meter(ctx, 1056, 162, 184, 'QUIET', world.quiet, '#b9a5ff');
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#f2ecff';
  ctx.textAlign = 'left';
  ctx.fillText(`Stars home   ${settled} / ${TOTAL_STARS}`, 1056, 208);
  ctx.fillStyle = 'rgba(210, 216, 244, 0.9)';
  ctx.font = `500 12px ${FONT}`;
  ctx.fillText(`Breaths   ${world.breathsDone} / ${BREATH.count}`, 1056, 230);
  ctx.fillText(`Moon   ${Math.round(35 + 65 * p)}% full`, 1056, 252);
  ctx.fillText(`Dim   ${dimPct}% · Quiet   ${quietPct}%`, 1056, 272);

  // Bottom bar: wind-down progress, ring dots, hint.
  ctx.textAlign = 'left';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(220, 226, 248, 0.9)';
  ctx.fillText('WIND-DOWN', 24, 690);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, 110, 682, 420, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, 110, 682, Math.max(8, 420 * p), 8, 4);
  ctx.fill();
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(210, 216, 244, 0.9)';
  ctx.fillText(`${Math.round(p * 100)}%`, 540, 690);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(210, 216, 244, 0.85)';
  ctx.fillText(LINES.soundHint, 640, 712);
  ctx.textAlign = 'right';
  ctx.fillText(world.phase === 'play' ? 'no score · no timer · no rush' : 'rest here as long as you like', 1256, 690);
}

function drawBreath(ctx, world) {
  const state = breathState(world);
  const radius = lerp(BREATH_CIRCLE.minRadius, BREATH_CIRCLE.maxRadius, state.fill);
  ctx.fillStyle = 'rgba(4, 6, 20, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Breathing halo around the moon.
  const halo = ctx.createRadialGradient(MOON.x, MOON.y, radius * 0.5, MOON.x, MOON.y, radius * 1.5);
  halo.addColorStop(0, 'rgba(255, 233, 173, 0.22)');
  halo.addColorStop(1, 'rgba(255, 233, 173, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 233, 173, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 233, 173, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, BREATH_CIRCLE.maxRadius + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `600 26px ${FONT}`;
  ctx.fillStyle = '#ffedbe';
  const word = world.phase === 'done' ? LINES.goodnight : state.phase === 'in' ? LINES.breatheIn : state.phase === 'out' ? LINES.breatheOut : LINES.hold;
  ctx.fillText(word, MOON.x, MOON.y + 6);
  ctx.font = `500 14px ${FONT}`;
  ctx.fillStyle = 'rgba(230, 234, 252, 0.95)';
  if (world.phase === 'done') {
    ctx.fillText(LINES.keepDark, MOON.x, MOON.y + 34);
    ctx.fillText(LINES.again, MOON.x, MOON.y + 58);
  } else {
    ctx.fillText(`breath ${Math.min(BREATH.count, world.breathsDone + 1)} of ${BREATH.count} — slow, in through the nose`, MOON.x, MOON.y + 34);
  }
  // Breath dots.
  for (let i = 0; i < BREATH.count; i += 1) {
    ctx.fillStyle = i < world.breathsDone || world.phase === 'done' ? '#ffd98a' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(MOON.x - 22 + i * 22, MOON.y + BREATH_CIRCLE.maxRadius + 44, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
