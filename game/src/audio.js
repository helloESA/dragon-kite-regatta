// Dragon Kite Regatta — procedural festival audio (WebAudio, no files).
// Sound as information: drum beat, cut snap, boost rush, lap chime, finish.
'use strict';

class Sfx {
  constructor() {
    this.ctx = null; this.muted = false; this.engine = null; this.engineGain = null;
    this.beatTimer = 0; this.beatOn = false;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // engine / water rush: filtered noise, pitch follows speed
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'bandpass'; this.engineFilter.frequency.value = 400; this.engineFilter.Q.value = 0.7;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
    src.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    src.start();
  }
  setEngine(speed01, boosting) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.015 + speed01 * 0.075, t, 0.12);
    this.engineFilter.frequency.setTargetAtTime(320 + speed01 * 900 + (boosting ? 500 : 0), t, 0.12);
  }
  tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  noise(dur, freq, vol = 0.25, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.master); src.start(t0); src.stop(t0 + dur + 0.02);
  }
  drum(strong) { this.tone(strong ? 118 : 92, 0.22, 'sine', strong ? 0.26 : 0.16, 52); }
  count(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'triangle', 0.3); if (final) this.drum(true); }
  pickup() { this.tone(784, 0.12, 'triangle', 0.22); this.tone(1175, 0.16, 'triangle', 0.2, null, 0.07); }
  cut() { this.noise(0.16, 2600, 0.4); this.tone(1500, 0.3, 'sawtooth', 0.12, 300); this.drum(true); }
  cutHurt() { this.noise(0.2, 1800, 0.35); this.tone(520, 0.45, 'sawtooth', 0.16, 130); }
  boost() { this.noise(0.55, 700, 0.28); this.tone(392, 0.5, 'triangle', 0.18, 988); }
  shield() { this.tone(659, 0.25, 'sine', 0.22); this.tone(988, 0.3, 'sine', 0.18, null, 0.08); }
  ink() { this.noise(0.35, 500, 0.3); this.tone(300, 0.35, 'sine', 0.2, 90); }
  anchor() { this.tone(196, 0.3, 'square', 0.14, 98); this.noise(0.2, 900, 0.2, 0.05); }
  spin() { this.tone(700, 0.7, 'triangle', 0.2, 180); }
  lap(final) {
    [659, 784, 988].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.24, null, i * 0.1));
    if (final) this.tone(1319, 0.5, 'triangle', 0.26, null, 0.32);
  }
  wind() { this.noise(0.9, 1100, 0.14); }
  finish(win) {
    const notes = win ? [523, 659, 784, 1047, 1319] : [523, 494, 440, 392];
    notes.forEach((f, i) => { this.tone(f, 0.42, 'triangle', 0.26, null, i * 0.14); this.drum(i % 2 === 0); });
  }
  ui() { this.tone(660, 0.08, 'triangle', 0.16); }
  // Traditional festival ensemble, all procedural: kendang drum pattern,
  // saron metallophone pentatonic melody, suling flute line, low gong.
  // Tempo follows the racer's pace; volumes sit under the effects.
  tickBeat(dt, racing, pace01) {
    if (!racing || !this.ctx || this.muted) return;
    this.beatTimer -= dt;
    if (this.beatTimer > 0) return;
    this.beatTimer = 0.34 - pace01 * 0.09; // eighth-note grid
    const step = (this.step = ((this.step || 0) + 1) % 32);
    // kendang: deep dang on the bar, tak strokes between
    if (step % 8 === 0) this.drum(true);
    else if (step % 4 === 2) this.tone(210, 0.09, 'sine', 0.1, 140);
    else if (step % 2 === 1) this.noise(0.03, 7000, 0.025);
    // gong ageng closes each 32-step cycle
    if (step === 0) this.tone(98, 1.6, 'sine', 0.16, 92);
    if (step === 16) this.tone(147, 1.0, 'sine', 0.1, 140); // kempul
    // saron: pelog-flavoured pentatonic pattern, bright metallic decay
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const melody = [0, -1, 2, -1, 3, 2, -1, 1, 0, -1, 2, 3, 4, -1, 3, 2,
                    1, -1, 2, -1, 0, -1, 1, 2, 3, -1, 2, 1, 0, -1, -1, -1];
    const note = melody[step];
    if (note >= 0) {
      const f = scale[note];
      this.tone(f, 0.34, 'triangle', 0.075);
      this.tone(f * 2.76, 0.12, 'sine', 0.02); // metallophone partial
    }
    // suling: soft flute answers every other bar
    if (step % 16 === 8) this.tone(1046.5, 0.7, 'sine', 0.045, 1174.7);
    if (step % 16 === 12) this.tone(880.0, 0.6, 'sine', 0.04, 783.99);
  }
}
