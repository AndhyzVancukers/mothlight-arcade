// audio.js — every sound is a small WebAudio synth phrase, so the game ships
// no audio files at all. The context only starts after a real gesture, so
// browsers never block it; M mutes everything.

export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  // Call from the first key or click: creates the context on a user gesture.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  }

  // One short oscillator note with a quick fade, the building block below.
  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!this.context || !this.master || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A dew pickup: a bright pluck that climbs a little with the combo.
  collect(combo) {
    const step = Math.min(combo, 12);
    const base = 620 * Math.pow(1.0595, step);
    this.tone(base, 0.12, 'sine', 0.5);
    this.tone(base * 1.5, 0.16, 'sine', 0.3, 0.03);
  }

  // The golden firefly: a quick two-note chime, worth the risk.
  firefly() {
    this.tone(880, 0.1, 'triangle', 0.5);
    this.tone(1318, 0.22, 'triangle', 0.4, 0.07);
  }

  // A dash: a short filtered whoosh, low to high.
  dash() {
    this.tone(220, 0.16, 'sawtooth', 0.16, 0, 660);
  }

  // A hit: a low thud plus a falling tone, unmistakable.
  hit() {
    this.tone(160, 0.3, 'sawtooth', 0.5, 0, 55);
    this.tone(90, 0.35, 'square', 0.25, 0.02, 40);
  }

  // A wave cleared: a little rising arpeggio, the garden applauds.
  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.4, i * 0.07));
  }

  // Game over: three slow descending notes.
  gameOver() {
    [392, 311, 233].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.4, i * 0.22));
  }
}
