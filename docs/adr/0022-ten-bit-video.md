# 22. Videos in 10-bit color where the browser can

Date: 2026-12-01

Replaced by [ADR 23](0023-videos-that-play-everywhere.md): 10-bit only as HEVC, never AV1 or VP9.

## Context

The videos are full of long, soft gradients: glows, dark skies, the storm's clouds. In 8-bit color
those step into visible bands, worst in the dark. The person asked for the output to be made at a
higher depth when it can be. The frames are drawn on an 8-bit canvas; the banding they see comes
mostly from the encoder's own 8-bit color conversion and compression, which 10 bits avoid.

## Decision

- `exportVideo` asks for a 10-bit encoding first, in this order: **HEVC Main 10**
  (`hvc1.2.4.L123.B0`), **AV1** 10-bit (`av01.0.09M.10`), **VP9** profile 2 (`vp09.02.41.10`), each at
  level 4.1 (enough for 1080p at 60 fps). Mediabunny's `fullCodecString` sets the profile.
- When none can be made, it falls back to the 8-bit list as before (H.264 first).
- It reports what it made, and the Video panel shows it (for example "10-bit VP9").
- The quality setting moved from Mediabunny's deprecated `bitrate` option to `quality`, with the same
  value.

## Consequences

- Which file you get depends on the browser and machine: Chrome on a Mac with HEVC encoding gives
  10-bit HEVC; a browser with only VP9 gives 10-bit VP9, which QuickTime and the iPhone's Photos
  can't play (browsers, Android and YouTube can). The panel says so when it happens.
- The canvas itself is still 8-bit. Drawing in a deeper canvas (`colorType: 'float16'`) would go
  further, and is left for later.
