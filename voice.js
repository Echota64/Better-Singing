// Voice type estimate and key selection.
// low/high: usual sung range. tLow/tHigh/tComfort: what a typical untrained singer reaches in the test.
export const TYPES = [
  { id: 'bass', name: 'Bass', low: 40, high: 64, tLow: 38, tHigh: 62, tComfort: 45, about: 'The lowest voice, with weight and resonance at the bottom. Your work is mostly in keeping the top light instead of pushing it.' },
  { id: 'baritone', name: 'Baritone', low: 43, high: 67, tLow: 42, tHigh: 66, tComfort: 49, about: 'The most common lower voice, sitting between bass and tenor. Blending into a mixed sound above middle C is where you gain the most.' },
  { id: 'tenor', name: 'Tenor', low: 48, high: 72, tLow: 46, tHigh: 71, tComfort: 53, about: 'A high voice that shines above middle C. Learn to pass into head voice early and you will not need to shout the top notes.' },
  { id: 'alto', name: 'Alto (contralto)', low: 53, high: 77, tLow: 51, tHigh: 74, tComfort: 56, about: 'A warm, low treble voice. Keep chest voice relaxed at the bottom and give the notes around A4 patient, light practice.' },
  { id: 'mezzo', name: 'Mezzo-soprano', low: 57, high: 81, tLow: 54, tHigh: 78, tComfort: 59, about: 'The middle treble voice, with a full middle and a flexible top. You can sing most songs in the original key.' },
  { id: 'soprano', name: 'Soprano', low: 60, high: 84, tLow: 57, tHigh: 82, tComfort: 62, about: 'The highest voice, at ease above C5. Build the middle as carefully as the top so the whole voice stays even.' },
];
export const typeById = id => TYPES.find(t => t.id === id);

/** Best matches first. The lowest note counts most: it changes least with training. */
export function classify({ low, high, comfort }) {
  return TYPES.map(t => ({
    ...t,
    distance: 1.5 * Math.abs(low - t.tLow) + 0.6 * Math.abs(high - t.tHigh) + (comfort == null ? 0 : 0.6 * Math.abs(comfort - t.tComfort)),
  })).sort((a, b) => a.distance - b.distance);
}

/** Semitones to move a melody spanning lo..hi so it sits in the singer's comfortable range. */
export function fitShift(lo, hi, range) {
  const span = hi - lo, width = range.high - range.low;
  let shift = Math.round((range.low + range.high) / 2 - (lo + hi) / 2);
  if (span <= width) {
    if (hi + shift > range.high) shift = range.high - hi;
    if (lo + shift < range.low) shift = range.low - lo;
  }
  return { shift: Math.round(shift), stretch: span > width };
}

/** Starting notes for a pattern repeated upwards in semitones around the middle of the range. */
export function rootsFor(patLo, patHi, reps, range, zone = 0) {
  const { shift } = fitShift(patLo, patHi, range);
  let first = shift - Math.floor((reps - 1) / 2) + zone;
  const maxFirst = Math.round(range.high) - patHi - (reps - 1), minFirst = Math.round(range.low) - patLo;
  if (minFirst <= maxFirst) first = Math.max(minFirst, Math.min(maxFirst, first));
  return Array.from({ length: reps }, (_, i) => first + i);
}
