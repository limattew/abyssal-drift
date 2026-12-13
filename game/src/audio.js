// Procedural WebAudio: no samples, every sound is two oscillators and nerve.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  cast() { this.tone(520, 0.28, 'sine', 0.05, -380); }
  splash() { this.tone(190, 0.18, 'triangle', 0.09, -90); }
  bite() { this.tone(880, 0.09, 'square', 0.05); setTimeout(() => this.tone(1320, 0.12, 'square', 0.05), 90); }
  hook() { this.tone(240, 0.16, 'sawtooth', 0.06, 320); }
  warn() { this.tone(1180, 0.07, 'square', 0.035); }
  snap() { this.tone(1400, 0.22, 'sawtooth', 0.09, -1250); }
  coin() { this.tone(1046, 0.1, 'triangle', 0.07); setTimeout(() => this.tone(1568, 0.18, 'triangle', 0.07), 85); }
  sonar() { this.tone(1560, 0.5, 'sine', 0.045, -700); }
  buy() { this.coin(); setTimeout(() => this.tone(2093, 0.22, 'triangle', 0.06), 160); }
}
