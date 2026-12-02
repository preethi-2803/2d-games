/**
 * TensionSystem
 * Manages dissonant acoustic string tension (0-100%) across the workshop.
 * Tension rises when boiler pressure is high, decreases when pressure is low,
 * blocks firing beams above 70%, and snaps/recovers at 100%.
 */

export class TensionSystem {
  constructor(level) {
    this.reset(level);
  }

  reset(level = {}) {
    const tCfg = level.tension || {};
    this.config = {
      highPressureThreshold: tCfg.highPressureThreshold ?? 50,
      riseRate: tCfg.riseRate ?? 22,
      decayRate: tCfg.decayRate ?? 14,
      blockThreshold: tCfg.blockThreshold ?? 70,
      snapRecoveryTime: tCfg.snapRecoveryTime ?? 3.0,
    };
    this.level = level;
    this.tension = 0;
    this.elapsed = 0;
    this.strings = (level.strings || []).map((s) => ({
      ...s,
      isSnapped: false,
      snapTimer: 0,
    }));
  }

  /**
   * Updates string tension and snap recovery using delta time.
   * @param {number} dt
   * @param {import('./pressure.js').PressureSystem} pressureSystem
   */
  update(dt, pressureSystem) {
    this.elapsed += dt;

    // Handle snapped string recovery
    for (const s of this.strings) {
      if (s.isSnapped) {
        s.snapTimer -= dt;
        if (s.snapTimer <= 0) {
          s.isSnapped = false;
          s.snapTimer = 0;
          this.tension = Math.min(this.tension, 40);
        }
      }
    }

    // Update global tension based on boiler pressure
    if (pressureSystem.pressure >= this.config.highPressureThreshold) {
      const pressureFactor =
        (pressureSystem.pressure - this.config.highPressureThreshold) /
        (100 - this.config.highPressureThreshold);
      this.tension = Math.min(
        100,
        this.tension + this.config.riseRate * (0.5 + pressureFactor) * dt
      );
    } else {
      this.tension = Math.max(0, this.tension - this.config.decayRate * dt);
    }

    // Snap active strings at 100% tension
    if (this.tension >= 100) {
      for (const s of this.strings) {
        if (!s.isSnapped) {
          s.isSnapped = true;
          s.snapTimer = this.config.snapRecoveryTime;
        }
      }
    }
  }

  isBlocking() {
    return this.tension > this.config.blockThreshold;
  }

  getBlockingSegments() {
    if (!this.isBlocking()) return [];
    return this.strings.filter((s) => !s.isSnapped);
  }
}
