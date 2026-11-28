// All sound is synthesised live with the Web Audio API — no audio files,
// no network. A gobble, a jump, pickups, alarms and a jaunty music loop.
export class SoundSynth {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ frequency, endFrequency = null, duration = 0.15, type = 'sine', volume = 0.18, when = 0 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  noise({ duration = 0.15, volume = 0.2, when = 0, lowpass = 1200 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(now);
  }

  // Tom's signature gobble: three fast descending clucks.
  gobble() {
    [660, 520, 440].forEach((f, i) => {
      this.tone({ frequency: f, endFrequency: f * 0.72, duration: 0.09, type: 'square', volume: 0.12, when: i * 0.09 });
    });
    this.tone({ frequency: 880, endFrequency: 300, duration: 0.22, type: 'square', volume: 0.1, when: 0.3 });
  }

  jump() {
    this.tone({ frequency: 320, endFrequency: 720, duration: 0.16, type: 'triangle', volume: 0.16 });
  }

  doubleJump() {
    this.tone({ frequency: 420, endFrequency: 940, duration: 0.16, type: 'triangle', volume: 0.16 });
  }

  slide() {
    this.noise({ duration: 0.18, volume: 0.12, lowpass: 900 });
  }

  pickup() {
    this.tone({ frequency: 880, duration: 0.08, type: 'sine', volume: 0.16 });
    this.tone({ frequency: 1318, duration: 0.12, type: 'sine', volume: 0.14, when: 0.07 });
  }

  golden() {
    [1046, 1318, 1568, 2093].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.12, type: 'sine', volume: 0.15, when: i * 0.07 });
    });
  }

  toss() {
    this.noise({ duration: 0.12, volume: 0.14, lowpass: 2400 });
  }

  peck() {
    this.tone({ frequency: 500, endFrequency: 380, duration: 0.07, type: 'square', volume: 0.1 });
    this.tone({ frequency: 500, endFrequency: 380, duration: 0.07, type: 'square', volume: 0.1, when: 0.12 });
  }

  hit() {
    this.noise({ duration: 0.25, volume: 0.28, lowpass: 700 });
    this.tone({ frequency: 180, endFrequency: 60, duration: 0.3, type: 'sawtooth', volume: 0.18 });
  }

  alarm() {
    this.tone({ frequency: 980, duration: 0.11, type: 'square', volume: 0.1 });
    this.tone({ frequency: 740, duration: 0.11, type: 'square', volume: 0.1, when: 0.13 });
  }

  stageClear() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.16, type: 'triangle', volume: 0.16, when: i * 0.1 });
    });
  }

  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.2, type: 'triangle', volume: 0.16, when: i * 0.12 });
    });
    this.gobble();
  }

  caught() {
    [392, 330, 262, 196].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.28, type: 'sawtooth', volume: 0.12, when: i * 0.22 });
    });
    this.noise({ duration: 0.4, volume: 0.16, lowpass: 500, when: 0.9 });
  }

  click() {
    this.tone({ frequency: 700, duration: 0.05, type: 'sine', volume: 0.1 });
  }

  // A jaunty 16-step loop: bouncy bass under a simple autumn melody.
  startMusic() {
    if (!this.context || this.musicOn) return;
    this.musicOn = true;
    const melody = [523, 0, 659, 784, 0, 784, 659, 0, 587, 0, 659, 587, 523, 0, 440, 0];
    const bass = [131, 0, 165, 0, 196, 0, 165, 0, 175, 0, 196, 0, 131, 0, 110, 0];
    const stepMs = 170;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const i = this.musicStep % 16;
      const m = melody[i];
      const b = bass[i];
      if (m) this.tone({ frequency: m, duration: 0.15, type: 'triangle', volume: 0.07 });
      if (b) this.tone({ frequency: b, duration: 0.16, type: 'sine', volume: 0.09 });
      this.musicStep += 1;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicOn = false;
  }
}
