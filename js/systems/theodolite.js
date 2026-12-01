/**
 * TheodoliteSystem
 * Calculates and clamps the aiming angle from the active theodolite
 * toward the mouse cursor (with optional keyboard fine-adjustment).
 */

export class TheodoliteSystem {
  constructor(theodoliteConfig) {
    this.x = theodoliteConfig.x;
    this.y = theodoliteConfig.y;
    this.minAngle = theodoliteConfig.minAngle ?? -Math.PI * 0.45;
    this.maxAngle = theodoliteConfig.maxAngle ?? Math.PI * 0.25;
    this.angle = theodoliteConfig.baseAngle ?? 0;
  }

  /**
   * Updates aiming direction based on mouse position or keyboard axis.
   * @param {number} dt
   * @param {import('../input.js').InputHandler} input
   */
  update(dt, input) {
    const axis = input.getHorizontalAxis();
    if (axis !== 0) {
      const keyboardSpeed = 1.4; // rad/s
      this.angle += axis * keyboardSpeed * dt;
    } else {
      const dx = input.mouse.x - this.x;
      const dy = input.mouse.y - this.y;
      if (dx > 5 || Math.abs(dy) > 5) {
        this.angle = Math.atan2(dy, dx);
      }
    }

    this.angle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle));
  }

  getDirection() {
    return {
      x: Math.cos(this.angle),
      y: Math.sin(this.angle),
    };
  }
}
