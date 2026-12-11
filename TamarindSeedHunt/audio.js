/**
 * Tamarind Seed Hunt — Audio Engine
 * Zero-dependency Web Audio API synthesis. No external files needed.
 * All sounds are procedurally generated so the game works fully offline.
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.volume = 0.55;
    this.initialized = false;
    this.ambient = null;
    this.music = null;
  }

  async init() {
    if (this.initialized) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);
    this.initialized = true;
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (!this.muted && this.masterGain) this.masterGain.gain.value = this.volume;
  }

  _tone(freq, duration, type = "sine", when = null, gain = 0.1) {
    if (!this.ctx || this.muted) return null;
    const t = when || this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(g);
    g.connect(this.masterGain);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration);
    return { osc, gain: g };
  }

  _noise(duration, gain = 0.04, filterFreq = 800, when = null) {
    if (!this.ctx || this.muted) return null;
    const t = when || this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + duration);
    return { noise, filter, gain: g };
  }

  _ambientLoop(durationSec, gain = 0.015, filterFreq = 250) {
    if (!this.ctx || this.muted) return null;
    const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start();
    return { noise, filter, gain: g };
  }
  play(name) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    switch (name) {
      case "click":
        this._tone(700, 0.04, "square", now, 0.07);
        break;
      case "pluck":
        this._tone(550, 0.12, "sine", now, 0.1);
        this._tone(850, 0.08, "sine", now + 0.04, 0.06);
        break;
      case "thud":
        this._tone(110, 0.28, "sawtooth", now, 0.09);
        this._noise(0.18, 0.035, 320, now);
        break;
      case "chime":
        this._tone(900, 0.45, "sine", now, 0.14);
        this._tone(1350, 0.45, "sine", now + 0.07, 0.11);
        break;
      case "miss":
        this._tone(180, 0.22, "sawtooth", now, 0.07);
        break;
      case "coinFlip":
        this._tone(350, 0.08, "sine", now, 0.06);
        this._tone(520, 0.08, "sine", now + 0.04, 0.06);
        break;
      case "coinLand":
        this._tone(650, 0.14, "square", now, 0.1);
        this._tone(980, 0.09, "sine", now + 0.02, 0.07);
        break;
      case "creak":
        this._tone(140, 0.7, "sawtooth", now, 0.04);
        this._tone(90, 0.7, "sawtooth", now + 0.15, 0.035);
        this._noise(0.6, 0.025, 380, now);
        break;
      case "wind":
        this._noise(1.5, 0.02, 220, now);
        break;
      case "fanfare":
        [440, 554, 659, 880, 1175].forEach((f, i) => {
          this._tone(f, 0.3, "sine", now + i * 0.1, 0.13);
        });
        break;
      case "roundEnd":
        this._tone(320, 0.45, "sine", now, 0.1);
        this._tone(210, 0.7, "sine", now + 0.12, 0.1);
        break;
      case "ambientStart":
        this._startAmbient();
        break;
      case "ambientStop":
        this._stopAmbient();
        break;
      case "musicStart":
        this._startMusic();
        break;
      case "musicStop":
        this._stopMusic();
        break;
    }
  }

  _startAmbient() {
    if (this.ambient || !this.ctx || this.muted) return;
    this.ambient = this._ambientLoop(8, 0.014, 220);
  }

  _stopAmbient() {
    if (this.ambient) {
      try { this.ambient.noise.stop(); } catch (_) {}
      this.ambient = null;
    }
  }

  _startMusic() {
    if (this.music || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let noteIndex = 0;

    const playNoteScheduled = (t) => {
      if (this.music === null) return;
      const f = pentatonic[noteIndex % pentatonic.length];
      noteIndex++;
      this._tone(f, 0.9, "sine", t, 0.05);
      this._tone(f * 1.5, 0.5, "sine", t + 0.45, 0.03);
      const next = t + 0.75 + Math.random() * 0.35;
      this.music.timer = setTimeout(() => {
        playNoteScheduled(next);
      }, (next - ctx.currentTime) * 1000);
    };

    this.music = { active: true, timer: null };
    playNoteScheduled(now);
  }

  _stopMusic() {
    if (this.music) {
      clearTimeout(this.music.timer);
      this.music = null;
    }
  }
}

export const audio = new AudioEngine();

