/**
 * InputHandler
 * Captures and normalizes keyboard and mouse/pointer input
 * into 1200x700 canvas coordinates and player intent.
 */

export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;

    this.mouse = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      isDown: false,
      justPressed: false,
    };

    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.wheelDelta = 0;

    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseUp = this._handleMouseUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    window.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  _updateMousePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? this.canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? this.canvas.height / rect.height : 1;

    this.mouse.x = (event.clientX - rect.left) * scaleX;
    this.mouse.y = (event.clientY - rect.top) * scaleY;
  }

  _handleMouseMove(event) {
    this._updateMousePosition(event);
  }

  _handleMouseDown(event) {
    if (event.button !== 0) return;
    this._updateMousePosition(event);
    if (!this.mouse.isDown) {
      this.mouse.justPressed = true;
    }
    this.mouse.isDown = true;
  }

  _handleMouseUp(event) {
    if (event.button !== 0) return;
    this.mouse.isDown = false;
  }

  _handleWheel(event) {
    event.preventDefault();
    this.wheelDelta += event.deltaY;
  }

  _handleKeyDown(event) {
    const tag = event.target?.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      event.target?.isContentEditable
    ) {
      return;
    }

    const code = event.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      if (typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
    }

    if (!this.keys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.keys.add(code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _handleBlur() {
    this.keys.clear();
    this.justPressedKeys.clear();
    this.mouse.isDown = false;
    this.mouse.justPressed = false;
    this.wheelDelta = 0;
  }

  /**
   * Returns true while a key is held down.
   * @param {string} code - KeyboardEvent.code (e.g. 'KeyA', 'ArrowLeft', 'Space')
   */
  isKeyDown(code) {
    return this.keys.has(code);
  }

  /**
   * Returns true only on the frame the key was first pressed.
   * @param {string} code
   */
  wasKeyJustPressed(code) {
    return this.justPressedKeys.has(code);
  }

  /**
   * Horizontal aiming input (-1 for left, +1 for right, 0 for neutral).
   */
  getHorizontalAxis() {
    const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
    const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  /**
   * Returns accumulated mouse wheel deltaY for the current frame.
   */
  getWheelDelta() {
    return this.wheelDelta;
  }

  /**
   * Clears per-frame edge-triggered states. Call at the end of each frame.
   */
  endFrame() {
    this.mouse.justPressed = false;
    this.justPressedKeys.clear();
    this.wheelDelta = 0;
  }

  /**
   * Removes all event listeners.
   */
  destroy() {
    window.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    this.canvas.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
