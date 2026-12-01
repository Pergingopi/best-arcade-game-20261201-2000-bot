/* audio.js: every sound is synthesized live with WebAudio — short
   oscillator blips and filtered noise bursts, no audio files, no network.
   The engine stays dormant until the first user gesture creates the
   AudioContext, and stays silent in deterministic screenshot mode. */

class VhSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.enabled = true;
  }

  unlock() {
    if (!this.enabled || this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.32;
  }

  tone(freq, endFreq, duration, type, volume, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(volume || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noiseBurst(duration, volume, lowFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(920, 240, 0.09, 'square', 0.12);
  }

  pickup(combo) {
    const step = Math.min(combo || 0, 16);
    const base = 520 * Math.pow(1.0595, step);
    this.tone(base, base * 1.5, 0.12, 'sine', 0.2);
    this.tone(base * 2, base * 2.2, 0.08, 'sine', 0.08, 0.03);
  }

  explosion(big) {
    this.noiseBurst(big ? 0.5 : 0.28, big ? 0.5 : 0.32, big ? 500 : 900);
    this.tone(big ? 160 : 220, 40, big ? 0.45 : 0.25, 'sawtooth', 0.22);
  }

  hit() {
    this.tone(180, 60, 0.2, 'sawtooth', 0.3);
    this.noiseBurst(0.18, 0.25, 1200);
  }

  nearMiss() {
    this.tone(1400, 2400, 0.14, 'sine', 0.1);
  }

  powerup() {
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i], 0.12, 'triangle', 0.18, i * 0.06);
    }
  }

  waveStart(wave) {
    this.tone(330, 330, 0.1, 'square', 0.14);
    this.tone(440, 440, 0.1, 'square', 0.14, 0.1);
    this.tone(660, 660, 0.18, 'square', 0.16, 0.2);
    if (wave >= 4) this.tone(880, 880, 0.2, 'square', 0.12, 0.32);
  }

  waveClear() {
    const notes = [784, 988, 1175, 1568];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i], 0.14, 'triangle', 0.16, i * 0.07);
    }
  }

  gameOver() {
    const notes = [392, 311, 262, 196];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i] * 0.94, 0.3, 'sawtooth', 0.16, i * 0.18);
    }
  }

  uiClick() {
    this.tone(700, 900, 0.06, 'sine', 0.12);
  }
}

const vhSound = new VhSoundEngine();
