// The song being animated: its notes, where they came from, and the instrument that plays them; or a
// recording, which has its own sound and no notes.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalizeNotes } from '../../shared/notes.js';
import { kindOf, titleFromFile } from './decode.js';
import { DEMO_TITLE, demoNotes } from './demo.js';
import { instrumentById, voiceFor } from './instruments.js';
import { master } from './master.js';
import { readRecording } from './recording.js';
import { synthesize } from './synth.js';

const EMPTY = {
  status: 'loading', // loading | reading | voicing (fetching the instrument, then making the sound) | ready | error
  title: '',
  audio: null,
  notes: [],
  notesFrom: null, // 'demo' | 'midi' | 'score' | 'audio' (a recording: no notes)
  step: null, // while voicing: 'instrument' (fetching its samples), 'sound' (rendering), 'master'
  progress: 0, // 0–1 through the step
  loudness: null, // { lufs, truePeak } of the mastered sound
  error: '',
};

// Each kind of file is read by its own module, loaded the first time one is dropped.
const READERS = {
  midi: () => import('./midi.js').then((m) => m.readMidi),
  score: () => import('./musicxml.js').then((m) => m.readMusicXml),
};
const UNREADABLE = {
  midi: 'That MIDI file could not be read, or it has no notes.',
  score: 'That score could not be read, or it has no notes. Export it from your notation app as MusicXML.',
  audio: 'That recording could not be read. Try an MP3, WAV or M4A file.',
};

const FIRST_INSTRUMENT = instrumentById(null).id;
const INSTRUMENT_FAILED = 'The instrument’s sounds could not be loaded. Check the connection and try again.';

export function useSong() {
  const [song, setSong] = useState(EMPTY);
  const load = useRef(0); // the latest load wins; older ones stop updating state
  const songRef = useRef(song);
  useLayoutEffect(() => {
    songRef.current = song;
  });

  // A plain sentence for the person, the detail for the console.
  const fail = useCallback((id, message, error) => {
    console.error(error);
    const said = error?.instrument ? INSTRUMENT_FAILED : message;
    if (load.current === id) setSong((s) => ({ ...s, status: 'error', error: said }));
  }, []);

  const [instrumentId, setInstrumentId] = useState(FIRST_INSTRUMENT);
  const instrument = useRef(FIRST_INSTRUMENT); // read by play(), which runs outside render

  /** Plays notes on the chosen instrument: fetches what it needs, then renders the sound. */
  const play = useCallback(async (id, raw, title, notesFrom) => {
    const notes = normalizeNotes(raw);
    if (!notes.length) throw new Error('no notes');
    const progress = (step) => (p) => {
      if (load.current === id) setSong((s) => ({ ...s, status: 'voicing', step, progress: p }));
    };
    progress('instrument')(0);
    const voice = await voiceFor(instrument.current, notes, progress('instrument')).catch((cause) => {
      throw Object.assign(new Error('the instrument could not be loaded', { cause }), { instrument: true });
    });
    progress('sound')(0);
    const audio = await synthesize(notes, voice, progress('sound'));
    progress('master')(0);
    await new Promise((resolve) => setTimeout(resolve, 30)); // let the panel say so before the work
    const loudness = master(audio); // to the platforms' loudness; see master.js
    if (load.current === id) setSong({ ...EMPTY, status: 'ready', title, audio, notes, notesFrom, loudness });
  }, []);

  /** Takes a recording as it is: its sound, mastered like every song, and no notes. */
  const hear = useCallback(async (id, file) => {
    const audio = await readRecording(file);
    if (load.current === id) setSong((s) => ({ ...s, status: 'voicing', step: 'master', progress: 0 }));
    await new Promise((resolve) => setTimeout(resolve, 30)); // let the panel say so before the work
    const loudness = master(audio);
    if (load.current === id)
      setSong({ ...EMPTY, status: 'ready', title: titleFromFile(file.name), audio, notesFrom: 'audio', loudness });
  }, []);

  useEffect(() => {
    const id = ++load.current;
    play(id, demoNotes(), DEMO_TITLE, 'demo').catch((error) =>
      fail(id, 'The demo could not be played in this browser.', error),
    );
  }, [play, fail]);

  const loadFiles = useCallback(
    async (files) => {
      const list = [...files];
      // Notes first: a score or MIDI file dropped beside a recording is the song.
      const file = list.find((f) => READERS[kindOf(f)]) ?? list.find((f) => kindOf(f) === 'audio');
      if (!file) {
        setSong((s) => ({
          ...s,
          status: 'error',
          error: 'Drop a MIDI file, a MusicXML score (.mid, .musicxml, .mxl) or a recording (.mp3, .wav, .m4a).',
        }));
        return;
      }
      const id = ++load.current;
      const kind = kindOf(file);
      setSong((s) => ({ ...s, status: 'reading', error: '' }));
      try {
        if (kind === 'audio') await hear(id, file);
        else await play(id, await (await READERS[kind]())(file), titleFromFile(file.name), kind);
      } catch (error) {
        fail(id, UNREADABLE[kind], error);
      }
    },
    [play, hear, fail],
  );

  /** Plays the current song again on another instrument. */
  const setInstrument = useCallback(
    async (next) => {
      instrument.current = next;
      setInstrumentId(next);
      const current = songRef.current;
      if (!current.notes.length) return;
      const id = ++load.current;
      try {
        await play(id, current.notes, current.title, current.notesFrom);
      } catch (error) {
        fail(id, INSTRUMENT_FAILED, error);
      }
    },
    [play, fail],
  );

  return { song, loadFiles, instrumentId, setInstrument };
}
