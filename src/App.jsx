// The one screen: the preview on one side, the song, look and video panels on the other.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExportPanel } from './features/export/ExportPanel.jsx';
import { LookPanel } from './features/look/LookPanel.jsx';
import { Player } from './features/player/Player.jsx';
import { SongPanel } from './features/song/SongPanel.jsx';
import { useSong } from './features/song/useSong.js';
import { formatById } from './shared/scene/formats.js';
import { paletteById } from './shared/scene/palettes.js';
import { renderFrame, titleBand } from './shared/scene/render.js';
import { prepareScene } from './shared/scene/scene.js';
import { CLEAN_FONT, loadTitleFont, titleFontById, titleSizeById } from './shared/scene/titles.js';
import { animationById, defaultCamera, KINDS, SOUND_KIND } from './shared/scene/kinds.js';

const START_LOOK = {
  animationId: KINDS[0].animations[0].id,
  paletteId: 'midnight',
  formatId: 'portrait',
  view: '3d', // the first animation, Marble Walk, is meant to be seen on its floor
  title: '', // typed by the person; it stays as songs change
  titleFontId: 'grenze',
  titleSizeId: 'large',
  camera: defaultCamera(KINDS[0]),
  flatZoom: 1, // how close the 2D view comes, in styles that zoom in 2D
  everyNote: false, // Marble Walk: a ball for every note, rather than one for each hand
  titleY: null, // where the title was dragged to, its top as a share of the height; null at the top
};

export function App() {
  const { song, loadFiles, instrumentId, setInstrument } = useSong();
  const [chosenLook, setLook] = useState(START_LOOK);
  // A recording has no notes, so it plays in a style drawn from the sound; the style chosen for
  // notes comes back with the next MIDI file or score.
  const hasNotes = song.notesFrom !== 'audio';
  const look = useMemo(
    () =>
      hasNotes || animationById(chosenLook.animationId).kind.fromSound
        ? chosenLook
        : { ...chosenLook, animationId: SOUND_KIND.animations[0].id, camera: defaultCamera(SOUND_KIND) },
    [chosenLook, hasNotes],
  );

  // The title's face is drawn once its file has arrived; the clean face stands in until then, so
  // the preview and the video never draw a face the canvas doesn't have.
  const [loadedFont, setLoadedFont] = useState(CLEAN_FONT);
  useEffect(() => {
    let current = true;
    loadTitleFont(titleFontById(look.titleFontId)).then(
      (font) => current && setLoadedFont(font),
      (error) => console.error(error),
    );
    return () => {
      current = false;
    };
  }, [look.titleFontId]);
  const titleFont = loadedFont.id === look.titleFontId ? loadedFont : CLEAN_FONT;

  const format = formatById(look.formatId);
  const scene = useMemo(
    () => prepareScene(song.notes, format, song.audio?.duration, song.audio),
    [song.notes, song.audio, format],
  );
  const frameLook = useMemo(
    () => ({
      animation: animationById(look.animationId),
      palette: paletteById(look.paletteId),
      title: look.title,
      titleFont,
      titleScale: titleSizeById(look.titleSizeId).scale,
      titleY: look.titleY,
      camera: look.view === '3d' ? look.camera : null,
      flatZoom: look.flatZoom,
      everyNote: look.everyNote,
    }),
    [look, titleFont],
  );
  const draw = useCallback((ctx, t) => renderFrame(ctx, scene, { ...frameLook, t }), [scene, frameLook]);
  const ready = song.status === 'ready' && song.audio && (scene.items.length > 0 || !hasNotes);

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start lg:gap-8 lg:py-10">
      <main className="flex min-w-0 flex-1 flex-col gap-4 lg:sticky lg:top-10">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Lumora</h1>
          <p className="text-muted">Watch a piano song or a recording come to light, and make it a video.</p>
        </header>
        <Player
          audio={song.audio}
          scene={scene}
          draw={draw}
          titleBand={titleBand(scene.layout, frameLook)}
          onTitleMove={(titleY) => setLook((l) => ({ ...l, titleY }))}
        />
      </main>
      <aside className="flex w-full flex-col gap-4 lg:w-[26rem] lg:shrink-0">
        <SongPanel
          song={song}
          scene={scene}
          onFiles={loadFiles}
          instrumentId={instrumentId}
          onInstrument={setInstrument}
        />
        <LookPanel look={look} onChange={setLook} hasNotes={hasNotes} />
        <ExportPanel
          scene={scene}
          audio={song.audio}
          look={frameLook}
          format={format}
          onFormat={(formatId) => setLook((l) => ({ ...l, formatId }))}
          name={look.title || song.title}
          disabled={!ready}
        />
      </aside>
    </div>
  );
}
