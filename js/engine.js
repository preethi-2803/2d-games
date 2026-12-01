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
import { ResonanceSystem } from './systems/resonance.js';
import { AudioSystem } from './systems/audio.js';
import { Renderer } from './render/renderer.js';

export const GameState = {
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
};

const STORAGE_KEY = 'g1465_luthier_theodolite_unlocked';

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

    this.currentLevelIndex = 0;
    this.unlockedLevelIndex = this._loadUnlockedProgress();
    this.selectedLevelSlot = this.currentLevelIndex;
    this.currentLevel = LEVELS[this.currentLevelIndex];

    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.viaduct = new ViaductSystem(this.currentLevel);
    this.pressure = new PressureSystem();
    this.tension = new TensionSystem(this.currentLevel);
    this.resonance = new ResonanceSystem(this.currentLevel);
    this.audio = new AudioSystem();
    this.renderer = new Renderer();

    this._audioInitialized = false;
    this._aimSoundCooldown = 0;

    this._loop = this._loop.bind(this);
  }

  _loadUnlockedProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw !== null ? parseInt(raw, 10) : 0;
      if (Number.isNaN(parsed) || parsed < 0) return 0;
      return Math.min(parsed, Math.max(0, LEVELS.length - 1));
    } catch {
      return 0;
    }
  }

  _saveUnlockedProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, String(this.unlockedLevelIndex));
    } catch {
      // Ignore storage errors (e.g. private browsing or quota exceeded)
    }
  }

  loadLevel(index) {
    if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) {
      return false;
    }

    this.currentLevelIndex = index;
    this.currentLevel = LEVELS[index];
    this.elapsedTime = 0;

    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.viaduct.reset(this.currentLevel);
    this.pressure.reset();
    this.tension.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this._aimSoundCooldown = 0;
    this.state = GameState.PLAYING;
    return true;
  }

  nextLevel() {
    const nextIndex = this.currentLevelIndex + 1;
    if (nextIndex >= LEVELS.length) {
      return false;
    }

    if (nextIndex > this.unlockedLevelIndex) {
      this.unlockedLevelIndex = nextIndex;
      this._saveUnlockedProgress();
    }

    return this.loadLevel(nextIndex);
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
    this.audio.destroy();
  }

  resetLevel() {
    this.loadLevel(this.currentLevelIndex);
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
    if (!this._audioInitialized && (this.input.mouse.justPressed || this.input.justPressedKeys.size > 0)) {
      this._audioInitialized = true;
      this.audio.init();
    }

    const pausePressed =
      this.input.wasKeyJustPressed('KeyP') ||
      this.input.wasKeyJustPressed('Escape');

    if (this.state === GameState.MENU) {
      if (this.input.wasKeyJustPressed('KeyL')) {
        this.selectedLevelSlot = this.currentLevelIndex;
        this.state = GameState.LEVEL_SELECT;
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        // Level Select button bounds: centered at (600, 425), 220x44
        if (mx >= 490 && mx <= 710 && my >= 403 && my <= 447) {
          this.audio.playSound('click');
          this.selectedLevelSlot = this.currentLevelIndex;
          this.state = GameState.LEVEL_SELECT;
          return;
        }
        this.audio.playSound('click');
        this.state = GameState.PLAYING;
        return;
      }

      if (this.input.wasKeyJustPressed('Space')) {
        this.audio.playSound('click');
        this.state = GameState.PLAYING;
      }
      return;
    }

    if (this.state === GameState.LEVEL_SELECT) {
      if (this.input.wasKeyJustPressed('Escape') || this.input.wasKeyJustPressed('KeyB')) {
        this.audio.playSound('click');
        this.state = GameState.MENU;
        return;
      }

      if (this.input.wasKeyJustPressed('ArrowRight') || this.input.wasKeyJustPressed('KeyD')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 1) % 10;
      } else if (this.input.wasKeyJustPressed('ArrowLeft') || this.input.wasKeyJustPressed('KeyA')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 9) % 10;
      }

      if (this.input.wasKeyJustPressed('Enter') || this.input.wasKeyJustPressed('Space')) {
        if (this.selectedLevelSlot <= this.unlockedLevelIndex && this.selectedLevelSlot < LEVELS.length) {
          this.audio.playSound('click');
          this.loadLevel(this.selectedLevelSlot);
        }
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;

        // Back button bounds: centered at (600, 560), 180x42
        if (mx >= 510 && mx <= 690 && my >= 539 && my <= 581) {
          this.audio.playSound('click');
          this.state = GameState.MENU;
          return;
        }

        // 5x2 grid of 10 level slots
        const startX = 220;
        const startY = 210;
        const cardW = 130;
        const cardH = 110;
        const gapX = 28;
        const gapY = 28;

        for (let i = 0; i < 10; i++) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          if (mx >= x && mx <= x + cardW && my >= y && my <= y + cardH) {
            this.selectedLevelSlot = i;
            if (i <= this.unlockedLevelIndex && i < LEVELS.length) {
              this.audio.playSound('click');
              this.loadLevel(i);
            }
            return;
          }
        }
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
      if (this._aimSoundCooldown > 0) {
        this._aimSoundCooldown = Math.max(0, this._aimSoundCooldown - dt);
      }

      const prevAngle = this.theodolite.angle;
      const canFire = !this.viaduct.lockedViaduct;
      const fired = this.theodolite.update(dt, this.input, canFire);
      if (Math.abs(this.theodolite.angle - prevAngle) > 0.03 && this._aimSoundCooldown <= 0) {
        this.audio.playSound('aim');
        this._aimSoundCooldown = 0.09;
      }

      if (fired) {
        this.audio.playSound('fire');
        this.pressure.onFire();
        const hit = this.viaduct.fire(this.theodolite, this.tension);
        if (hit) {
          this.audio.playSound('click');
        }
      }

      if (this.viaduct.lockedViaduct) {
        if (this.input.wasKeyJustPressed('KeyQ')) {
          this.resonance.tune(-1);
          this.audio.playSound('aim');
        } else if (this.input.wasKeyJustPressed('KeyE')) {
          this.resonance.tune(1);
          this.audio.playSound('aim');
        }
      }

      const pathStates = {};
      for (const node of this.currentLevel.nodes) {
        const connected = this.viaduct.lockedViaduct?.nodeId === node.id;
        pathStates[node.id] = { valid: connected, attenuation: 1 };
      }
      this.resonance.update(pathStates, dt);

      if (this.resonance.areAllTargetsActivated()) {
        this.audio.playSound('complete');
        this.state = GameState.LEVEL_COMPLETE;
        return;
      }

      const wasWarning = this.pressure.isWarning;
      this.pressure.update(dt, Boolean(this.viaduct.activeBeam));
      if (wasWarning && !this.pressure.isWarning) {
        this.audio.playSound('vent');
      }

      const wasBlocking = this.tension.isBlocking();
      const wasSnapped = this.tension.strings.some((s) => s.isSnapped);
      this.tension.update(dt, this.pressure);
      const nowBlocking = this.tension.isBlocking();
      const nowSnapped = this.tension.strings.some((s) => s.isSnapped);

      if (!wasBlocking && nowBlocking) {
        this.audio.playSound('vibration');
      }
      if (!wasSnapped && nowSnapped) {
        this.audio.playSound('snap');
      }

      if (this.pressure.isOverloaded) {
        this.audio.playSound('gameover');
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

    if (this.state === GameState.LEVEL_COMPLETE) {
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.resetLevel();
        return;
      }

      const advancePressed =
        this.input.wasKeyJustPressed('Enter') ||
        this.input.wasKeyJustPressed('Space') ||
        this.input.mouse.justPressed;

      if (advancePressed && this.currentLevelIndex + 1 < LEVELS.length) {
        this.nextLevel();
      }
      return;
    }

    if (this.state === GameState.GAME_OVER) {
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.resetLevel();
      }
    }
  }

  render() {
    const hasNextLevel = this.currentLevelIndex + 1 < LEVELS.length;
    this.renderer.render(
      this.ctx,
      this.canvas,
      this.state,
      this.currentLevel,
      this.theodolite,
      this.viaduct,
      this.pressure,
      this.tension,
      this.input.mouse,
      hasNextLevel,
      {
        unlockedLevelIndex: this.unlockedLevelIndex,
        selectedLevelSlot: this.selectedLevelSlot,
        availableLevels: LEVELS.length,
      },
      this.resonance
    );
  }
}
