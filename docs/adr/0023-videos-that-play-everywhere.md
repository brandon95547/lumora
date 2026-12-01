# 23. Videos that play everywhere

Date: 2026-12-01

Replaces [ADR 22](0022-ten-bit-video.md).

## Context

ADR 22 asked for 10-bit video first as HEVC, then AV1, then VP9. On the person's Mac the browser
couldn't make 10-bit HEVC, so it made 10-bit VP9, and QuickTime refused the file ("contains media
that is not supported"). iPhone Photos can't play VP9 either, and the platforms the videos are made
for may not take it. A video that doesn't open is worse than one with slightly smoother gradients.

## Decision

- **10-bit only as HEVC** (Main 10), which QuickTime, iPhones and the platforms all play.
- **Otherwise 8-bit H.264**, or 8-bit HEVC where H.264 can't be made. AV1 and VP9 are never made.
- **Sound only as AAC.** Opus in MP4 plays in browsers but not in QuickTime. A browser that can't
  make AAC gets a plain message instead of a video that won't open.
- The Video panel still says what it made, and says why when it is 8-bit.

## Consequences

- Where the browser has no 10-bit HEVC encoder (as on the person's Mac today), videos are 8-bit
  H.264 and gradients can band a little.
- Every video Lumora makes opens in QuickTime.
