// Doomsday's passage through a storm: we fly down a winding tunnel walled by dark, towering clouds,
// open to a bright sky overhead, toward a blaze of light at its far end, the way into another
// dimension; rays of that light fall through the gaps, and a faint warm glow comes and goes behind
// the clouds. How fast we fly is how loud the sound is
// (sound.js); every bass hit sets off lightning in the clouds. Everything is placed by the tunnel's
// own distance and the sound's hits, so a frame depends only on t.
import { aim } from '../view.js';
import { noise } from '../envelope.js';
import { glowSprite, makeCanvas, mixColors, withAlpha } from '../sprites.js';

export const RADIUS = 10; // the tunnel's, in world units
export const DEPTH = 240; // how far ahead we see
export const PORTAL = DEPTH * 0.92;
const NEAR = 0.6;
const PUFFS = 300; // cloud puffs along the walls
const WISPS = 220; // streaks of mist rushing past
const RAYS = 9;
export const FLASH_LIFE = 0.45; // seconds a bolt of lightning lights the clouds
const SHADES = 10; // how many lit shades of cloud are pre-drawn

// The tunnel winds: on each axis, waves of an amplitude, a frequency (per unit) and a phase. Gently,
// so within sight it bends no farther than its own width and the clouds never close across it.
const BENDS = [
  [0, 5, 0.011, 0],
  [0, 4, 0.0047, 2],
  [1, 4, 0.0083, 1],
];

/**
 * The tunnel's middle at `d` ahead of us, seen from where we are (`travel` along it): we always
 * face straight down it, so it bends away only as it goes on.
 */
function bendAt(travel, d) {
  const out = [0, 0];
  for (const [axis, size, w, phase] of BENDS) {
    const here = w * travel + phase;
    out[axis] += size * (Math.sin(here + w * d) - Math.sin(here) - w * d * Math.cos(here));
  }
  return out;
}

/**
 * The camera inside the tunnel, looking down it: `camera` turns and tilts it off the tunnel's line
 * and its zoom is how close the lens brings things (2D, with no camera, looks straight ahead).
 * `place(d, angle, radius)` is a point on a circle round the tunnel's middle, `d` ahead.
 */
export function tunnelView(layout, camera, t, travel) {
  const { yaw, pitch } = camera ? aim(camera, t) : { yaw: 0, pitch: 0 };
  const focal = Math.min(layout.width, layout.height) * 0.8 * (camera?.zoom ?? 1);
  const cx = layout.width / 2;
  const cy = layout.height * (layout.portrait ? 0.46 : 0.5);
  const [cosY, sinY, cosP, sinP] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const project = (x, y, z) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y1 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    if (z2 < NEAR) return null;
    const s = focal / z2;
    return { x: cx + x1 * s, y: cy + y1 * s, s, depth: z2 };
  };
  const place = (d, angle, radius) => {
    const [bx, by] = bendAt(travel, d);
    return [bx + Math.cos(angle) * radius, by + Math.sin(angle) * radius, d];
  };
  return { layout, project, place, travel };
}

/** How far ahead a thing fixed in the tunnel at `s` (its own distance along it) is, wrapping every DEPTH. */
const ahead = (s, travel) => (((s - travel) % DEPTH) + DEPTH) % DEPTH;

/** Faded in out of the far haze and out again as it passes us. */
const fadeAt = (d) => Math.max(0, Math.min(1, (DEPTH - d) / (DEPTH * 0.3), (d - 2) / 12));

const clouds = new Map();

/** A billowing puff of cloud in one color: soft lumps heaped together, drawn once per color. */
function cloudSprite(color) {
  if (clouds.has(color)) return clouds.get(color);
  const size = 256;
  const sprite = makeCanvas(size, size);
  const ctx = sprite.getContext('2d');
  for (let k = 0; k < 18; k++) {
    const angle = noise(k, 31) * Math.PI * 2;
    const reach = size * 0.22 * Math.sqrt(noise(k, 32));
    const x = size / 2 + Math.cos(angle) * reach;
    const y = size / 2 + Math.sin(angle) * reach * 0.8;
    const r = size * (0.16 + 0.14 * noise(k, 33));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(color, 0.6));
    g.addColorStop(0.35, withAlpha(color, 0.45));
    g.addColorStop(0.7, withAlpha(color, 0.15));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  clouds.set(color, sprite);
  return sprite;
}

