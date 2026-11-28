// Where a hand's balls are at time t in Marble Walk: they hop from note to note along the staff,
// landing on each of their hand's notes exactly as it sounds. A hand has one ball (a chord is one
// landing, on its top note for the right hand and its bottom note for the left, the melody and the
// bass), or a ball for every note: then a ball splits into as many as the next chord has notes, and
// extra balls close back together. Landings are worked out once per scene; reading them is a pure
// function of t.

const CHORD = 0.05; // notes starting this close together are one landing
const LONGEST_HOP = 0.9; // seconds: after a longer rest the ball waits on its note, then hops
const DROP = 0.6; // seconds the ball falls in before its first note

const paths = new WeakMap();

/**
 * A hand's landings: when, its melody or bass note, the chord's notes, and the `spots` its balls
 * stand on (that one note, or with `everyNote` each of the chord's notes, low to high).
 */
export function bouncePath(scene, hand, everyNote = false) {
  let cache = paths.get(scene);
  if (!cache) paths.set(scene, (cache = {}));
  const key = `${hand}:${everyNote}`;
  if (cache[key]) return cache[key];
  const landings = [];
  for (const note of scene.items) {
    if (note.hand !== hand) continue;
    const last = landings[landings.length - 1];
    if (last && note.start - last.time < CHORD) {
      const outer = hand === 'right' ? note.pitch > last.note.pitch : note.pitch < last.note.pitch;
      if (outer) last.note = note;
      last.notes.push(note);
    } else {
      landings.push({ time: note.start, note, notes: [note] });
    }
  }
  for (const landing of landings) {
    landing.spots = everyNote ? spotsOf(landing.notes) : [landing.note];
    // With one ball it stays on the playhead; with several, each sits on its own note head.
    landing.offset = everyNote ? (note) => note.dx : () => 0;
  }
  return (cache[key] = landings);
}

/** One spot for each pitch struck, low to high. */
const spotsOf = (notes) => [...new Map(notes.map((n) => [n.pitch, n])).values()].sort((a, b) => a.pitch - b.pitch);

/** The first landing after `t` (binary search). */
function nextIndex(landings, t) {
  let lo = 0;
  let hi = landings.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (landings[mid].time <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * The hand's balls at time t, each with: `y` across the staff and `dx` along it, `height` above it
 * (0 on landing), the `note` it is heading for (its color), `hop` 0–1 through the current hop, `lead`
 * on the melody or bass ball, and `lane` (0–1, low to high) to find it again at another moment.
 * Empty when the hand has no notes.
 */
export function ballsAt(landings, t, { space, pixelsPerSecond }) {
  if (!landings.length) return [];
  const i = nextIndex(landings, t);
  const to = landings[i];
  const from = landings[i - 1] ?? { ...landings[0], time: landings[0].time - DROP };
  const duration = to ? Math.min(to.time - from.time, LONGEST_HOP) : 0;
  const leave = to ? to.time - duration : Infinity;
  const waiting = t < leave;
  const u = waiting ? (to ? 0 : 1) : (t - leave) / duration;
  const top = Math.min(space * 6, Math.max(space * 0.8, duration * pixelsPerSecond * 0.7));
  // The first note is fallen onto, not hopped to.
  const height = waiting ? 0 : top * (i === 0 ? 1 - u * u : 4 * u * (1 - u));
  // Standing, a ball on each spot; hopping, enough for the fuller end, sharing the other's spots.
  const count = waiting ? from.spots.length : Math.max(from.spots.length, to.spots.length);
  // The melody's ball is the highest, the bass's the lowest.
  const leader = from.note.hand === 'right' ? count - 1 : 0;
  const spot = (landing, k) => {
    const note = landing.spots[Math.floor((k * landing.spots.length) / count)];
    return { note, y: note.y, dx: landing.offset(note) };
  };
  return Array.from({ length: count }, (_, k) => {
    const a = spot(from, k);
    const b = waiting ? a : spot(to, k);
    return {
      y: a.y + (b.y - a.y) * (waiting ? 0 : u),
      dx: a.dx + (b.dx - a.dx) * (waiting ? 0 : u),
      height,
      note: b.note,
      hop: u,
      lead: k === leader,
      lane: (k + 0.5) / count,
    };
  });
}

/** The ball in `lane` at time t (the hand's only ball, when it has one). Null when it has no notes. */
export function ballAt(landings, t, layout, lane = 0.5) {
  const balls = ballsAt(landings, t, layout);
  return balls[Math.floor(lane * balls.length)] ?? null;
}
