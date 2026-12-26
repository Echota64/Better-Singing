// Turns exercises and songs into timed notes and sounds. Pure functions.
import { L } from './i18n.js';
import { fitShift, rootsFor } from './voice.js';

const triad = (root, t, d, vel) => [-12, -5, 0, 4].map(s => ({ t, d, midi: root + s, vel }));

export function buildScale(ex, range, guide) {
  const beat = 60 / ex.bpm, pitches = ex.pattern.flatMap(p => [p[0], p[3]]).filter(p => p != null);
  const lo = Math.min(...pitches), hi = Math.max(...pitches);
  const roots = rootsFor(lo, hi, ex.reps, range, ex.zone || 0);
  const notes = [], sounds = [];
  let t = 0.2;
  const lay = (root, demo) => {
    const lead = Math.max(1, beat * 2);
    sounds.push(...triad(root, t, lead * 0.8, 0.09), { t, d: lead * 0.8, midi: root, vel: 0.22 });
    t += lead;
    for (const [s, b, syl, to] of ex.pattern) {
      if (s != null) notes.push({ t, d: b * beat, midi: root + s, syl: demo ? L('listen') : syl, glideTo: to == null ? undefined : root + to, demo, swell: ex.swell && !demo });
      t += b * beat;
    }
    if (demo) notes.filter(n => n.demo).slice(1).forEach(n => { n.syl = ''; });
    t += Math.min(0.5, beat);
  };
  if (!guide && ex.pattern.length > 3) lay(roots[0], true);
  roots.forEach(r => lay(r, false));
  return { notes, sounds, stretch: hi - lo > range.high - range.low };
}

export function buildEar(ex, range) {
  const beat = 60 / ex.bpm, all = ex.tasks.flat(), { shift } = fitShift(Math.min(...all), Math.max(...all), range);
  const notes = []; let t = 0.4;
  for (const task of ex.tasks) {
    const len = task.length > 2 ? 1.2 : 2;
    task.forEach((s, i) => { notes.push({ t, d: beat * len, midi: s + shift, demo: true, syl: i ? '' : L('listen') }); t += beat * len; });
    t += beat;
    task.forEach((s, i) => { notes.push({ t, d: beat * len, midi: s + shift, syl: i ? '' : L('you') }); t += beat * len; });
    t += beat;
  }
  return { notes, sounds: [] };
}

export function buildSong(song, range, { speed = 1, key = 0 } = {}) {
  const beat = 60 / (song.bpm * speed), fit = fitShift(song.lo, song.hi, range), shift = fit.shift + key, start = song.group * beat + 0.2;
  const notes = song.notes.map(n => ({ t: start + n.b * beat, d: n.d * beat, midi: n.midi + shift, syl: n.syl.replace(/-$/, ''), line: n.line }));
  const sounds = [{ t: 0.05, d: Math.min(1.6, song.group * beat * 0.8), midi: notes[0].midi, vel: 0.25 }];
  for (let i = 0; i < song.group; i++) if (song.group < 6 || i % 3 === 0) sounds.push({ t: 0.2 + i * beat, click: true, strong: !i });
  const step = song.group === 6 ? 3 : song.group === 4 ? 2 : 1;
  for (const c of song.chords) {
    if (!c.chord) continue;
    const root = 48 + (c.chord.root + shift % 12 + 12) % 12, base = root > 54 ? root - 12 : root;
    for (let k = 0; k < c.d; k += step) {
      const t = start + (c.b + k) * beat, d = Math.min(step, c.d - k) * beat * 0.9;
      if (!k) sounds.push({ t, d: c.d * beat * 0.8, midi: base - 12, vel: 0.13 });
      for (const s of [0, c.chord.minor ? 3 : 4, 7]) sounds.push({ t, d, midi: base + s, vel: k ? 0.04 : 0.06 });
    }
  }
  return { notes, sounds, stretch: fit.stretch, shift };
}
