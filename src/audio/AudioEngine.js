import { YO_SCALE } from '../config/constants.js';

/**
 * Procedural Web Audio synthesizer inspired by Japanese Obon soundscapes:
 * - Soft ambient river flow (low-passed filtered noise)
 * - Pentatonic koto plucks while drawing incense currents
 * - Warm bronze temple bell (bonshō) on torii passage
 * - Shimmering harmonic resonance chords for matching crests
 * - Wooden hyōshigi knock on rock collision
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.riverGain = null;
    this.muted = localStorage.getItem('toro_muted') === '1';
    this.unlocked = false;
    this.lastPluckTime = 0;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);

    this.startRiverAmbience();
    this.unlocked = true;
  }

  setMuted(muted) {
    this.muted = muted;
    localStorage.setItem('toro_muted', muted ? '1' : '0');
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startRiverAmbience() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Gentle brown-pink filtered noise for soft flowing water
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.65;

    this.riverGain = this.ctx.createGain();
    this.riverGain.gain.value = 0.085;

    source.connect(filter);
    filter.connect(this.riverGain);
    this.riverGain.connect(this.masterGain);
    source.start();
  }

  playKotoPluck(velocity = 0.5) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPluckTime < 0.095) return;
    this.lastPluckTime = now;

    const freq = YO_SCALE[Math.floor(Math.random() * 6) + 2];
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const amp = Math.min(0.11, 0.045 + velocity * 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(amp, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.25;

    osc.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.75);
    osc2.stop(now + 0.75);
  }

  playRipple() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  playToriiBell(combo = 1) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreq = YO_SCALE[Math.min(YO_SCALE.length - 1, 2 + (combo % 6))];
    this._synthBell(now, baseFreq, 0.22, 1.85);
    this._synthBell(now, baseFreq * 2.003, 0.075, 1.1);
  }

  playHarmonicChord(combo = 1) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const rootIndex = Math.min(4, Math.floor(combo / 2));
    const notes = [YO_SCALE[rootIndex], YO_SCALE[rootIndex + 2], YO_SCALE[rootIndex + 4]];
    notes.forEach((f, idx) => {
      this._synthBell(now + idx * 0.055, f * 2, 0.14, 2.2);
    });
  }

  playSpiritBell() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this._synthBell(now, 880, 0.16, 2.4);
    this._synthBell(now + 0.02, 1318.5, 0.08, 1.6);
  }

  playFirefly() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.0001, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.05 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.5);
    });
  }

  playRockBump() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playLanternLost() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.5);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playDawnBell() {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this._synthBell(now, 196, 0.25, 3.6);
    this._synthBell(now, 392, 0.12, 2.8);
    this._synthBell(now + 0.18, 587.33, 0.11, 2.5);
  }

  _synthBell(startTime, freq, volume, duration) {
    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.756, startTime);
    modGain.gain.setValueAtTime(freq * 0.6, startTime);
    modGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration * 0.4);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    mod.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    mod.start(startTime);
    osc.stop(startTime + duration + 0.05);
    mod.stop(startTime + duration + 0.05);
  }
}
