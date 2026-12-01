// Doomsday: drawn from the sound itself, not the notes, so it plays a recording as well as a MIDI
// song or a score. A dark ball (the low end) and a light ball (the high end) fly down a tunnel of
// dark storm clouds toward a blaze of light, the way into another dimension (Through the Storm). In
// 3D the camera can look off the tunnel's line; in 2D it looks straight down it.
import { litColor } from '../palettes.js';
import { ballsAmong, THROWN_LIFE } from './balls.js';
import { hitsBetween, soundAt, soundOf } from './sound.js';
import { drawTunnel, FLASH_LIFE, stormColors, tunnelView } from './tunnel.js';

const DOOMSDAY_ANGLES = [
  { id: 'straight', label: 'Straight', turn: 0, tilt: 0, zoom: 1 },
  { id: 'banked', label: 'Banked', turn: 14, tilt: -6, zoom: 1 },
  { id: 'close', label: 'Close', turn: 0, tilt: 4, zoom: 1.5 },
  { id: 'wide', label: 'Wide', turn: 0, tilt: 0, zoom: 0.65 },
];

export const throughTheStorm = {
  id: 'doomsday-storm',
  name: 'Through the Storm',
  description:
    'A dark ball (the low end of the sound) and a light ball (the high end) fly through dark storm clouds toward the light, moving with the music; the bass sets off lightning.',
  draw(ctx, scene, t, palette, camera) {
    const sound = scene.audio ? soundOf(scene.audio) : null;
    const heardAt = (time) => soundAt(sound, time);
    const heard = heardAt(t);
    const speed = (heard.travel - heardAt(t - 0.05).travel) / 0.05;
    const view = tunnelView(scene.layout, camera, t, heard.travel);
    const colors = {
      dark: litColor(palette, { hand: 'left', pitch: 48 }),
      light: litColor(palette, { hand: 'right', pitch: 72 }),
    };
    const recent = (hits) => hitsBetween(hits, t - THROWN_LIFE, t);
    const balls = ballsAmong(view, t, heardAt, { low: recent(sound?.lowHits), high: recent(sound?.highHits) }, colors);
    const flashes = hitsBetween(sound?.lowHits, t - FLASH_LIFE, t);
    drawTunnel(ctx, view, stormColors(palette), t, heard, speed, flashes, balls);
  },
};

function render(ctx, scene, t, animation, palette, camera) {
  animation.draw(ctx, scene, t, palette, camera);
}

export const doomsdayKind = {
  id: 'doomsday',
  name: 'Doomsday',
  description: 'Balls moved by the sound itself fly through dark storm clouds into another dimension.',
  fromSound: true, // drawn from the sound, so a recording (which has no notes) can use it
  animations: [throughTheStorm],
  angles: DOOMSDAY_ANGLES,
  defaultAngle: 'straight',
  turnRange: [-30, 30],
  tiltRange: [-20, 20],
  zoomRange: [0.6, 1.8],
  render,
};