/** The storm's colors from a palette: the clouds' dark, the light beyond them, and its tint. */
export function stormColors(palette) {
  const light = mixColors(palette.lit[0], '#fff6e6', 0.7);
  return {
    dark: mixColors(palette.background[1], '#22242e', 0.75),
    light,
    glow: mixColors(palette.lit[0], '#ffffff', 0.35),
    shades: Array.from({ length: SHADES }, (_, k) =>
      mixColors(mixColors(palette.background[1], '#14151c', 0.7), light, (k / (SHADES - 1)) ** 1.6 * 0.8),
    ),
  };
}

/** How bright the lightning is at t (0 none, about 1 a strong bolt), from the bass hits just before. */
export function flashAt(hits, t) {
  let flash = 0;
  for (const hit of hits) {
    const age = t - hit.time;
    if (age < 0 || age > FLASH_LIFE) continue;
    // A bolt flickers: a flash, a dip, a second flash, then it dies away.
    const flicker = age < 0.06 ? 1 : age < 0.1 ? 0.35 : 0.85;
    flash = Math.max(flash, hit.strength * flicker * Math.exp(-age * 7));
  }
  return flash;
}

/** The sky beyond the clouds: dark at the edges, bright toward the light at the tunnel's end. */
function drawSky(ctx, view, storm, heard, flash) {
  const { width: w, height: h } = view.layout;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const p = view.project(...view.place(PORTAL, 0, 0)) ?? { x: w / 2, y: h / 2 };
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.hypot(w, h) * 0.8);
  g.addColorStop(0, mixColors(storm.light, '#ffffff', 0.4));
  g.addColorStop(0.1 + 0.05 * heard.full, mixColors(storm.dark, storm.light, 0.55 + 0.2 * flash));
  g.addColorStop(0.4, mixColors(storm.dark, storm.light, 0.1 + 0.25 * flash));
  g.addColorStop(1, mixColors(storm.dark, '#000000', 0.75));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

const WARMS = ['#ffb066', '#ff8a5c', '#ffcf8a']; // amber, rose and gold

/**
 * A faint warm light behind the clouds, as of a sunset beyond the storm: a few broad glows around the
 * tunnel's end, each slowly fading in and out on its own long breath.
 */
function drawWarmth(ctx, view, t) {
  const { width: w, height: h } = view.layout;
  const p = view.project(...view.place(PORTAL, 0, 0));
  if (!p) return;
  const reach = Math.max(w, h);
  for (let k = 0; k < WARMS.length; k++) {
    const breath = 0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / (14 + 5 * k) + k * 2.1); // 0–1, 14 to 24 s a breath
    const angle = k * 2.1 + t * 0.02;
    const x = p.x + Math.cos(angle) * reach * 0.22;
    const y = p.y + Math.sin(angle) * reach * 0.16;
    const size = reach * (0.9 + 0.2 * k);
    ctx.globalAlpha = 0.03 + 0.15 * breath;
    ctx.drawImage(glowSprite(WARMS[k]), x - size / 2, y - size / 2, size, size);
  }
}

const SUN = '#ffc95c';
const SUN_CORE = '#fff1c4';

/**
 * The sun behind everything: a faint golden light that swells behind the clouds when a melody's
 * risen notes ring (bands G–H, `heard.sun`), high above the tunnel's end, and fades as they do.
 */
function drawSun(ctx, view, heard) {
  if (heard.sun <= 0.01) return;
  const { width: w, height: h } = view.layout;
  const p = view.project(...view.place(PORTAL, 0, 0));
  if (!p) return;
  const reach = Math.max(w, h);
  const [x, y] = [p.x, p.y - h * 0.12];
  const at = (size, color, alpha) => {
    ctx.globalAlpha = alpha * heard.sun;
    ctx.drawImage(glowSprite(color), x - size / 2, y - size / 2, size, size);
  };
  at(reach * 1.4, SUN, 0.32);
  at(reach * 0.55, SUN, 0.3);
  at(reach * 0.2, SUN_CORE, 0.3);
}

