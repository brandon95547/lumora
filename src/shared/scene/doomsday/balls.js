// Doomsday's balls: a dark one for the low register and a light one for the high, flying ahead of
// us down the storm's tunnel. Each traces the line its register's moving sound draws (lines.js): up
// with the melody as it climbs, down as it falls, and swinging wider and faster, out into the clouds
// of the walls and on ahead into them, the more is moving. Both shine with a heavenly light (the dark
// one as the sun does in an eclipse) that glows through the clouds they pass into; each swells and
// blazes with its end of the sound. Every hit in an end throws off a smaller ball of its kind, which
// spirals away down the tunnel and into the light at its end.
import { noise } from '../envelope.js';
import { glowSprite, mixColors, sphereSprite, withAlpha } from '../sprites.js';
import { PORTAL, RADIUS } from './tunnel.js';

const LEAD = 30; // how far ahead the two balls fly, on average
const THROWN_LIFE = 2.4; // seconds a thrown ball takes to reach the portal
const DARK = '#110c1a';
const LIGHT = '#f3efff';

/**
 * Where a lead ball is, `d` ahead, round the tunnel's middle, and its world radius: `side` 0 the dark
 * ball (the low register), 1 the light (the high).
 */
function leadOf(heard, side) {
  const level = side ? heard.high : heard.low;
  const pitch = side ? heard.highPitch : heard.lowPitch;
  const motion = side ? heard.highMotion : heard.lowMotion;
  const sway = side ? heard.highSway : heard.lowSway;
  // Across: swinging side to side, the wider the more is moving, out into the clouds of the walls.
  const x = Math.sin(sway + side * Math.PI) * RADIUS * (0.3 + 1.2 * motion);
  // Up and down: the register's line, its high notes high (the light ball a little above the dark).
  const y = (0.5 - pitch) * RADIUS * 2.4 + (side ? -0.2 : 0.2) * RADIUS;
  return {
    // Near and far: drifting on ahead into the clouds and back.
    d: LEAD + 15 * Math.sin(sway * 0.43 + side * 2.2) * (0.3 + 0.7 * motion) - 4 * level,
    angle: Math.atan2(y, x),
    orbit: Math.hypot(x, y),
    radius: (side ? 0.8 : 0.95) * (1 + 0.6 * level),
    level,
  };
}

/** A ball thrown off at `hit`, `age` seconds on: from where its lead ball was, spiraling into the portal. */
function thrownAt(start, hit, age, side) {
  const u = Math.min(1, age / THROWN_LIFE);
  const e = u * u * (3 - 2 * u);
  return {
    d: start.d + (PORTAL - start.d) * e,
    angle: start.angle + (side ? -1 : 1) * 4 * e,
    orbit: start.orbit * (1 - e) ** 1.2,
    radius: 0.35 + 0.45 * hit.strength,
    u,
  };
}

/** A soft light `k` radii across, centered on the ball. */
function bloom(ctx, p, r, k, color, alpha) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowSprite(color), p.x - r * k, p.y - r * k, r * 2 * k, r * 2 * k);
}

/** Shafts of light streaming out all round, slowly turning and flickering, longer as the sound swells. */
function drawRays(ctx, p, r, color, level, alpha, t, seed) {
  const count = 14;
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + t * 0.25 * (seed ? -1 : 1) + noise(k, seed + 90) * 0.3;
    const flicker = 0.7 + 0.3 * Math.sin(t * (2 + 3 * noise(k, seed + 91)) + k);
    const length = r * (3.5 + 5 * noise(k, seed + 92)) * (1 + 0.8 * level) * flicker;
    const width = r * (0.12 + 0.18 * noise(k, seed + 93));
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const g = ctx.createLinearGradient(p.x, p.y, p.x + cos * length, p.y + sin * length);
    g.addColorStop(0, withAlpha(color, 0.9));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.globalAlpha = Math.min(1, alpha * (0.35 + 0.45 * level));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x - sin * width, p.y + cos * width);
    ctx.lineTo(p.x + cos * length, p.y + sin * length);
    ctx.lineTo(p.x + sin * width, p.y - cos * width);
    ctx.closePath();
    ctx.fill();
  }
}

/** A thin ring of light round the ball, like a halo. */
function halo(ctx, p, r, k, color, alpha, width) {
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * width);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * k, 0, Math.PI * 2);
  ctx.stroke();
}

/** A star's glint across the ball: long thin spikes of light, the level and the side, fading out. */
function glint(ctx, p, r, color, alpha, length) {
  for (const [dx, dy, reach] of [
    [1, 0, length],
    [0, 1, length * 0.6],
  ]) {
    const g = ctx.createLinearGradient(p.x - dx * reach, p.y - dy * reach, p.x + dx * reach, p.y + dy * reach);
    g.addColorStop(0, withAlpha(color, 0));
    g.addColorStop(0.5, withAlpha(color, 1));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(p.x - dx * reach, p.y - dy * reach);
    ctx.lineTo(p.x + dx * reach, p.y + dy * reach);
    ctx.stroke();
  }
}

/**
 * The dark ball, like the sun eclipsed: a black sphere with a blazing corona of light streaming from
 * behind it, a burning rim and a jewel of light turning round its edge. `grand` for the lead ball.
 */
