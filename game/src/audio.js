// STARFORGE — all sound is synthesized with WebAudio: no audio files are
// shipped, so the game loads nothing over the network. Each effect is a short
// oscillator burst with an envelope; a tiny sequencer plays the wave-clear
// jingle and the game-over descent.

const NOTE = { C4: 261.63, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, E5: 659.25, G5: 783.99, A5: 880.0 };

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a user gesture; call from the first
  // key press or click, and again on every shot attempt (cheap no-op later).
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() { this.tone(880, 0.07, 'square', 0.10, 440); }
  enemyDown() { this.tone(220, 0.22, 'sawtooth', 0.16, 55); }
  gem() { this.tone(1320, 0.09, 'sine', 0.14, 1760); }
  powerup() {
    this.tone(NOTE.C5, 0.1, 'triangle', 0.16);
    setTimeout(() => this.tone(NOTE.G5, 0.12, 'triangle', 0.16), 70);
  }
  hit() { this.tone(160, 0.3, 'sawtooth', 0.22, 40); }
  waveClear() {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.16, 'triangle', 0.18), i * 90));
  }
  waveStart() { this.tone(NOTE.G4, 0.14, 'triangle', 0.14, NOTE.C5); }
  gameOver() {
    [NOTE.A4, NOTE.G4, NOTE.E4, NOTE.C4].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.18), i * 160));
  }
  bossWarn() { this.tone(98, 0.5, 'sawtooth', 0.2, 196); }

  // A quiet bass pulse that keeps time while playing; started once, it ticks
  // on the game's own clock instead of a wall clock so pausing stops it.
  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const seq = [110, 0, 130.81, 0, 98, 0, 146.83, 0];
      const f = seq[this.musicStep % seq.length];
      this.musicStep++;
      if (f) this.tone(f, 0.22, 'sine', 0.07);
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