/** Shafts of light falling from the tunnel's end, slowly turning, stronger as the music swells. */
function drawRays(ctx, view, storm, t, heard) {
  const { width: w, height: h } = view.layout;
  const p = view.project(...view.place(PORTAL, 0, 0));
  if (!p) return;
  const reach = Math.hypot(w, h);
  for (let k = 0; k < RAYS; k++) {
    const angle = (k / RAYS) * Math.PI * 2 + t * 0.04 + noise(k, 51) * 0.5;
    const spread = 0.05 + 0.08 * noise(k, 52);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, reach);
    g.addColorStop(0, storm.light);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = (0.05 + 0.08 * heard.full) * (0.6 + 0.4 * Math.sin(t * 0.5 + k * 1.7));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, reach, angle - spread, angle + spread);
    ctx.closePath();
    ctx.fill();
  }
}

/** The blaze of light at the tunnel's end, swelling with the sound. */
function drawPortal(ctx, view, storm, t, heard) {
  const { width: w, height: h } = view.layout;
  const p = view.project(...view.place(PORTAL, 0, 0));
  if (!p) return;
  const size = Math.min(w, h) * (0.09 + 0.1 * heard.full) * (1 + 0.04 * Math.sin(t * 5));
  const at = (k, color, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(glowSprite(color), p.x - (size * k) / 2, p.y - (size * k) / 2, size * k, size * k);
  };
  at(5, storm.glow, 0.3 + 0.25 * heard.low);
  at(2.2, storm.light, 0.6 + 0.3 * heard.high);
  at(0.9, '#ffffff', 0.9);
}

/**
 * The clouds walling the tunnel, farthest first so the nearer ones loom in front: lit more the
 * nearer they are to the light ahead, and all at once by lightning. The sky overhead is left open
 * in places, so the light shows through.
 */
function drawClouds(ctx, view, storm, t, flash, among) {
  const { width: w, height: h } = view.layout;
  const most = Math.max(w, h) * 1.6;
  const puffs = [];
  for (let i = 0; i < PUFFS; i++) {
    const angle = noise(i, 1) * Math.PI * 2 + t * 0.03;
    if (Math.sin(angle) < -0.55 && noise(i, 6) < 0.7) continue; // gaps in the sky overhead
    const s = noise(i, 3) * DEPTH;
    puffs.push({ i, angle, d: ahead(s, view.travel) });
  }
  puffs.sort((a, b) => b.d - a.d);
  // What flies among the clouds is drawn in its place by depth: behind the nearer puffs, in front of
  // the farther.
  const waiting = [...among].sort((a, b) => b.d - a.d);
  const drawUpTo = (d) => {
    while (waiting.length && waiting[0].d >= d) waiting.shift().draw(ctx);
  };
  for (const { i, angle, d } of puffs) {
    drawUpTo(d);
    // Far off, the clouds thin into the glow, so the light at the end shows through.
    const fade = fadeAt(d) * Math.max(0, Math.min(1, (PORTAL - d) / (PORTAL - 60)));
    if (fade <= 0.02) continue;
    const radius = RADIUS * (1.25 + 0.9 * noise(i, 2));
    const p = view.project(...view.place(d, angle, radius));
    if (!p) continue;
    // No bigger than keeps its inner edge out of the tunnel's open middle.
    const across = Math.min(RADIUS * (1.2 + 1.4 * noise(i, 4)), (radius - RADIUS * 0.75) / 0.42);
    const size = Math.min(most, across * p.s);
    if (size < 2) continue;
    // Farther clouds stand nearer the light, and lightning lights them all.
    const lit = Math.min(1, 0.03 + 1.1 * (d / DEPTH) ** 1.2 + 0.7 * flash * (0.4 + noise(i, 5)));
    const shade = storm.shades[Math.round(lit * (SHADES - 1))];
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fade * 0.95;
    ctx.drawImage(cloudSprite(shade), p.x - size / 2, p.y - size / 2, size, size);
    // A bright edge on the side that faces the tunnel's middle, where the light comes from.
    const toward = [Math.cos(angle) * size * 0.2, Math.sin(angle) * size * 0.2];
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade * (0.05 + 0.3 * lit) * (0.5 + noise(i, 7));
    const edge = size * 0.55;
    ctx.drawImage(
      cloudSprite(storm.shades[SHADES - 1]),
      p.x - toward[0] - edge / 2,
      p.y - toward[1] - edge / 2,
      edge,
      edge,
    );
  }
  drawUpTo(-Infinity);
}