function drawDark(ctx, p, r, rim, level, alpha, t, grand) {
  const corona = mixColors(rim, '#ffffff', 0.35);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 9 * (1 + 0.4 * level), rim, alpha * (0.14 + 0.18 * level)); // light cast round it
  bloom(ctx, p, r, 2.6, corona, alpha * (0.6 + 0.4 * level));
  if (grand) {
    drawRays(ctx, p, r, corona, level, alpha, t, 0);
    halo(ctx, p, r, 1.9 + 0.2 * level, corona, alpha * (0.25 + 0.35 * level), 0.04);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(DARK), p.x - r, p.y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, p, r, 0.97, '#ffffff', alpha * (0.55 + 0.4 * level), 0.07);
  halo(ctx, p, r, 1.05, corona, alpha * 0.6, 0.14);
  // A jewel of light on the rim, turning slowly round it.
  const turn = t * 0.6;
  const jewel = { x: p.x + Math.cos(turn) * r, y: p.y + Math.sin(turn) * r };
  bloom(ctx, jewel, r, 0.9, '#ffffff', alpha * (0.6 + 0.4 * level));
  if (grand) glint(ctx, jewel, r, '#ffffff', alpha * (0.5 + 0.4 * level), r * (2.5 + 2 * level));
}

/**
 * The light ball, radiant: a white-hot heart in a golden bloom, light streaming from it all round,
 * a halo, and a star's glint across it. `grand` for the lead ball.
 */
function drawLight(ctx, p, r, tint, level, alpha, t, grand) {
  const gold = mixColors(tint, '#fff1c8', 0.55);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 11 * (1 + 0.4 * level), gold, alpha * (0.16 + 0.2 * level)); // light cast round it
  bloom(ctx, p, r, 4, gold, alpha * (0.55 + 0.4 * level));
  if (grand) {
    drawRays(ctx, p, r, gold, level, alpha, t, 1);
    halo(ctx, p, r, 2.1 + 0.3 * level, gold, alpha * (0.3 + 0.4 * level), 0.05);
    halo(ctx, p, r, 2.9 + 0.4 * level, gold, alpha * (0.12 + 0.2 * level), 0.03);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(LIGHT), p.x - r, p.y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 1.5, '#ffffff', alpha * (0.75 + 0.25 * level)); // it shines, not just reflects
  glint(ctx, p, r, '#ffffff', alpha * (0.55 + 0.45 * level), r * (grand ? 5 + 4 * level : 2.5));
}

/** A line of light between two points of a ball's path. */
function streak(ctx, view, from, to, color, width, alpha) {
  const p = view.project(...view.place(to.d, to.angle, to.orbit));
  const q = view.project(...view.place(from.d, from.angle, from.orbit));
  if (!p || !q) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, width * p.s);
  ctx.beginPath();
  ctx.moveTo(q.x, q.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
}

/**
 * Both lead balls and every thrown ball still in flight, each as `{ d, draw, shine }` for the
 * clouds to draw among by depth (`shine` is the lead balls' light glowing through the clouds in
 * front of them). `heardAt(time)` is the sound at a time; `hits` the low and high ends' hits in the
 * last THROWN_LIFE seconds.
 */
export function ballsAmong(view, t, heardAt, { low, high }, colors) {
  const items = [];
  const heard = heardAt(t);
  const place = (ball) => view.project(...view.place(ball.d, ball.angle, ball.orbit));
  for (const side of [0, 1]) {
    const color = side ? colors.light : colors.dark;
    const glow = side ? mixColors(color, '#fff1c8', 0.55) : mixColors(color, '#ffffff', 0.35);
    const lead = leadOf(heard, side);
    // Its trail: where it was a moment ago, left behind as we fly on.
    const past = [1, 2, 3, 4, 5, 6].map((k) => {
      const then = heardAt(t - k * 0.035);
      const ball = leadOf(then, side);
      return { ...ball, d: ball.d - (heard.travel - then.travel) };
    });
    items.push({
      d: lead.d,
      draw(ctx) {
        let next = lead;
        past.forEach((ball, k) => {
          streak(ctx, view, ball, next, glow, lead.radius * (1 - k / 7), 0.5 * (1 - k / 6));
          next = ball;
        });
        const p = place(lead);
        if (!p) return;
        const r = Math.max(1.5, lead.radius * p.s);
        if (side) drawLight(ctx, p, r, color, lead.level, 1, t, true);
        else drawDark(ctx, p, r, color, lead.level, 1, t, true);
      },
      shine(ctx) {
        const p = place(lead);
        if (!p) return;
        ctx.globalCompositeOperation = 'lighter';
        bloom(ctx, p, Math.max(1.5, lead.radius * p.s), 5, glow, 0.16 + 0.2 * lead.level);
      },
    });
    for (const hit of side ? high : low) {
      const age = t - hit.time;
      if (age < 0 || age > THROWN_LIFE) continue;
      const start = leadOf(heardAt(hit.time), side);
      const now = thrownAt(start, hit, age, side);
      const before = thrownAt(start, hit, Math.max(0, age - 0.08), side);
      const alpha = 1 - now.u ** 3;
      items.push({
        d: now.d,
        draw(ctx) {
          streak(ctx, view, before, now, side ? glow : color, now.radius * 0.7, 0.6 * alpha);
          const p = place(now);
          if (!p) return;
          const r = Math.max(1.5, now.radius * p.s);
          if (side) drawLight(ctx, p, r, color, hit.strength, alpha, t, false);
          else drawDark(ctx, p, r, color, hit.strength, alpha, t, false);
        },
      });
    }
  }
  return items;
}

export { THROWN_LIFE };
