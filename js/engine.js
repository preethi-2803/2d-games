/**
 * GameEngine
 * Manages the requestAnimationFrame game loop, clamped delta time (max 0.05s),
 * game state machine (MENU, PLAYING, PAUSED), input coordination,
 * and update/render lifecycle.
 */

export const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
};

export class GameEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./input.js').InputHandler} input
   */
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;

    this.state = GameState.MENU;
    this.lastTime = 0;
    this.rafId = null;
    this.elapsedTime = 0;

    this._loop = this._loop.bind(this);
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt);
    this.render();
    this.input.endFrame();

    this.rafId = requestAnimationFrame(this._loop);
  }

  update(dt) {
    const pausePressed =
      this.input.wasKeyJustPressed('KeyP') ||
      this.input.wasKeyJustPressed('Escape');

    if (this.state === GameState.MENU) {
      if (this.input.wasKeyJustPressed('Space') || this.input.mouse.justPressed) {
        this.state = GameState.PLAYING;
      }
      return;
    }

    if (this.state === GameState.PLAYING) {
      if (pausePressed) {
        this.state = GameState.PAUSED;
        return;
      }
      this.elapsedTime += dt;
      return;
    }

    if (this.state === GameState.PAUSED) {
      if (pausePressed) {
        this.state = GameState.PLAYING;
      }
    }
  }

  render() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dark steampunk workshop background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#1a1410');
    bgGrad.addColorStop(1, '#2a2018');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle workshop blueprint grid
    ctx.strokeStyle = 'rgba(140, 98, 57, 0.12)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x <= w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Status message
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.fillText('G1465 – LUTHIER THEODOLITE', w / 2, h / 2 - 40);

    ctx.fillStyle = '#c89d66';
    ctx.font = '20px "Segoe UI", sans-serif';
    if (this.state === GameState.MENU) {
      ctx.fillText('Press SPACE or Click to Enter Workshop', w / 2, h / 2 + 10);
    } else if (this.state === GameState.PLAYING) {
      ctx.fillText(
        `Workshop Active — Press P or ESC to Pause (${this.elapsedTime.toFixed(1)}s)`,
        w / 2,
        h / 2 + 10
      );
    } else if (this.state === GameState.PAUSED) {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 32px "Segoe UI", sans-serif';
      ctx.fillText('PAUSED', w / 2, h / 2 - 10);
      ctx.fillStyle = '#c89d66';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText('Press P or ESC to Resume', w / 2, h / 2 + 28);
    }
  }
}
