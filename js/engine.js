/**
 * GameEngine
 * Manages the requestAnimationFrame game loop, clamped delta time (max 0.05s),
 * game state machine (MENU, PLAYING, PAUSED), input coordination,
 * and update/render lifecycle.
 */

import { LEVELS } from './levels.js';
import { TheodoliteSystem } from './systems/theodolite.js';
import { Renderer } from './render/renderer.js';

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

    this.currentLevel = LEVELS[0];
    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.renderer = new Renderer();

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
      this.theodolite.update(dt, this.input);
      return;
    }

    if (this.state === GameState.PAUSED) {
      if (pausePressed) {
        this.state = GameState.PLAYING;
      }
    }
  }

  render() {
    this.renderer.render(
      this.ctx,
      this.canvas,
      this.state,
      this.currentLevel,
      this.theodolite,
      this.input.mouse
    );
  }
}
