/**
 * ResonanceSystem
 * Manages acoustic frequency tuning (200-800 Hz), multi-target resonance
 * calculations, path attenuation, and activation state.
 * Conceptually separate from ViaductSystem raycasting and AudioContext.
 */

const MIN_FREQ = 200;
const MAX_FREQ = 800;
const DEFAULT_STEP = 5;
const LOCK_DURATION = 0.6; // seconds above threshold required to activate

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class ResonanceSystem {
  constructor(level = {}) {
    this.minFrequency = MIN_FREQ;
    this.maxFrequency = MAX_FREQ;
    this.defaultStep = DEFAULT_STEP;
    this.lockDuration = LOCK_DURATION;
    this.reset(level);
  }

  /**
   * Resets frequency and target states from a level configuration.
   * @param {object} level
   */
  reset(level = {}) {
    const rawInit = Number(level.initialFrequency);
    this.frequency = Number.isFinite(rawInit)
      ? clamp(rawInit, this.minFrequency, this.maxFrequency)
      : 320;

    const rawTargets = Array.isArray(level.nodes) ? level.nodes : [];
    this.targets = new Map();

    for (let i = 0; i < rawTargets.length; i++) {
      const cfg = rawTargets[i] || {};
      const id = cfg.id ?? `target-${i + 1}`;
      const rawTargetFreq = Number(cfg.targetFrequency);
      const targetFrequency = Number.isFinite(rawTargetFreq)
        ? clamp(rawTargetFreq, this.minFrequency, this.maxFrequency)
        : 440;

      const rawTol = Number(cfg.tolerance);
      const tolerance = Number.isFinite(rawTol) && rawTol > 0 ? rawTol : 20;

      const rawThresh = Number(cfg.activationThreshold);
      const activationThreshold = Number.isFinite(rawThresh)
        ? clamp(rawThresh, 0.05, 1)
        : 0.85;

      this.targets.set(id, {
        id,
        targetFrequency,
        tolerance,
        activationThreshold,
        pathValid: false,
        pathAttenuation: 1,
        mismatch: Math.abs(this.frequency - targetFrequency),
        frequencyMatch: 0,
        resonanceStrength: 0,
        lockProgress: 0,
        isResonating: false,
        isActivated: false,
      });
    }
  }

  /**
   * Adjusts frequency by a number of tuning steps (default step = 5 Hz).
   * @param {number} steps - Positive to increase, negative to decrease
   * @param {number} [stepSize]
   */
  tune(steps, stepSize = this.defaultStep) {
    const delta = Number(steps) * Number(stepSize);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  /**
   * Smoothly adjusts frequency by deltaHz, clamped to [200, 800] Hz.
   * @param {number} deltaHz
   */
  tuneSmooth(deltaHz) {
    const delta = Number(deltaHz);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  /**
   * Sets frequency directly, clamped to [200, 800] Hz.
   * @param {number} freq
   */
  setFrequency(freq) {
    const num = Number(freq);
    if (!Number.isFinite(num)) return this.frequency;
    this.frequency = clamp(num, this.minFrequency, this.maxFrequency);
    return this.frequency;
  }

  /**
   * Evaluates a single target's resonance and sustained lock-in progress.
   * @param {string} targetId
   * @param {boolean} pathValid - Whether a valid acoustic path reaches this target
   * @param {number} [pathAttenuation=1] - Path transmission factor in [0, 1]
   * @param {number} [dt=0] - Delta time in seconds for lock-in progress
   */
  evaluateTarget(targetId, pathValid, pathAttenuation = 1, dt = 0) {
    const target = this.targets.get(targetId);
    if (!target) return null;

    const valid = Boolean(pathValid);
    const attenNum = Number(pathAttenuation);
    const attenuation = Number.isFinite(attenNum) ? clamp(attenNum, 0, 1) : 0;

    // Linear falloff within tolerance; 0 outside tolerance
    const mismatch = Math.abs(this.frequency - target.targetFrequency);
    const frequencyMatch =
      mismatch <= target.tolerance ? 1 - mismatch / target.tolerance : 0;

    // Final resonance combines frequency match and acoustic path attenuation
    const resonanceStrength = valid ? frequencyMatch * attenuation : 0;

    const dtNum = Number(dt);
    const safeDt = Number.isFinite(dtNum) && dtNum > 0 ? dtNum : 0;
    const meetsThreshold = valid && resonanceStrength >= target.activationThreshold;

    if (meetsThreshold) {
      target.lockProgress = clamp(
        target.lockProgress + safeDt / this.lockDuration,
        0,
        1
      );
    } else {
      target.lockProgress = 0;
    }

    target.pathValid = valid;
    target.pathAttenuation = attenuation;
    target.mismatch = mismatch;
    target.frequencyMatch = frequencyMatch;
    target.resonanceStrength = resonanceStrength;
    target.isResonating = valid && resonanceStrength > 0;
    target.isActivated = valid && target.lockProgress >= 1;

    return { ...target };
  }

  /**
   * Updates all targets from a map/object of { [targetId]: { valid, attenuation } }.
   * @param {Record<string, { valid: boolean, attenuation?: number }>} [pathStates={}]
   * @param {number} [dt=0]
   */
  update(pathStates = {}, dt = 0) {
    for (const [id] of this.targets) {
      const path = pathStates[id] || { valid: false, attenuation: 0 };
      this.evaluateTarget(id, path.valid, path.attenuation ?? 1, dt);
    }
  }

  getTargetState(targetId) {
    const target = this.targets.get(targetId);
    return target ? { ...target } : null;
  }

  getAllTargetStates() {
    return Array.from(this.targets.values()).map((t) => ({ ...t }));
  }

  areAllTargetsActivated() {
    if (this.targets.size === 0) return false;
    for (const target of this.targets.values()) {
      if (!target.isActivated) return false;
    }
    return true;
  }
}
