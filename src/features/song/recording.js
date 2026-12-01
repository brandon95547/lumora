// A recording (MP3, WAV, M4A…) read as it is: decoded by the browser at 48 kHz, the rate the
// mastering measures loudness at. Its notes aren't read (ADR 7), so it plays in the styles drawn
// from the sound (Doomsday).

/** The file's sound as an AudioBuffer. */
export async function readRecording(file) {
  const data = await file.arrayBuffer();
  return new OfflineAudioContext(2, 1, 48000).decodeAudioData(data);
}
