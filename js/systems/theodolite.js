/**
 * TheodoliteSystem
 * Calculates and clamps the aiming angle from the active theodolite
 * toward the mouse cursor (only when the mouse actually moves)
 * or via keyboard A/D / Left/Right keys, and handles firing input.
 */

export class TheodoliteSystem {
  constructor(theodoliteConfig) {
    this.config = theodoliteConfig;
    this.reset();
  }

  reset() {
    this.x = this.config.x;
    this.y = this.config.y;
    this.minAngle = this.config.minAngle ?? -Math.PI * 0.45;
    this.maxAngle = this.config.maxAngle ?? Math.PI * 0.25;
    this.angle = this.config.baseAngle ?? 0;
    this._lastMouseX = null;
    this._lastMouseY = null;
  }

  /**
   * Updates aiming direction and returns true if firing was triggered.
   * @param {number} dt
   * @param {import('../input.js').InputHandler} input
   * @param {boolean} canFire
   * @returns {boolean}
   */
  update(dt, input, canFire = true) {
    const axis = input.getHorizontalAxis();
    const mouseMoved =
      this._lastMouseX !== null &&
      (input.mouse.x !== this._lastMouseX || input.mouse.y !== this._lastMouseY);

    if (axis !== 0) {
      const keyboardSpeed = 1.4; // rad/s
      this.angle += axis * keyboardSpeed * dt;
    } else if (mouseMoved) {
      const dx = input.mouse.x - this.x;
      const dy = input.mouse.y - this.y;
      if (dx > 0 && (dx > 5 || Math.abs(dy) > 5)) {
        this.angle = Math.atan2(dy, dx);
      }
    }

    this._lastMouseX = input.mouse.x;
    this._lastMouseY = input.mouse.y;

    this.angle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle));

    if (!canFire) return false;
    return input.wasKeyJustPressed('Space') || input.mouse.justPressed;
  }

  getDirection() {
    return {
      x: Math.cos(this.angle),
      y: Math.sin(this.angle),
    };
  }
}
