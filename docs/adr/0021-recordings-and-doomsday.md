# 21. Recordings come back, for a style drawn from the sound

Date: 2026-12-01

Changes [ADR 7](0007-notes-from-scores-not-recordings.md) in one part: a recording can be dropped
again. Its notes are still not read.

## Context

The person wanted to bring in an audio file, and a new style, Doomsday: a dark ball and a light ball
that move with the sound as closely as possible, flying through a tunnel toward another dimension.
At first the tunnel ran through a galaxy; it was then changed to dark, majestic storm clouds.
ADR 7 stopped reading recordings because finding their notes (Basic Pitch) was unreliable. Doomsday
doesn't need notes: it follows the sound itself.

## Decision

- **A recording is read as sound only** (`src/features/song/recording.js`): decoded by the browser
  at 48 kHz, mastered to −14 LUFS like every song, with no notes (`notesFrom: 'audio'`). No
  transcription comes back, and no library is added.
- **Styles say what they need.** A style drawn from the sound says `fromSound` (Doomsday); the
  others need notes. With a recording, the others show but are disabled (the shared `Choice` gained
  a `disabled` option), and the look shown is Doomsday's. The style picked for notes is kept and
  comes back with the next MIDI file or score: the swap is derived in `App.jsx`, not stored.
- **The scene carries the sound** (`scene.audio`). Doomsday reads it once into levels 100 times a
  second (`doomsday/sound.js`): the low end under 160 Hz and the high end over 2.8 kHz (two-pole
  filters), each normalized to the song's own loud moments, smoothed to rise fast and fall slowly;
  the hits in each end (jumps in log loudness well above the jumps around them); and running totals
  of speed and spin, so the distance flown is read straight at t. Every frame stays a pure function
  of t, so preview and export agree.
- **Doomsday works with every song.** A MIDI song or score is heard through its own rendered sound.
- **Through the Storm** (`doomsday/tunnel.js`, `balls.js`): our own simple camera inside a gently
  winding tunnel (it bends less than its width within sight, so clouds never close across it). The
  walls are cloud puffs, pre-drawn once per shade, lit more toward the light at the end and thinning
  into its haze; bass hits set off lightning; mist streaks past at the speed of the sound.

## Consequences

- The Instrument menu, and the notes, hands and key, aren't shown for a recording.
- Reading a four-minute song's sound takes well under a second, once, the first time Doomsday
  draws it.
- The first screen grew about 4 KB (gzipped), within the 10 KB alarm.

## Update: the balls follow what is moving

The balls first circled each other at a pace set by loudness. They now trace the music's lines
(`doomsday/lines.js`): the sound's spectrum is read (a 1024-point FFT of the sound at 24 kHz, every
20 ms, filled in to 100 readings a second), and in the low register (55–400 Hz) and the high
(400 Hz–6 kHz) the pitches that just got louder count most, so a violin's moving melody draws the
light ball's line rather than a held chord or a cymbal. A ball's height is its line's pitch, and how
much is changing sets how wide and fast it swings and how far on ahead it flies, out into the
clouds. The clouds now draw the balls among them by depth, so a ball passes behind the nearer
clouds, with its light glowing through. A four-minute song is read in about a second, once.

## Update: both balls in bands C–H

Looking at the Wave view, the person chose the stretch of bands C to H (80 Hz–1.6 kHz) for the
balls. It is split at 400 Hz between them: the dark ball follows C–E (80–400 Hz), the light ball F–H
(400 Hz–1.6 kHz). Each ball's line, its level and its hits (and so the thrown balls, and the
lightning from the dark ball's) now all come from its own register (`LOW` and `HIGH` in
`doomsday/lines.js`), instead of the level from under 160 Hz and over 2.8 kHz.
