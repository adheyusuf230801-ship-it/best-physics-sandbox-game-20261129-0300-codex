export class Audio {
  constructor() { this.context = null; this.muted = false; this.lastFrame = -20; }
  unlock() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (Context) this.context = new Context();
    }
    if (this.context?.state === 'suspended') this.context.resume();
  }
  tone(frequency, duration, volume, type = 'sine', delay = 0, end = frequency) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime + delay, osc = this.context.createOscillator(), gain = this.context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(frequency, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(.001, t + duration);
    osc.connect(gain).connect(this.context.destination); osc.start(t); osc.stop(t + duration);
  }
  play(type, strength = .5) {
    if (type === 'thud') this.tone(100, .12, .05 * strength, 'sine', 0, 35);
    if (type === 'snap') this.tone(220, .08, .035, 'triangle', 0, 45);
    if (type === 'spawn') this.tone(360, .045, .025, 'sine', 0, 540);
    if (type === 'win') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, .35, .055, 'sine', i * .12));
  }
  events(w) {
    if (w.frame - this.lastFrame < 5) return;
    const event = w.events[0];
    if (event) { this.play(event.type, event.strength); this.lastFrame = w.frame; }
  }
}
