// Gobble Dash — all sound is synthesised with WebAudio.
// One job: every beep, gobble and jingle the game makes, no audio files.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // The first user gesture creates the context; browsers block audio before it.
  unlock() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, seconds, type = 'sine', volume = 0.16, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, volume = 0.12, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  jump() {
    this.tone(320, 0.16, 'square', 0.08, 640);
  }

  doubleJump() {
    this.tone(480, 0.14, 'square', 0.08, 920);
  }

  pickup() {
    this.tone(880, 0.09, 'sine', 0.14);
    setTimeout(() => this.tone(1318, 0.12, 'sine', 0.14), 70);
  }

  gobble() {
    // Three quick descending clucks: the turkey's own voice.
    [0, 90, 180].forEach((delay, i) => {
      setTimeout(() => this.tone(420 - i * 70, 0.09, 'sawtooth', 0.1, 240), delay);
    });
  }

  thud() {
    this.noise(0.18, 0.22, 500);
    this.tone(140, 0.2, 'sine', 0.2, 60);
  }

  knifeWhoosh() {
    this.noise(0.25, 0.1, 3200);
  }

  alarm() {
    this.tone(660, 0.12, 'square', 0.09, 520);
    setTimeout(() => this.tone(660, 0.12, 'square', 0.09, 520), 150);
  }

  caught() {
    [392, 311, 233, 175].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.16), i * 170);
    });
  }

  escaped() {
    // A little harvest jig: C E G C, up the scale.
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.15), i * 130);
    });
  }

  stageClear() {
    this.tone(784, 0.12, 'triangle', 0.13);
    setTimeout(() => this.tone(1047, 0.2, 'triangle', 0.13), 110);
  }

  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    // A bouncy banjo-ish loop: plucked triangle notes over a walking bass.
    const melody = [523, 0, 659, 784, 0, 659, 587, 523, 0, 440, 523, 587];
    const bass = [131, 131, 165, 196, 165, 131, 110, 131];
    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.musicStep % melody.length;
      if (melody[i]) this.tone(melody[i], 0.16, 'triangle', 0.05);
      if (this.musicStep % 2 === 0) {
        this.tone(bass[(this.musicStep / 2) % bass.length | 0], 0.22, 'sine', 0.07);
      }
      this.musicStep++;
    }, 190);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
