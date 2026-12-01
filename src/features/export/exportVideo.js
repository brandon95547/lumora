// Renders the whole song frame by frame and encodes it as an MP4, faster than real time,
// in the browser (WebCodecs through Mediabunny). Loaded the first time Export is pressed.
import {
  AudioBufferSource,
  BufferTarget,
  canEncodeVideo,
  CanvasSource,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
} from 'mediabunny';
import { renderFrame } from '../../shared/scene/render.js';
import { makeCanvas } from '../../shared/scene/sprites.js';

const YIELD_EVERY = 4; // frames between pauses that let the page repaint its progress

/**
 * Lets the page repaint its progress. A message to ourselves, not setTimeout, which browsers slow
 * to once a second in a background tab, so an export keeps its speed when you switch tabs.
 */
const nextTask = () =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(null);
  });

export class ExportError extends Error {
  name = 'ExportError';
}

/**
 * 10-bit color first, where this browser can encode it: the glows, the clouds and dark skies are
 * long, soft gradients, which 8 bits step into visible bands. HEVC (plays on Apple devices and
 * everywhere the platforms take uploads), then AV1, then VP9 (browsers and YouTube; not QuickTime).
 */
const DEEP = [
  { codec: 'hevc', fullCodecString: 'hvc1.2.4.L123.B0', name: 'HEVC' }, // Main 10, level 4.1
  { codec: 'av1', fullCodecString: 'av01.0.09M.10', name: 'AV1' }, // Main, level 4.1, 10-bit
  { codec: 'vp9', fullCodecString: 'vp09.02.41.10', name: 'VP9' }, // profile 2, level 4.1, 10-bit
];
const NAMES = { avc: 'H.264', hevc: 'HEVC', vp9: 'VP9', av1: 'AV1' };

/** The deepest video encoding this browser can make: `{ codec, fullCodecString?, name, depth }`, or null. */
async function videoEncodingFor(width, height, frameRate) {
  for (const deep of DEEP) {
    const can = await canEncodeVideo(deep.codec, {
      width,
      height,
      frameRate,
      fullCodecString: deep.fullCodecString,
    }).catch(() => false);
    if (can) return { ...deep, depth: 10 };
  }
  const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height, frameRate });
  return codec && { codec, name: NAMES[codec], depth: 8 };
}

export async function exportVideo({ scene, audio, look, fps, onProgress, signal }) {
  const { width, height } = scene.layout;
  const encoding = await videoEncodingFor(width, height, fps);
  if (!encoding) throw new ExportError('This browser cannot make videos. Try Chrome, Edge or Safari.');
  const audioCodec = audio
    ? await getFirstEncodableAudioCodec(['aac', 'opus'], {
        numberOfChannels: audio.numberOfChannels,
        sampleRate: audio.sampleRate,
      })
    : null;

  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d', { alpha: false });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, {
    codec: encoding.codec,
    fullCodecString: encoding.fullCodecString,
    quality: QUALITY_HIGH,
    keyFrameInterval: 2,
  });
  output.addVideoTrack(video, { frameRate: fps });
  const sound = audioCodec ? new AudioBufferSource({ codec: audioCodec, bitrate: QUALITY_HIGH }) : null;
  if (sound) output.addAudioTrack(sound);

  await output.start();
  const audioDone = sound ? sound.add(audio) : Promise.resolve();
  const frames = Math.ceil(scene.duration * fps);
  try {
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) throw new DOMException('Export stopped', 'AbortError');
      const t = i / fps;
      renderFrame(ctx, scene, { ...look, t });
      await video.add(t, 1 / fps);
      if (i % YIELD_EVERY === 0) {
        onProgress(i / frames);
        await nextTask();
      }
    }
    await audioDone;
    await output.finalize();
  } catch (error) {
    await output.cancel();
    throw error;
  }
  onProgress(1);
  const blob = new Blob([output.target.buffer], { type: 'video/mp4' });
  return { blob, codec: encoding.name, depth: encoding.depth };
}
