/**
 * GameEngine
 * Manages the requestAnimationFrame game loop, clamped delta time (max 0.05s),
 * game state machine (MENU, PLAYING, PAUSED, LEVEL_COMPLETE, GAME_OVER),
 * input coordination, and update/render lifecycle.
 */

import { LEVELS } from './levels.js';
import { TheodoliteSystem } from './systems/theodolite.js';
import { ViaductSystem } from './systems/viaduct.js';
import { PressureSystem } from './systems/pressure.js';
import { TensionSystem } from './systems/tension.js';
import { Renderer } from './render/renderer.js';

export const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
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
    this.viaduct = new ViaductSystem(this.currentLevel);
    this.pressure = new PressureSystem();
    this.tension = new TensionSystem(this.currentLevel);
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

  resetLevel() {
    this.elapsedTime = 0;
    this.theodolite.reset();
    this.viaduct.reset(this.currentLevel);
    this.pressure.reset();
    this.tension.reset(this.currentLevel);
    this.state = GameState.PLAYING;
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

      if (this.input.wasKeyJustPressed('KeyR')) {
        this.resetLevel();
        return;
      }

      this.elapsedTime += dt;
      this.viaduct.update(dt);

      const canFire = !this.viaduct.lockedViaduct;
      const fired = this.theodolite.update(dt, this.input, canFire);
      if (fired) {
        this.pressure.onFire();
        const hit = this.viaduct.fire(this.theodolite, this.tension);
        if (hit) {
          this.state = GameState.LEVEL_COMPLETE;
          return;
        }
      }

      this.pressure.update(dt, Boolean(this.viaduct.activeBeam));
      this.tension.update(dt, this.pressure);
      if (this.pressure.isOverloaded) {
        this.state = GameState.GAME_OVER;
      }
      return;
    }

    if (this.state === GameState.PAUSED) {
      if (pausePressed) {
        this.state = GameState.PLAYING;
      }
      return;
    }

    if (this.state === GameState.LEVEL_COMPLETE || this.state === GameState.GAME_OVER) {
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.resetLevel();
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
      this.viaduct,
      this.pressure,
      this.tension,
      this.input.mouse
    );
  }
}
