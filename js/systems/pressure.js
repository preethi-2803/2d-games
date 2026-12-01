/**
 * PressureSystem
 * Tracks central boiler pressure (0% to 100%), handles pressure spikes/buildup
 * when firing, gradual venting while idle, warning state above 85%,
 * and critical redline overload after a configurable duration.
 */

export class PressureSystem {
  constructor(config = {}) {
    this.config = {
      fireSpike: config.fireSpike ?? 26,       // Instant pressure added per shot
      ventRate: config.ventRate ?? 12,         // % per second vented when idle
      redlineThreshold: config.redlineThreshold ?? 85,
      overloadDuration: config.overloadDuration ?? 2.5, // Seconds above redline
    };
    this.reset();
  }

  reset() {
    this.pressure = 0;
    this.redlineTimer = 0;
    this.isWarning = false;
    this.isOverloaded = false;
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
   */
  update(dt, isFiringActive = false) {
    if (this.isOverloaded) return;

    if (!isFiringActive && this.pressure > 0) {
      this.pressure = Math.max(0, this.pressure - this.config.ventRate * dt);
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
