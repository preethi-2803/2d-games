/**
 * PressureSystem
 * Tracks central boiler pressure (0% to 100%), handles firing spikes,
 * passive/active venting (V key), warning state above redline, and overload.
 */

export class PressureSystem {
  constructor(config = {}) {
    this.reset(config);
  }

  reset(config = {}) {
    this.config = {
      fireSpike: config.fireSpike ?? 26,
      ventRate: config.ventRate ?? 12,
      activeVentRate: config.activeVentRate ?? 28,
      redlineThreshold: config.redlineThreshold ?? 85,
      overloadDuration: config.overloadDuration ?? 2.5,
    };
    this.pressure = 0;
    this.redlineTimer = 0;
    this.isWarning = false;
    this.isOverloaded = false;
    this.isVenting = false;
  }

  /**
   * Adds pressure when the theodolite fires.
   */
  onFire() {
    if (this.isOverloaded) return;
    this.pressure = Math.min(100, this.pressure + this.config.fireSpike);
  }

  /**
   * Updates pressure venting and redline overload timer using delta time.
   * @param {number} dt
   * @param {boolean} isFiringActive
   * @param {boolean} activeVentRequested
   */
  update(dt, isFiringActive = false, activeVentRequested = false) {
    if (this.isOverloaded) return;

    this.isVenting = Boolean(activeVentRequested) && !isFiringActive && this.pressure > 0;

    if (!isFiringActive && this.pressure > 0) {
      const rate = this.isVenting ? this.config.activeVentRate : this.config.ventRate;
      this.pressure = Math.max(0, this.pressure - rate * dt);
    }

    if (this.pressure >= this.config.redlineThreshold) {
      this.isWarning = true;
      this.redlineTimer += dt;
      if (this.redlineTimer >= this.config.overloadDuration) {
        this.isOverloaded = true;
      }
    } else {
      this.isWarning = false;
      this.redlineTimer = Math.max(0, this.redlineTimer - dt * 1.5);
    }
  }

  getRedlineProgress() {
    if (this.config.overloadDuration <= 0) return 0;
    return Math.min(1, this.redlineTimer / this.config.overloadDuration);
  }
}
