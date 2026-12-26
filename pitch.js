import { lang } from './i18n.js';
// Pitch detection (YIN) and note helpers. No browser APIs, so it can be unit tested.
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
// German note names: H is the English B, and B is the English B flat.
const NAMES_DE = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
export const freqToMidi = f => 69 + 12 * Math.log2(f / 440);
export const midiToFreq = m => 440 * 2 ** ((m - 69) / 12);
export const noteName = m => { const r = Math.round(m); return (lang() === 'de' ? NAMES_DE : NAMES)[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };
export const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

/** Move a pitch by whole octaves so it sits as close as possible to the target. */
export const foldTo = (midi, target) => midi - 12 * Math.round((midi - target) / 12);

export const rms = buf => { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); };

export class PitchDetector {
  constructor(sampleRate, { min = 60, max = 1500, threshold = 0.15 } = {}) {
    this.rate = sampleRate / 2;               // the signal is halved before analysis
    this.tauMin = Math.floor(this.rate / max);
    this.tauMax = Math.ceil(this.rate / min);
    this.threshold = threshold;
    this.diff = new Float32Array(this.tauMax + 2);
  }
  /** Returns {freq, clarity}; freq is 0 when no clear pitch is present. */
  detect(input) {
    const n = input.length >> 1;
    if (!this.buf || this.buf.length !== n) this.buf = new Float32Array(n);
    const x = this.buf, d = this.diff, max = this.tauMax;
    for (let i = 0; i < n; i++) x[i] = (input[2 * i] + input[2 * i + 1]) / 2;
    const w = Math.min(1024, n - max - 1);
    d[0] = 1;
    let run = 0;
    for (let t = 1; t <= max + 1; t++) {
      let s = 0;
      for (let i = 0; i < w; i++) { const v = x[i] - x[i + t]; s += v * v; }
      run += s;
      d[t] = run > 0 ? s * t / run : 1;       // cumulative mean normalised difference
    }
    let tau = -1;
    for (let t = this.tauMin; t <= max; t++) {
      if (d[t] < this.threshold) { while (t + 1 <= max && d[t + 1] < d[t]) t++; tau = t; break; }
    }
    if (tau < 1) return { freq: 0, clarity: 0 };
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a - 2 * b + c;
    const shift = den ? Math.max(-1, Math.min(1, (a - c) / (2 * den))) : 0;
    return { freq: this.rate / (tau + shift), clarity: 1 - b };
  }
}

/** Reports a note once it has been held steadily, which filters out slides and squeaks. */
export class StableNote {
  constructor(hold = 0.5, spread = 1.3) { this.hold = hold; this.spread = spread; this.q = []; }
  push(t, midi) {
    if (midi == null) { if (this.q.length && t - this.q[this.q.length - 1][0] > 0.12) this.q = []; return null; }
    this.q.push([t, midi]);
    while (this.q.length && t - this.q[0][0] > this.hold + 0.05) this.q.shift();
    if (t - this.q[0][0] < this.hold * 0.9 || this.q.length < 6) return null;
    const v = this.q.map(p => p[1]).sort((a, b) => a - b);
    if (v[Math.floor(v.length * 0.95)] - v[Math.floor(v.length * 0.05)] > this.spread) return null;
    return v[v.length >> 1];
  }
}

/** Vibrato rate (Hz) and total extent (semitones) from [time, midi] samples of one held note. */
export function analyseVibrato(samples) {
  if (samples.length < 30) return null;
  const mid = samples.map((s, i) => {          // remove slow drift with a moving average
    let sum = 0, k = 0;
    for (let j = Math.max(0, i - 12); j <= Math.min(samples.length - 1, i + 12); j++) { sum += samples[j][1]; k++; }
    return s[1] - sum / k;
  });
  const amp = Math.sqrt(mid.reduce((a, b) => a + b * b, 0) / mid.length) * Math.SQRT2;
  let state = 0, first = null, last = null, n = 0;
  mid.forEach((v, i) => {
    if (state <= 0 && v > amp * 0.3) { if (state < 0) { if (first == null) first = samples[i][0]; else n++; last = samples[i][0]; } state = 1; }
    else if (state >= 0 && v < -amp * 0.3) state = -1;
  });
  return { rate: n && last > first ? n / (last - first) : 0, extent: amp * 2, cycles: n };
}
