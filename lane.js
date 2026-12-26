// The pitch lane: plays a timed list of notes, draws them, and scores what is sung.
import { audio } from './audio.js';
import { foldTo, noteName, isBlack, analyseVibrato } from './pitch.js';

const C = { bg: '#171B22', row: '#1E242D', line: '#2B333F', bar: '#75849A', heard: '#4B586A', hit: '#4FC28F', trace: '#F6D67A', on: '#FFFFFF', head: '#E9EEF2', text: '#C6D0DB' };
export const TOLERANCE = { 1: 0.6, 2: 0.45, 3: 0.33 };

const targetAt = (n, t) => n.glideTo == null ? n.midi : n.midi + (n.glideTo - n.midi) * Math.min(1, Math.max(0, (t - n.t) / n.d));
export function scoreFrame(diff, tol) { const d = Math.abs(diff); return d <= tol ? 1 : d >= tol * 2.2 ? 0 : 1 - (d - tol) / (tol * 1.2); }

export class Lane {
  /** notes: [{t,d,midi,syl,glideTo,demo,swell}] in seconds; sounds: [{t,d,midi,vel}|{t,click,strong}] */
  constructor({ canvas, notes, sounds = [], level = 1, guide = false, volume = 0.7, seconds = 6, onFrame, onEnd }) {
    Object.assign(this, { canvas, notes, level, guide, seconds, onFrame, onEnd });
    this.tol = TOLERANCE[level];
    this.end = Math.max(...notes.map(n => n.t + n.d)) + 0.5;
    const m = notes.flatMap(n => [n.midi, n.glideTo ?? n.midi]);
    this.lo = Math.min(...m) - 3; this.hi = Math.max(...m) + 3;
    while (this.hi - this.lo < 14) { this.lo--; this.hi++; }
    this.queue = sounds.concat(notes.filter(n => n.demo || guide).flatMap(n => n.glideTo == null ? [{ t: n.t, d: n.d * 0.95, midi: n.midi, vel: n.demo ? 0.3 : 0.2 }]
      : [{ t: n.t, d: 0.4, midi: n.midi, vel: 0.2 }, { t: n.t + n.d * 0.9, d: 0.3, midi: n.glideTo, vel: 0.2 }])).sort((a, b) => a.t - b.t);
    this.volume = volume; this.trace = [];
    notes.forEach(n => { n.sum = 0; n.time = 0; n.voiced = 0; n.dev = 0; n.samples = []; });
    this.fit(); this.ro = new ResizeObserver(() => { this.fit(); if (!this.running) this.draw(this.now || 0); }); this.ro.observe(canvas);
    this.draw(-0.3);
  }
  fit() {
    const r = this.canvas.getBoundingClientRect(), s = Math.min(2, devicePixelRatio || 1);
    this.w = r.width || 600; this.h = r.height || 300;
    this.canvas.width = this.w * s; this.canvas.height = this.h * s;
    this.g = this.canvas.getContext('2d'); this.g.setTransform(s, 0, 0, s, 0, 0);
  }
  start() {
    this.bus = audio.bus(this.volume);
    this.t0 = audio.ctx.currentTime + 0.35; this.next = 0; this.running = true; this.last = 0;
    this.rec = audio.record();
    const pump = () => {
      const until = audio.ctx.currentTime + 1.2;
      while (this.next < this.queue.length && this.t0 + this.queue[this.next].t < until) {
        const q = this.queue[this.next++];
        q.click ? audio.click(this.t0 + q.t, q.strong, this.bus) : audio.note(q.midi, this.t0 + q.t, q.d, q.vel, this.bus);
      }
    };
    pump(); this.timer = setInterval(pump, 200);
    const frame = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(frame);
      if (this.paused) return;
      const t = audio.ctx.currentTime - this.t0, r = audio.read();
      this.now = t; this.hear(r.t - this.t0, r);
      this.draw(t); this.onFrame?.(t, r);
      if (t > this.end) this.finish();
    };
    frame();
  }
  async togglePause() {
    if (!this.running) return false;
    this.paused = !this.paused;
    if (this.paused) { this.rec?.pause(); await audio.ctx.suspend(); } else { await audio.ctx.resume(); this.rec?.resume(); }
    return this.paused;
  }
  hear(t, r) {
    const dt = Math.min(0.1, Math.max(0, t - this.last)); this.last = t;
    const n = this.notes.find(n => !n.demo && t >= n.t && t < n.t + n.d);
    let shown = null, hit = false;
    if (r.midi != null) {
      const near = n || this.notes.find(k => !k.demo && k.t > t) || this.notes[this.notes.length - 1];
      shown = foldTo(r.midi, targetAt(near, Math.max(t, near.t)));
    }
    if (n) {
      const into = t - n.t;
      if (into > Math.min(0.15, n.d * 0.25)) {     // leave time for the consonant
        n.time += dt;
        if (shown != null) {
          const diff = shown - targetAt(n, t), s = scoreFrame(diff, this.tol * (n.glideTo == null ? 1 : 2));
          n.sum += s * dt; hit = s > 0.75;
          if (Math.abs(diff) < 2) { n.dev += diff * dt; n.voiced += dt; }
        }
        n.samples.push([t, shown, r.level]);
      }
    }
    this.trace.push([t, shown, hit]);
    if (this.trace.length > 900) this.trace.shift();
  }
  draw(t) {
    const { g, w, h, lo, hi } = this, keys = 46, headX = keys + (w - keys) * 0.26, px = (w - headX) / this.seconds;
    const row = h / (hi - lo + 1), y = m => h - (m - lo + 0.5) * row, x = s => headX + (s - t) * px;
    g.fillStyle = C.bg; g.fillRect(0, 0, w, h);
    for (let m = Math.ceil(lo); m <= hi; m++) {
      if (isBlack(m)) { g.fillStyle = C.row; g.fillRect(keys, y(m) - row / 2, w, row); }
      if (m % 12 === 0) { g.fillStyle = C.line; g.fillRect(keys, y(m) + row / 2 - 0.5, w, 1); }
    }
    g.save(); g.beginPath(); g.rect(keys, 0, w - keys, h); g.clip();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '600 14px Figtree, sans-serif';
    for (const n of this.notes) {
      const x0 = x(n.t), x1 = x(n.t + n.d) - 2;
      if (x1 < keys || x0 > w) continue;
      const bh = Math.max(9, Math.min(20, row * 0.86)), y0 = y(n.midi), y1 = y(n.glideTo ?? n.midi);
      const good = n.time > 0 ? n.sum / n.time : 0, past = !n.demo && t > n.t + 0.1;
      const path = () => {
        g.beginPath();
        if (n.swell) { g.moveTo(x0, y0 - 2); g.quadraticCurveTo((x0 + x1) / 2, y0 - bh * 2.2, x1, y0 - 2); g.lineTo(x1, y0 + 2); g.quadraticCurveTo((x0 + x1) / 2, y0 + bh * 2.2, x0, y0 + 2); }
        else if (n.glideTo != null) { g.moveTo(x0, y0 - bh / 2); g.lineTo(x1, y1 - bh / 2); g.lineTo(x1, y1 + bh / 2); g.lineTo(x0, y0 + bh / 2); }
        else g.roundRect(x0, y0 - bh / 2, Math.max(3, x1 - x0), bh, 3);
        g.closePath();
      };
      path();
      if (n.demo) { g.strokeStyle = C.heard; g.lineWidth = 2; g.stroke(); }
      else {
        g.fillStyle = C.bar; g.fill();
        if (past && good > 0) { g.save(); path(); g.clip(); g.globalAlpha = 0.25 + 0.75 * good; g.fillStyle = C.hit; g.fillRect(x0, 0, Math.min(x1, x(t)) - x0, h); g.restore(); }
      }
      if (n.syl && n.syl !== '~') { g.fillStyle = C.text; g.fillText(n.syl, x0 + 2, y0 - bh / 2 - (n.swell ? bh : 6)); }
    }
    g.lineCap = g.lineJoin = 'round';
    let prev = null;
    for (const p of this.trace) {
      const px0 = x(p[0]);
      if (p[1] == null || px0 < keys - 20) { prev = null; continue; }
      if (prev && Math.abs(prev[1] - p[1]) < 3 && p[0] - prev[0] < 0.15) {
        g.strokeStyle = p[2] ? C.on : C.trace; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(x(prev[0]), y(prev[1])); g.lineTo(px0, y(p[1])); g.stroke();
      }
      prev = p;
    }
    g.fillStyle = C.head; g.globalAlpha = 0.55; g.fillRect(headX - 0.75, 0, 1.5, h); g.globalAlpha = 1;
    if (prev && t - prev[0] < 0.2) { g.fillStyle = prev[2] ? C.on : C.trace; g.beginPath(); g.arc(headX, y(prev[1]), 6.5, 0, 7); g.fill(); }
    g.restore();
    // Piano on the left edge
    g.fillStyle = '#F4F6F7'; g.fillRect(0, 0, keys, h);
    for (let m = Math.ceil(lo); m <= hi; m++) {
      if (isBlack(m)) { g.fillStyle = '#171B22'; g.fillRect(0, y(m) - row / 2, keys * 0.6, row); g.fillStyle = '#B9C2CB'; g.fillRect(keys * 0.6, y(m), keys * 0.4, 1); }
      else if ([5, 0].includes(m % 12)) { g.fillStyle = '#B9C2CB'; g.fillRect(0, y(m) + row / 2, keys, 1); }
      if (m % 12 === 0) { g.fillStyle = '#171B22'; g.font = '600 11px Figtree, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(noteName(m), keys - 4, y(m)); }
    }
    g.fillStyle = '#B3263A'; g.fillRect(keys, 0, 3, h);
  }
  result() {
    const sung = this.notes.filter(n => !n.demo && n.time > 0);
    const time = sung.reduce((a, n) => a + n.time, 0) || 1;
    const voiced = sung.reduce((a, n) => a + n.voiced, 0);
    const r = { score: Math.round(100 * sung.reduce((a, n) => a + n.sum, 0) / time), cents: voiced ? Math.round(100 * sung.reduce((a, n) => a + n.dev, 0) / voiced) : 0, voiced: voiced / time };
    const swells = sung.filter(n => n.swell).map(n => swellMatch(n.samples)).filter(v => v != null);
    if (swells.length) { r.swell = Math.max(0, swells.reduce((a, b) => a + b, 0) / swells.length); r.score = Math.round((r.score + 100 * r.swell) / 2); }
    r.vib = sung.filter(n => n.d >= 2).map(n => analyseVibrato(n.samples.filter(s => s[1] != null))).filter(v => v && v.cycles >= 3 && v.extent > 0.25 && v.rate > 3 && v.rate < 9);
    return r;
  }
  finish() { const r = this.result(); this.stop(true).then(url => this.onEnd?.(r, url)); }
  async stop(keep) {
    if (!this.running) { this.ro.disconnect(); return null; }
    this.running = false; cancelAnimationFrame(this.raf); clearInterval(this.timer);
    this.bus.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.03);
    const bus = this.bus; setTimeout(() => bus.disconnect(), 300);
    if (this.paused) { await audio.ctx.resume(); this.paused = false; }
    if (!keep) this.ro.disconnect();
    const url = await this.rec?.stop();
    if (!keep && url) { URL.revokeObjectURL(url); return null; }
    return url || null;
  }
}

