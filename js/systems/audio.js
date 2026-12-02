/**
 * AudioSystem
 * Procedural Web Audio API synthesizer for G1465 – Luthier Theodolite.
 * Generates steampunk, platformer, and acoustic sound effects without external audio files.
 */

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.volume = 0.6;
    this._noiseBuffer = null;
    this._lastTuningCueAt = 0;
  }

  /**
   * Initializes or resumes AudioContext after a user gesture.
   * Safe to call multiple times; never creates duplicate contexts.
   */
  init() {
    if (typeof window === 'undefined') return false;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
        this._noiseBuffer = this._createNoiseBuffer();
      } catch {
        this.ctx = null;
        this.masterGain = null;
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return true;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime
      );
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(value) {
    const num = Number(value);
    this.volume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0.6;
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  /**
   * Plays a named procedural sound effect.
   */
  playSound(name) {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    switch (name) {
      case 'click':
        this._playTone(now, 880, 320, 0.045, 'triangle', 0.22);
        break;
      case 'jump':
        this._playTone(now, 240, 480, 0.12, 'triangle', 0.18);
        break;
      case 'land':
        this._playTone(now, 150, 90, 0.06, 'sine', 0.14);
        break;
      case 'collect':
        this._playTone(now, 659.25, 880, 0.12, 'sine', 0.2);
        this._playTone(now + 0.06, 987.77, 1174.66, 0.14, 'triangle', 0.16);
        break;
      case 'interact':
        this._playTone(now, 360, 520, 0.09, 'triangle', 0.2);
        break;
      case 'checkpoint':
        this._playTone(now, 440, 440, 0.14, 'sine', 0.2);
        this._playTone(now + 0.08, 659.25, 659.25, 0.24, 'sine', 0.2);
        break;
      case 'door':
        this._playNoise(now, 0.22, 700, 'lowpass', 0.16);
        this._playTone(now, 180, 260, 0.28, 'triangle', 0.2);
        break;
      case 'mechanism':
        this._playTone(now, 300, 440, 0.15, 'triangle', 0.18);
        this._playTone(now + 0.09, 440, 620, 0.18, 'sine', 0.18);
        break;
      case 'damage':
        this._playNoise(now, 0.14, 1500, 'bandpass', 0.22);
        this._playTone(now, 240, 110, 0.18, 'sawtooth', 0.2);
        break;
      case 'steam':
        this._playNoise(now, 0.24, 1400, 'bandpass', 0.14);
        break;
      case 'aim':
        this._playTone(now, 240, 260, 0.03, 'sine', 0.08);
        break;
      case 'fire':
        this._playTone(now, 520, 180, 0.22, 'sawtooth', 0.22);
        this._playTone(now, 260, 260, 0.25, 'sine', 0.18);
        break;
      case 'vent':
        this._playNoise(now, 0.28, 1200, 'bandpass', 0.18);
        break;
      case 'vibration':
        this._playTone(now, 196, 204, 0.16, 'triangle', 0.14);
        break;
      case 'snap':
        this._playNoise(now, 0.12, 2400, 'highpass', 0.3);
        this._playTone(now, 620, 110, 0.14, 'sawtooth', 0.22);
        break;
      case 'resonance':
        this._playTone(now, 523.25, 523.25, 0.22, 'sine', 0.22);
        this._playTone(now + 0.07, 659.25, 659.25, 0.26, 'sine', 0.2);
        break;
      case 'complete':
        this._playTone(now, 440, 440, 0.16, 'triangle', 0.22);
        this._playTone(now + 0.1, 554.37, 554.37, 0.16, 'triangle', 0.22);
        this._playTone(now + 0.2, 659.25, 659.25, 0.32, 'sine', 0.25);
        break;
      case 'gameover':
        this._playTone(now, 220, 140, 0.24, 'sawtooth', 0.24);
        this._playTone(now + 0.18, 165, 95, 0.32, 'sawtooth', 0.24);
        break;
      default:
        break;
    }
  }

  /**
   * Plays a cooldown-gated pitch cue reflecting tuning accuracy (0..1).
   */
  playTuningCue(resonanceStrength = 0) {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    if (now - this._lastTuningCueAt < 0.09) return;
    this._lastTuningCueAt = now;

    const clamped = Math.max(0, Math.min(1, Number(resonanceStrength) || 0));
    const freq = 260 + clamped * 260;
    this._playTone(now, freq, freq, 0.055, clamped >= 0.85 ? 'sine' : 'triangle', 0.1);
  }

  _playTone(startTime, startFreq, endFreq, duration, type, peakGain) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        startTime + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  _playNoise(startTime, duration, filterFreq, filterType, peakGain) {
    if (!this._noiseBuffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = this._noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start(startTime);
    source.stop(startTime + duration + 0.02);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  destroy() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this._noiseBuffer = null;
  }
}
