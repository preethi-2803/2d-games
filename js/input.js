/**
 * InputHandler
 * Captures and normalizes keyboard, mouse, and touch input
 * into 1200x700 canvas coordinates and player intent.
 */

export const TOUCH_CONTROL_RECTS = {
  left: { x: 26, y: 584, w: 78, h: 78 },
  right: { x: 118, y: 584, w: 78, h: 78 },
  interact: { x: 996, y: 584, w: 78, h: 78 },
  jump: { x: 1090, y: 576, w: 86, h: 86 },
};

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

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

    this.isTouchActive = false;
    this.activeTouches = new Map();
    this.touchState = {
      left: false,
      right: false,
      jumpDown: false,
      jumpJustPressed: false,
      interactJustPressed: false,
      tap: null,
    };
    this._swipeStarts = new Map();

    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseUp = this._handleMouseUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onTouchMove = this._handleTouchMove.bind(this);
    this._onTouchEnd = this._handleTouchEnd.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    window.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this._onTouchEnd, { passive: false });
    this.canvas.addEventListener('touchcancel', this._onTouchEnd, { passive: false });
    window.addEventListener('blur', this._onBlur);
  }

  _clientToCanvas(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? this.canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? this.canvas.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  _updateMousePosition(event) {
    const pos = this._clientToCanvas(event.clientX, event.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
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

  _handleTouchStart(event) {
    if (typeof event.preventDefault === 'function') event.preventDefault();
    this.isTouchActive = true;

    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i++) {
      const t = changed[i];
      const pos = this._clientToCanvas(t.clientX, t.clientY);
      this.activeTouches.set(t.identifier, pos);
      this._swipeStarts.set(t.identifier, { x: pos.x, y: pos.y, swiped: false });

      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.isDown = true;
      this.mouse.justPressed = true;

      if (pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.jump)) {
        if (!this.touchState.jumpDown) this.touchState.jumpJustPressed = true;
        this.touchState.jumpDown = true;
      } else if (pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.interact)) {
        this.touchState.interactJustPressed = true;
      } else if (
        !pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.left) &&
        !pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.right)
      ) {
        this.touchState.tap = { x: pos.x, y: pos.y };
      }
    }
    this._recomputeTouchHold();
  }

  _handleTouchMove(event) {
    if (typeof event.preventDefault === 'function') event.preventDefault();
    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i++) {
      const t = changed[i];
      const pos = this._clientToCanvas(t.clientX, t.clientY);
      this.activeTouches.set(t.identifier, pos);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;

      const start = this._swipeStarts.get(t.identifier);
      if (start && !start.swiped && start.y - pos.y > 42 && Math.abs(pos.x - start.x) < 70) {
        start.swiped = true;
        this.touchState.jumpJustPressed = true;
      }
    }
    this._recomputeTouchHold();
  }

  _handleTouchEnd(event) {
    if (typeof event.preventDefault === 'function') event.preventDefault();
    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i++) {
      const t = changed[i];
      this.activeTouches.delete(t.identifier);
      this._swipeStarts.delete(t.identifier);
    }
    if (this.activeTouches.size === 0) {
      this.mouse.isDown = false;
    }
    this._recomputeTouchHold();
  }

  _recomputeTouchHold() {
    let left = false;
    let right = false;
    let jump = false;
    for (const pos of this.activeTouches.values()) {
      if (pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.left)) left = true;
      if (pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.right)) right = true;
      if (pointInRect(pos.x, pos.y, TOUCH_CONTROL_RECTS.jump)) jump = true;
    }
    this.touchState.left = left;
    this.touchState.right = right;
    this.touchState.jumpDown = jump;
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
    this.activeTouches.clear();
    this._swipeStarts.clear();
    this.touchState.left = false;
    this.touchState.right = false;
    this.touchState.jumpDown = false;
    this.touchState.jumpJustPressed = false;
    this.touchState.interactJustPressed = false;
    this.touchState.tap = null;
  }

  /**
   * Returns true while a key is held down.
   * @param {string} code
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
   * Horizontal movement input (-1 left, +1 right, 0 neutral).
   */
  getHorizontalAxis() {
    const left =
      this.isKeyDown('KeyA') ||
      this.isKeyDown('ArrowLeft') ||
      this.touchState.left;
    const right =
      this.isKeyDown('KeyD') ||
      this.isKeyDown('ArrowRight') ||
      this.touchState.right;
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  wasJumpJustPressed() {
    return this.wasKeyJustPressed('Space') || this.touchState.jumpJustPressed;
  }

  wasInteractJustPressed() {
    return this.wasKeyJustPressed('KeyE') || this.touchState.interactJustPressed;
  }

  getWheelDelta() {
    return this.wheelDelta;
  }

  endFrame() {
    this.mouse.justPressed = false;
    this.justPressedKeys.clear();
    this.wheelDelta = 0;
    this.touchState.jumpJustPressed = false;
    this.touchState.interactJustPressed = false;
    this.touchState.tap = null;
  }

  destroy() {
    window.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    this.canvas.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('touchstart', this._onTouchStart);
    this.canvas.removeEventListener('touchmove', this._onTouchMove);
    this.canvas.removeEventListener('touchend', this._onTouchEnd);
    this.canvas.removeEventListener('touchcancel', this._onTouchEnd);
    window.removeEventListener('blur', this._onBlur);
  }
}