/** Correlation between sung loudness and a rise-and-fall shape, 0..1. */
export function swellMatch(samples) {
  const v = samples.filter(s => s[1] != null);
  if (v.length < 20) return null;
  const a = v[0][0], b = v[v.length - 1][0], xs = v.map(s => 1 - Math.abs(2 * (s[0] - a) / (b - a) - 1)), ys = v.map(s => 20 * Math.log10(s[2] + 1e-5));
  const mean = q => q.reduce((p, c) => p + c, 0) / q.length, mx = mean(xs), my = mean(ys);
  let sxy = 0, sx = 0, sy = 0;
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sx += (x - mx) ** 2; sy += (ys[i] - my) ** 2; });
  if (Math.sqrt(sy / ys.length) < 1) return 0;     // less than 1 dB of change is no swell
  return Math.max(0, sxy / Math.sqrt(sx * sy));
}

/** Free singing: a rolling pitch line with no targets. */
export class FreeLane {
  constructor(canvas, onFrame) { this.canvas = canvas; this.onFrame = onFrame; this.trace = []; this.mid = 57; Lane.prototype.fit.call(this); this.ro = new ResizeObserver(() => Lane.prototype.fit.call(this)); this.ro.observe(canvas); this.view(0); }
  view(t) { Lane.prototype.draw.call(Object.assign(this, { lo: this.mid - 10, hi: this.mid + 10, notes: [], seconds: 2 }), t); }
  start() {
    this.running = true; const t0 = audio.ctx.currentTime;
    const frame = () => {
      if (!this.running) return; this.raf = requestAnimationFrame(frame);
      const r = audio.read(), t = audio.ctx.currentTime - t0;
      if (r.midi != null) { if (Math.abs(r.midi - this.mid) > 7) this.mid += (r.midi - this.mid) * 0.06; }
      this.trace.push([r.t - t0, r.midi, r.midi != null && Math.abs(r.midi - Math.round(r.midi)) < 0.2]);
      if (this.trace.length > 900) this.trace.shift();
      this.view(t); this.onFrame?.(r);
    };
    frame();
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
}