/** Mist streaming past, as fast as we fly. */
function drawWisps(ctx, view, storm, heard, speed) {
  const streak = Math.max(0.6, speed * 0.06);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = storm.light;
  for (let i = 0; i < WISPS; i++) {
    const d = ahead(noise(i, 13) * DEPTH, view.travel);
    const fade = fadeAt(d) * Math.min(1, d / 30);
    if (fade <= 0.02) continue;
    const angle = noise(i, 11) * Math.PI * 2;
    const radius = RADIUS * (0.5 + 0.6 * noise(i, 12));
    const head = view.project(...view.place(d, angle, radius));
    const tail = view.project(...view.place(d + streak, angle, radius));
    if (!head || !tail) continue;
    ctx.globalAlpha = fade * (0.06 + 0.1 * heard.full);
    ctx.lineWidth = Math.max(1, 0.12 * head.s);
    ctx.beginPath();
    ctx.moveTo(head.x, head.y);
    ctx.lineTo(tail.x, tail.y);
    ctx.stroke();
  }
}

/** A forked bolt inside the clouds for each strong bass hit, crackling down toward the tunnel's middle. */
function drawLightning(ctx, view, storm, t, hits) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const hit of hits) {
    const age = t - hit.time;
    if (age < 0 || age > FLASH_LIFE * 0.6 || hit.strength < 0.35) continue;
    const seed = Math.round(hit.time * 100);
    const d = 50 + 120 * noise(seed, 61);
    let angle = noise(seed, 62) * Math.PI * 2;
    let radius = RADIUS * 1.5;
    const points = [];
    for (let k = 0; k <= 9; k++) {
      const p = view.project(...view.place(d + (noise(seed, 70 + k) - 0.5) * 6, angle, radius));
      if (p) points.push(p);
      angle += (noise(seed, 80 + k) - 0.5) * 0.35;
      radius -= RADIUS * 0.12;
    }
    if (points.length < 2) continue;
    const alpha = hit.strength * (age < 0.05 || (age > 0.09 && age < 0.16) ? 1 : 0.35);
    for (const [width, color, a] of [
      [6, storm.glow, 0.35],
      [2.2, storm.light, 0.8],
      [0.9, '#ffffff', 1],
    ]) {
      ctx.globalAlpha = alpha * a;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, width * points[0].s * 0.1);
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
  }
}

/**
 * The storm, from the sky and the light at its end to the clouds and mist rushing past. `among` is
 * what flies among the clouds (`{ d, draw, shine }`, balls.js): each drawn at its depth, then its
 * `shine` glowing through the clouds.
 */
export function drawTunnel(ctx, view, storm, t, heard, speed, lowHits, among = []) {
  const flash = flashAt(lowHits, t);
  drawSky(ctx, view, storm, heard, flash);
  ctx.globalCompositeOperation = 'lighter';
  drawWarmth(ctx, view, t);
  drawSun(ctx, view, heard);
  drawRays(ctx, view, storm, t, heard);
  drawPortal(ctx, view, storm, t, heard);
  drawClouds(ctx, view, storm, t, flash, among);
  for (const item of among) item.shine?.(ctx);
  drawLightning(ctx, view, storm, t, lowHits);
  drawWisps(ctx, view, storm, heard, speed);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
