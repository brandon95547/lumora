# Lumora

Drop in a piano song (a MIDI file or a MusicXML score) and watch it light up a musical staff: every note glows on its line or space
as it plays. Or drop in a recording (MP3, WAV, M4A…) and watch its sound drive the Doomsday style. Pick an animation style and a color scheme, then make an MP4 in 9:16 (TikTok, Reels,
Shorts) or 16:9 (YouTube).

Everything happens in your browser. Nothing is uploaded.

## Run it

```bash
npm install
npm run dev
```

Then open <http://localhost:5180>. A short demo is loaded so you can try every style at once.

## Use it

1. **Song.** Drop a MIDI file (`.mid`, `.midi`, `.kar`) or a MusicXML score (`.musicxml`, `.mxl`,
   `.xml`). Every notation app exports MusicXML: in MuseScore it is File → Export → MusicXML. The
   song plays with a built-in piano voice, so the lights and the sound always match.

   A **recording** (`.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, `.flac`, `.aiff`…) plays as it is. Its
   notes aren't read (ADR 7), so it plays in the styles drawn from the sound, Doomsday; the others
   show but can't be picked until a MIDI file or score is dropped, and then the style you had comes
   back. A MIDI file or score dropped beside a recording is taken over it.

   A score's piano staves say which hand plays each note: the upper staff the right hand, the lower
   the left. A score with a piano and other parts (a vocal line) is read for the piano alone.
   Repeats and first and second endings play as written; D.C., D.S. and codas play straight
   through. A MIDI file says the hands when its tracks are named for them ("RH", "Left") or it has
   exactly two tracks, the higher one the right hand. The Song panel says where the hands came
   from.

   **Instrument** (for notes, not a recording) picks what plays it: Grand Piano, Upright Piano, Rhodes Electric Piano (recordings
   of real instruments, fetched the first time a song needs them) or the Soft Synth (made in the
   browser).

   Every song is **mastered** for the video platforms: raised or lowered to **−14 LUFS** integrated
   loudness (ITU-R BS.1770, EBU R128 gating; what TikTok, Reels and YouTube play at) with a
   look-ahead limiter keeping peaks under **−1 dBTP**. The Song panel shows the result, and the
   video carries it.

2. **Style.** Choose **Staff** (Marble Walk), **Piano** (Falling Notes), **Galaxy** (Shooting Stars) or
   **Doomsday** (Through the Storm). Then
   **2D** or **3D**: in 3D, pick a camera angle and fine-tune it with Turn, Tilt and Distance; a
   gentle drift keeps the camera alive. **Save this angle** keeps the camera as it is under a name,
   in this browser, beside the ready-made angles.
3. **Colors.** Pick a color scheme from the menu.
4. **Title.** Type the title shown at the top of the video (none until you type one; it stays as you
   change songs), then its **Title font** (Grenze Gotisch, Fraktur, Pirata One, New Rocker or Clean)
   and **Title size** (Small, Medium, Large or Huge; Huge is 156 px tall in 9:16). **Drag the title**
   up or down on the preview to move it, or give the preview focus and use the up and down arrow
   keys (Shift moves it further). It always stays inside the frame. **Put the title back at the top**
   undoes the move.
5. **Video.** Choose the shape (9:16 or 16:9) and 30 or 60 fps, and press **Make the video**. It
   renders faster than real time; then download the MP4, named after the title (or the song's file
   when there is none). The video always plays everywhere (QuickTime, iPhone Photos, TikTok, Reels, YouTube): AAC sound,
   and **10-bit HEVC** when the browser can encode it, so the long, soft gradients of the glows, clouds
   and skies don't step into bands; otherwise standard 8-bit H.264. The Video panel says which it made.

The options are in one accordion: opening a section closes the others, and each section's header
sums up what is set inside it.

Space plays and pauses the preview.

**Wave** (beside the timeline) covers the stage with the spectrum of what is playing now, from the
deepest bass on the left to the highest highs on the right, on the ear's scale (every octave the
same width). It is split into lettered bands, **A** (20–40 Hz) to **N** (16–20 kHz), grouped into
bass (A–D), mids (E–I) and highs (J–N), with each band's range listed below; the loudest band's
letter lights up. Two lines under the graph mark the stretches Doomsday's balls follow: the dark
ball 80–400 Hz (C–E) and the light ball 400 Hz–1.6 kHz (F–H). Use the letters to say which part of
the sound a ball should follow. Press Wave again, its × or Escape to hide it.

### Styles and animations

**Staff:** the song lights up a grand staff.

In **Marble Walk** (the first animation, and where Lumora opens) the staff lies on a dark,
polished marble floor and runs on ahead like a road. A glass ball for each hand hops along it,
landing on every note as it sounds (a chord is one landing, on the right hand's top note or the left
hand's bottom note), with its shadow and reflection on the floor below. With **A ball for every
note** switched on, each note of a chord gets its own ball: a ball splits into as many as the chord
needs, and they close back together for a single note (the balls are a little smaller, and a big
chord's beam rises through one of them). The floor's tiles, the
staff and the lit notes travel toward the camera with the music, so the balls seem to walk across
the floor. The clefs pass by as the song begins. As the song goes on, translucent ghosts fly across the stage,
more often as it builds; and at its most energetic moments (never two within 8 seconds) the floor
heats up with an ember glow and a faint mist rises off it. The balls catch fire about a fifth of the
way in and burn hotter as the song builds, and on a big chord (three notes or more, at most one beam
every 3 seconds per ball) a beam of light shoots up through the ball. Its own angles: Walk, Behind, Beside,
Overhead.
In 2D you look straight down at the floor.

**Piano:** in **Falling Notes** bars of light run to a grand piano's 88 keys and press them as they
land; the keys are solid and tip down when played. In 2D the camera looks straight down at the keys
the song uses, like a lesson video; in 3D it films from an angle (Player, Side or Overhead)
and follows the music along the keyboard. In 2D, **Zoom** comes in on the keys (up to 4×) and the
camera follows the music along them.

**Galaxy:** in **Shooting Stars** a keyboard floats in space, under a slowly turning spiral galaxy
with nebula clouds in the palette's colors and stars all around. The galaxy is where the notes come
from: the left hand's stars live along one spiral arm and the right hand's along the other, each arm
faintly in its hand's color. A few seconds before its note a star shows in its arm, twinkling, and
brightens as its time comes; then it leaves the galaxy and flies in a curve all the way to its key,
faster and bigger as it comes, trailing light, and lands exactly as the note sounds, scattering
sparkles; the key glows while the note is held. The galaxy always hangs high in the frame, whatever
the angle. In 3D the angles are Player, Side, Keys (close on the keys) and Wide. **Follow the keys
being played** moves the camera along the keyboard to where the music is, so you can stay zoomed in
close (Distance goes up to 4×). In 2D the camera looks straight down, the galaxy at the top.

**Doomsday:** drawn from the sound itself, not the notes, so it plays a recording as well as a MIDI
song or a score. In **Through the Storm** a dark ball and a light ball fly down a tunnel of dark,
towering storm clouds toward a blaze of light at its end, the way into another dimension, with rays
of that light falling through the gaps, mist streaking past, and a faint warm glow (amber, rose,
gold) slowly fading in and out behind the clouds. When a melody's risen notes ring (the Wave view's bands G–H, 630 Hz–1.6 kHz), a faint golden
light swells behind the clouds, high above the tunnel's end, as if the sun were shining behind
everything, and fades as they do. The sound is read 100 times a second (`doomsday/sound.js`, `lines.js`). Each ball traces
the line its register's moving sound draws: the dark ball the low register (80–400 Hz, bands C–E: bass line,
cellos), the light ball the high (400 Hz–1.6 kHz, bands F–H: violins, voices, the melody). In each register the pitches
that just got louder (new notes, a bow's swell, vibrato) count most, so a ball follows what is
moving rather than what is merely loud: it rises as its line climbs and falls as it descends, and
the busier its register, the wider and faster it swings, out into the clouds of the walls and on
ahead into them, passing behind the nearer clouds with its light glowing through. Each ball swells
with how loud its own register is, and the tunnel
rushes by faster the louder the whole sound is, and faster still as the song goes on (two and a half
times as fast by its end). Both shine with a heavenly light: the dark ball like the sun in an eclipse, a black sphere with a blazing corona, a burning rim and a jewel of light turning round its edge; the light ball radiant, white-hot in a golden bloom, with a halo and a star's glint. Their rays lengthen and their halos widen as their register swells. Each hit in a register throws off a smaller ball of its kind that spirals away into the
light, and each hit in the dark ball's register sets off lightning in the clouds. In 3D the angles are Straight, Banked,
Close and Wide; in 2D the camera looks straight down the tunnel.

**Which hand plays a note** comes from the file when it says (a score's staff, a MIDI track).
Otherwise it is worked out from the music (`src/shared/hands.js`), not from a fixed line at middle
C: each hand's position is followed through the song, and every chord is divided between the hands
by how close each note is to where that hand has just been, how far a hand can stretch and how many
notes it can hold. A left hand that climbs above middle C stays the left hand. The hands decide the
two colors of a two-color palette, and which ball a note belongs to in Marble Walk.

## Check it

```bash
npm run check
```

That runs ESLint, Prettier, the tests, the build and the size budgets, as CI does on every push.
After a change that makes the app bigger on purpose, run `node scripts/check-budgets.mjs --update`
and say why in the commit.

## How it is put together

| Path                            | What it is                                                               |
| ------------------------------- | ------------------------------------------------------------------------ |
| `src/App.jsx`                   | The one screen: preview, and the Song, Look and Video panels.            |
| `src/features/song/`            | Reading MIDI, MusicXML (each loaded when first used), recordings, synth. |
| `src/features/look/`            | The Style, Colors and Title sections, and saved camera angles.           |
| `src/features/player/`          | The live preview, its transport, and the Wave view of the spectrum.      |
| `src/features/export/`          | Rendering and encoding the MP4 (loaded when first used).                 |
| `src/shared/scene/`             | What every scene shares: views and the camera, palettes, `renderFrame`.  |
| `src/shared/scene/kinds.js`     | The styles (Staff, Piano, Galaxy, Doomsday) and their animations.        |
| `src/shared/scene/staff/`       | The staff: pitch math, layout, glyphs, the marble floor, Marble Walk.    |
| `src/shared/scene/piano/`       | The piano: keyboard geometry, the keys, Falling Notes.                   |
| `src/shared/scene/galaxy/`      | Space, and the stars that shoot onto the keys (the piano's keys).        |
| `src/shared/scene/doomsday/`    | Reading the sound, the storm's tunnel, and the dark and light balls.     |
| `src/shared/audio/`             | The FFT, and a sound's spectrum at a moment.                             |
| `src/shared/ui/`                | Buttons, choices, panels, icons.                                         |
| `scripts/build-instruments.mjs` | Builds `public/instruments/<id>/` from a sample library (macOS).         |
| `scripts/build-glyphs.mjs`      | Writes `src/shared/scene/staff/glyphs.js` from the Bravura font.         |
| `scripts/check-budgets.mjs`     | Size budgets, checked in CI against `budgets.json`.                      |
| `docs/adr/`                     | Decisions and why.                                                       |

Features import only `src/shared/`, never each other; ESLint enforces it.

Marble Walk is drawn on the marble floor (`staff/floor.js`) and gives a `drawRaised` for what shows
in the polish. An animation may carry its own camera `rig` (angles and slider ranges), as Marble Walk
does; otherwise it uses its style's.

**A new animation** is one file in its style's folder (`src/shared/scene/staff/` or `piano/`),
listed in that folder's `index.js`, with `id`, `name`, `description` and `draw`. A staff animation
draws with the helpers in `staff/common.js`; a piano animation gets the model too,
`draw(ctx, scene, t, palette, view, model)`, and draws the keys with `piano/instrument.js`. Both
work in 2D and 3D because every helper projects through the view. Keep it a pure function of `t`.

**A new style** is a folder beside `staff/` and `piano/` whose `index.js` gives its animations,
camera angles and `render`, added to `kinds.js`. A style whose 2D view can come closer gives a
`flatZoomRange`, and its `render` takes `{ flatZoom }` after the camera. A style drawn from the sound
rather than the notes says `fromSound`, and reads it with `soundOf(scene.audio)`.

**A new color scheme** is one entry in `src/shared/scene/palettes.js`.

## Credits

- Grand Piano: [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) by
  Alexander Holm (CC BY 3.0).
- Upright Piano: [Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html) by
  FreePats (CC0).
- Title fonts (SIL Open Font License, each license beside its file in `src/shared/scene/fonts/`):
  Grenze Gotisch (subset to Latin), UnifrakturMaguntia, Pirata One, New Rocker.
- Rhodes Electric Piano: [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d) by Jeff
  Learman (CC BY 4.0).

- Music glyphs: [Bravura](https://github.com/steinbergmedia/bravura) by Steinberg (SIL OFL 1.1).
- Video encoding: [Mediabunny](https://mediabunny.dev) (MPL-2.0).
- Icons: [Lucide](https://lucide.dev) shapes (ISC).
