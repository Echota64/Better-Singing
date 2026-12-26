// Microphone, synthesiser and recorder.
import { PitchDetector, freqToMidi, midiToFreq, rms } from './pitch.js';

class Audio {
  constructor() { this.noise = 0.004; this.recent = []; }
  /** Must be called from a click so the browser allows sound. */
  async wake() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const comp = this.ctx.createDynamicsCompressor();
      comp.connect(this.ctx.destination);
      this.out = comp;
    }
    if (this.ctx.state !== 'running') await this.ctx.resume();
    return this.ctx;
  }
  async mic(headphones) {
    await this.wake();
    if (this.stream && this.micMode === headphones && this.stream.getAudioTracks()[0].readyState === 'live') return;
    this.closeMic();
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'InsecureError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !headphones, noiseSuppression: false, autoGainControl: false } });
    this.micMode = headphones;
    this.source = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.source.connect(this.analyser);
    this.buf = new Float32Array(4096);
    this.detector = new PitchDetector(this.ctx.sampleRate);
    this.noise = 0.004; this.recent = [];
  }
  closeMic() {
    this.source?.disconnect(); this.stream?.getTracks().forEach(t => t.stop());
    this.stream = this.source = this.analyser = null;
  }
  /** One reading: {t, level, midi|null}. t is the moment the sound was sung. */
  read() {
    if (!this.analyser) return { t: this.ctx?.currentTime || 0, level: 0, midi: null };
    this.analyser.getFloatTimeDomainData(this.buf);
    const level = rms(this.buf);
    this.noise = level < this.noise ? level : Math.min(0.02, this.noise + (level - this.noise) * 0.0001);
    const loud = level > Math.max(0.004, this.noise * 2.2);
    let midi = null;
    if (loud) { const p = this.detector.detect(this.buf); if (p.freq) midi = freqToMidi(p.freq); }
    // A median of three readings removes single-frame octave slips.
    this.recent.push(midi); if (this.recent.length > 3) this.recent.shift();
    if (midi != null) { const v = this.recent.filter(m => m != null).sort((a, b) => a - b); midi = v[v.length >> 1]; }
    return { t: this.ctx.currentTime - 0.07, level, loud, midi };
  }
  bus(volume = 1) { const g = this.ctx.createGain(); g.gain.value = volume; g.connect(this.out); return g; }
  note(midi, at, dur, vel, dest) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(), hz = midiToFreq(midi);
    at = Math.max(at, c.currentTime);
    f.type = 'lowpass'; f.frequency.value = Math.min(6000, hz * 5);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vel, at + 0.012);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, at + Math.min(0.9, Math.max(0.05, dur)));
    g.gain.setTargetAtTime(0.0001, at + dur, 0.06);
    f.connect(g); g.connect(dest || this.out);
    for (const [type, mul, amp] of [['triangle', 1, 0.8], ['sine', 2, 0.25], ['sine', 3, 0.08]]) {
      const o = c.createOscillator(), a = c.createGain();
      o.type = type; o.frequency.value = hz * mul; a.gain.value = amp;
      o.connect(a); a.connect(f); o.start(at); o.stop(at + dur + 0.4);
    }
  }
  click(at, strong, dest) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = strong ? 1500 : 1050;
    g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g); g.connect(dest || this.out); o.start(at); o.stop(at + 0.06);
  }
  record() {
    if (!window.MediaRecorder || !this.stream) return null;
    try {
      const rec = new MediaRecorder(this.stream), parts = [];
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const done = new Promise(r => { rec.onstop = () => r(parts.length ? URL.createObjectURL(new Blob(parts, { type: rec.mimeType })) : null); });
      rec.start();
      return { stop: () => { if (rec.state !== 'inactive') rec.stop(); return done; }, pause: () => rec.state === 'recording' && rec.pause(), resume: () => rec.state === 'paused' && rec.resume() };
    } catch { return null; }
  }
}
export const audio = new Audio();
