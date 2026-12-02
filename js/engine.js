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
import { ObstacleSystem } from './systems/obstacles.js';
import { ProgressionSystem } from './systems/progression.js';
import { AudioSystem } from './systems/audio.js';
import { Renderer } from './render/renderer.js';

export const GameState = {
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  ACHIEVEMENTS: 'ACHIEVEMENTS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_COMPLETED: 'GAME_COMPLETED',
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
    this.pressure = new PressureSystem(this.currentLevel.pressure);
    this.tension = new TensionSystem(this.currentLevel);
    this.obstacles = new ObstacleSystem(this.currentLevel);
    this.resonance = new ResonanceSystem(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, false, this.tension, 0, this.obstacles);
    this.progression = new ProgressionSystem();
    this.audio = new AudioSystem();
    this.renderer = new Renderer();

    this.timeRemaining = this.currentLevel.timeLimit ?? null;
    this.shotsRemaining = this.currentLevel.maxShots ?? null;
    this.peakPressure = 0;
    this.peakTension = 0;
    this.lastCompletionResult = null;
    this.gameOverReason = '';
    this.renderer.effects.reset();

    this._audioInitialized = false;
    this._aimSoundCooldown = 0;
    this._isDraggingDial = false;
    this._lastDialDragY = 0;
    this._levelLegitimatelyCompleted = false;
    this._confirmResetPending = false;
    this._resetFeedbackMessage = '';
    this._resetFeedbackIsWarning = false;

    this._loop = this._loop.bind(this);
  }

  _loadUnlockedProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (typeof raw !== 'string') return 0;
      const trimmed = raw.trim();
      if (!/^\d+$/.test(trimmed)) return 0;
      const parsed = Number.parseInt(trimmed, 10);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed >= LEVELS.length) {
        return 0;
      }
      return parsed;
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

  isLevelUnlocked(index) {
    return (
      Number.isInteger(index) &&
      index >= 0 &&
      index < LEVELS.length &&
      index <= this.unlockedLevelIndex
    );
  }

  _unlockNextLevelOnCompletion() {
    const nextIndex = this.currentLevelIndex + 1;
    if (nextIndex < LEVELS.length && nextIndex > this.unlockedLevelIndex) {
      this.unlockedLevelIndex = nextIndex;
      this._saveUnlockedProgress();
    }
  }

  startNewGame() {
    return this.loadLevel(0);
  }

  loadLevel(index) {
    if (!this.isLevelUnlocked(index)) {
      return false;
    }

    this.currentLevelIndex = index;
    this.currentLevel = LEVELS[index];
    this.elapsedTime = 0;

    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.viaduct.reset(this.currentLevel);
    this.pressure.reset(this.currentLevel.pressure);
    this.tension.reset(this.currentLevel);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, false, this.tension, 0, this.obstacles);
    this.timeRemaining = this.currentLevel.timeLimit ?? null;
    this.shotsRemaining = this.currentLevel.maxShots ?? null;
    this.peakPressure = 0;
    this.peakTension = 0;
    this.lastCompletionResult = null;
    this.gameOverReason = '';
    this.renderer.effects.reset();
    this._aimSoundCooldown = 0;
    this._isDraggingDial = false;
    this._levelLegitimatelyCompleted = false;
    this.state = GameState.PLAYING;
    return true;
  }

  nextLevel() {
    if (!this._levelLegitimatelyCompleted) {
      return false;
    }
    const nextIndex = this.currentLevelIndex + 1;
    if (!this.isLevelUnlocked(nextIndex)) {
      return false;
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

  _returnToMenu() {
    this.currentLevelIndex = 0;
    this.currentLevel = LEVELS[0];
    this.elapsedTime = 0;
    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.viaduct.reset(this.currentLevel);
    this.pressure.reset(this.currentLevel.pressure);
    this.tension.reset(this.currentLevel);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, false, this.tension, 0, this.obstacles);
    this.renderer.effects.reset();
    this._isDraggingDial = false;
    this._confirmResetPending = false;
    this._resetFeedbackMessage = '';
    this._resetFeedbackIsWarning = false;
    this.state = GameState.MENU;
  }

  /**
   * Clears all unlocked levels, scores, stars, and achievements without starting gameplay.
   */
  resetAllProgress() {
    let unlockStorageCleared = true;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      unlockStorageCleared = false;
    }

    const progRes = this.progression.resetAllProgress();
    const allCleared = unlockStorageCleared && progRes.storageCleared;

    this.unlockedLevelIndex = 0;
    this.selectedLevelSlot = 0;
    this.currentLevelIndex = 0;
    this.currentLevel = LEVELS[0];
    this.elapsedTime = 0;
    this.lastCompletionResult = null;
    this._levelLegitimatelyCompleted = false;
    this._confirmResetPending = false;

    this.theodolite = new TheodoliteSystem(this.currentLevel.theodolite);
    this.viaduct.reset(this.currentLevel);
    this.pressure.reset(this.currentLevel.pressure);
    this.tension.reset(this.currentLevel);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, false, this.tension, 0, this.obstacles);
    this.timeRemaining = this.currentLevel.timeLimit ?? null;
    this.shotsRemaining = this.currentLevel.maxShots ?? null;
    this.peakPressure = 0;
    this.peakTension = 0;
    this.gameOverReason = '';
    this.renderer.effects.reset();

    if (allCleared) {
      this._resetFeedbackMessage = 'All saved progress cleared.';
      this._resetFeedbackIsWarning = false;
    } else {
      this._resetFeedbackMessage =
        'Session reset, but storage failed — progress may return on refresh.';
      this._resetFeedbackIsWarning = true;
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
    if (!this._audioInitialized && (this.input.mouse.justPressed || this.input.justPressedKeys.size > 0)) {
      this._audioInitialized = true;
      this.audio.init();
    }

    const pausePressed =
      this.input.wasKeyJustPressed('KeyP') ||
      this.input.wasKeyJustPressed('Escape');

    if (this.state === GameState.MENU) {
      if (this.input.wasKeyJustPressed('KeyL')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = 0;
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this.state = GameState.LEVEL_SELECT;
        return;
      }

      if (this.input.wasKeyJustPressed('KeyA')) {
        this.audio.playSound('click');
        this.state = GameState.ACHIEVEMENTS;
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        // NEW GAME button bounds: centered at (600, 365), 220x46
        if (mx >= 490 && mx <= 710 && my >= 342 && my <= 388) {
          this.audio.playSound('click');
          this.startNewGame();
          return;
        }
        // LEVEL SELECT button bounds: centered at (600, 427), 220x46
        if (mx >= 490 && mx <= 710 && my >= 404 && my <= 450) {
          this.audio.playSound('click');
          this.selectedLevelSlot = 0;
          this._confirmResetPending = false;
          this._resetFeedbackMessage = '';
          this.state = GameState.LEVEL_SELECT;
          return;
        }
        // ACHIEVEMENTS button bounds: centered at (600, 489), 220x46
        if (mx >= 490 && mx <= 710 && my >= 466 && my <= 512) {
          this.audio.playSound('click');
          this.state = GameState.ACHIEVEMENTS;
          return;
        }
        return;
      }

      if (this.input.wasKeyJustPressed('Enter') || this.input.wasKeyJustPressed('Space')) {
        this.audio.playSound('click');
        this.startNewGame();
      }
      return;
    }

    if (this.state === GameState.ACHIEVEMENTS) {
      if (this.input.wasKeyJustPressed('Escape') || this.input.wasKeyJustPressed('KeyB')) {
        this.audio.playSound('click');
        this._returnToMenu();
        return;
      }
      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        if (mx >= 510 && mx <= 690 && my >= 560 && my <= 602) {
          this.audio.playSound('click');
          this._returnToMenu();
        }
      }
      return;
    }

    if (this.state === GameState.LEVEL_SELECT) {
      if (this._confirmResetPending) {
        if (this.input.wasKeyJustPressed('KeyY')) {
          this.audio.playSound('click');
          this.resetAllProgress();
          return;
        }
        if (this.input.wasKeyJustPressed('Escape') || this.input.wasKeyJustPressed('KeyN')) {
          this.audio.playSound('click');
          this._confirmResetPending = false;
          return;
        }
        if (this.input.mouse.justPressed) {
          const mx = this.input.mouse.x;
          const my = this.input.mouse.y;
          // CONFIRM RESET button (390..580, 385..431)
          if (mx >= 390 && mx <= 580 && my >= 385 && my <= 431) {
            this.audio.playSound('click');
            this.resetAllProgress();
            return;
          }
          // CANCEL button (620..810, 385..431)
          if (mx >= 620 && mx <= 810 && my >= 385 && my <= 431) {
            this.audio.playSound('click');
            this._confirmResetPending = false;
          }
        }
        return;
      }

      if (this.input.wasKeyJustPressed('Escape') || this.input.wasKeyJustPressed('KeyB')) {
        this.audio.playSound('click');
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this._returnToMenu();
        return;
      }

      if (this.input.wasKeyJustPressed('ArrowRight') || this.input.wasKeyJustPressed('KeyD')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 1) % 10;
      } else if (this.input.wasKeyJustPressed('ArrowLeft') || this.input.wasKeyJustPressed('KeyA')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 9) % 10;
      } else if (this.input.wasKeyJustPressed('ArrowDown') || this.input.wasKeyJustPressed('KeyS')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 5) % 10;
      } else if (this.input.wasKeyJustPressed('ArrowUp') || this.input.wasKeyJustPressed('KeyW')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = (this.selectedLevelSlot + 5) % 10;
      }

      if (this.input.wasKeyJustPressed('Enter') || this.input.wasKeyJustPressed('Space')) {
        if (this.isLevelUnlocked(this.selectedLevelSlot)) {
          this.audio.playSound('click');
          this._confirmResetPending = false;
          this._resetFeedbackMessage = '';
          this.loadLevel(this.selectedLevelSlot);
        }
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;

        // Back button bounds: (360..540, 539..581)
        if (mx >= 360 && mx <= 540 && my >= 539 && my <= 581) {
          this.audio.playSound('click');
          this._confirmResetPending = false;
          this._resetFeedbackMessage = '';
          this._returnToMenu();
          return;
        }

        // Reset Progress button bounds: (620..840, 539..581)
        if (mx >= 620 && mx <= 840 && my >= 539 && my <= 581) {
          this.audio.playSound('click');
          this._confirmResetPending = true;
          this._resetFeedbackMessage = '';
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
            if (this.isLevelUnlocked(i)) {
              this.selectedLevelSlot = i;
              this.audio.playSound('click');
              this._confirmResetPending = false;
              this._resetFeedbackMessage = '';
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

      this.elapsedTime += dt;
      if (this.timeRemaining !== null) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this.gameOverReason = 'TIME EXPIRED — Workshop Cycle Ended';
          this.audio.playSound('gameover');
          this.state = GameState.GAME_OVER;
          return;
        }
      }

      this.obstacles.update(dt);
      this.viaduct.update(dt, this.obstacles);
      if (this._aimSoundCooldown > 0) {
        this._aimSoundCooldown = Math.max(0, this._aimSoundCooldown - dt);
      }

      const activeVent = this.input.isKeyDown('KeyV');
      const prevAngle = this.theodolite.angle;
      const hasShots = this.shotsRemaining === null || this.shotsRemaining > 0;
      const canFire = !this.viaduct.lockedViaduct && hasShots && !activeVent;
      const fired = this.theodolite.update(dt, this.input, canFire);
      if (Math.abs(this.theodolite.angle - prevAngle) > 0.03 && this._aimSoundCooldown <= 0) {
        this.audio.playSound('aim');
        this._aimSoundCooldown = 0.09;
      }

      if (fired) {
        if (this.shotsRemaining !== null) {
          this.shotsRemaining = Math.max(0, this.shotsRemaining - 1);
        }
        this.audio.playSound('fire');
        this.pressure.onFire();
        const hit = this.viaduct.fire(this.theodolite, this.tension, this.obstacles);
        this.renderer.effects.emitShot(
          this.theodolite.x,
          this.theodolite.y,
          this.theodolite.angle,
          hit,
          this.viaduct.activeBeam?.x2,
          this.viaduct.activeBeam?.y2
        );
        if (hit) {
          this.audio.playSound('click');
        }
      }

      let tunedThisFrame = false;
      let wasThresholdMet = false;

      if (this.viaduct.lockedViaduct) {
        const prevFreq = this.resonance.frequency;
        const primaryBefore = this.resonance.getAllTargetStates()[0];
        wasThresholdMet = Boolean(
          primaryBefore &&
            primaryBefore.pathValid &&
            primaryBefore.resonanceStrength >= primaryBefore.activationThreshold
        );

        // Primary control: Dial drag interaction (dial center: 86, 106, radius: 60)
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        const distToDial = Math.hypot(mx - 86, my - 106);

        if (this.input.mouse.justPressed && distToDial <= 60) {
          this._isDraggingDial = true;
          this._lastDialDragY = my;
        }
        if (this._isDraggingDial) {
          if (this.input.mouse.isDown) {
            const dy = this._lastDialDragY - my;
            if (Math.abs(dy) > 0) {
              this.resonance.tuneSmooth(dy * 0.50);
              this._lastDialDragY = my;
            }
          } else {
            this._isDraggingDial = false;
          }
        }

        const stepOneHz = (dir) => {
          this.resonance.setFrequency(Math.round(this.resonance.frequency) + dir);
        };

        // Mouse wheel: precise 1 Hz adjustments per notch (snapped to integer Hz)
        const wheel = this.input.getWheelDelta();
        if (wheel !== 0) {
          stepOneHz(-Math.sign(wheel));
        }

        // Keyboard Q/E: deliberate single-press steps (5 Hz, or integer-snapped 1 Hz with Shift)
        const shift =
          this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');
        if (this.input.wasKeyJustPressed('KeyQ')) {
          if (shift) stepOneHz(-1);
          else this.resonance.tuneSmooth(-5);
        } else if (this.input.wasKeyJustPressed('KeyE')) {
          if (shift) stepOneHz(1);
          else this.resonance.tuneSmooth(5);
        }

        tunedThisFrame = this.resonance.frequency !== prevFreq;
      } else {
        this._isDraggingDial = false;
      }

      this.resonance.evaluateNetwork(
        this.currentLevel,
        Boolean(this.viaduct.lockedViaduct),
        this.tension,
        dt,
        this.obstacles
      );

      if (tunedThisFrame) {
        const primaryAfter = this.resonance.getAllTargetStates()[0];
        if (primaryAfter) {
          const isThresholdMet =
            primaryAfter.pathValid &&
            primaryAfter.resonanceStrength >= primaryAfter.activationThreshold;
          if (!wasThresholdMet && isThresholdMet) {
            this.audio.playSound('resonance');
          } else {
            this.audio.playTuningCue(primaryAfter.resonanceStrength);
          }
        }
      }

      if (this.resonance.areAllTargetsActivated() && !this._levelLegitimatelyCompleted) {
        this._levelLegitimatelyCompleted = true;
        this._unlockNextLevelOnCompletion();

        const targetStates = this.resonance.getAllTargetStates();
        const count = Math.max(1, targetStates.length);
        const avgFrequencyMatch =
          targetStates.reduce((acc, t) => acc + t.frequencyMatch, 0) / count;
        const avgSignalStrength =
          targetStates.reduce((acc, t) => acc + t.pathAttenuation, 0) / count;
        const avgMismatch =
          targetStates.reduce((acc, t) => acc + t.mismatch, 0) / count;
        const hasMechanicalChallenge = Boolean(
          (this.currentLevel.shutters?.length || 0) > 0 ||
            (this.currentLevel.gears?.length || 0) > 0 ||
            this.currentLevel.nodes?.some((n) => n.motion)
        );

        this.lastCompletionResult = this.progression.recordCompletion(this.currentLevel, {
          timeRemaining: this.timeRemaining ?? 0,
          shotsRemaining: this.shotsRemaining ?? 0,
          avgFrequencyMatch,
          avgSignalStrength,
          avgMismatch,
          peakPressure: Math.max(this.peakPressure, this.pressure.pressure),
          peakTension: Math.max(this.peakTension, this.tension.tension),
          redlineThreshold: this.pressure.config.redlineThreshold,
          hasMechanicalChallenge,
        });

        const targetNode = this.obstacles.getNode('node-1') || this.currentLevel.nodes?.[0];
        if (targetNode) {
          this.renderer.effects.emitCompletionBurst(targetNode.x, targetNode.y);
        }
        this.audio.playSound('complete');
        const isFinalLevel = this.currentLevelIndex === LEVELS.length - 1;
        this.state = isFinalLevel ? GameState.GAME_COMPLETED : GameState.LEVEL_COMPLETE;
        return;
      }

      this.renderer.effects.update(dt, this.pressure, this.obstacles, this.resonance);

      const wasWarning = this.pressure.isWarning;
      const wasVenting = this.pressure.isVenting;
      this.pressure.update(dt, Boolean(this.viaduct.activeBeam), activeVent);
      this.peakPressure = Math.max(this.peakPressure, this.pressure.pressure);
      if ((!wasVenting && this.pressure.isVenting) || (wasWarning && !this.pressure.isWarning)) {
        this.audio.playSound('vent');
      }

      const wasBlocking = this.tension.isBlocking();
      const wasSnapped = this.tension.strings.some((s) => s.isSnapped);
      this.tension.update(dt, this.pressure);
      this.peakTension = Math.max(this.peakTension, this.tension.tension);
      const nowBlocking = this.tension.isBlocking();
      const nowSnapped = this.tension.strings.some((s) => s.isSnapped);

      if (!wasBlocking && nowBlocking) {
        this.audio.playSound('vibration');
      }
      if (!wasSnapped && nowSnapped) {
        this.audio.playSound('snap');
      }

      if (this.pressure.isOverloaded) {
        this.gameOverReason = 'BOILER OVERLOAD — Pressure Exceeded Redline';
        this.audio.playSound('gameover');
        this.state = GameState.GAME_OVER;
      } else if (
        this.shotsRemaining !== null &&
        this.shotsRemaining <= 0 &&
        !this.viaduct.lockedViaduct &&
        !this.viaduct.activeBeam
      ) {
        this.gameOverReason = 'OUT OF SHOTS — No Viaduct Locked';
        this.audio.playSound('gameover');
        this.state = GameState.GAME_OVER;
      }
      return;
    }

    if (this.state === GameState.PAUSED) {
      this._isDraggingDial = false;
      if (pausePressed) {
        this.state = GameState.PLAYING;
      } else if (this.input.wasKeyJustPressed('KeyM')) {
        this.audio.playSound('click');
        this._returnToMenu();
      }
      return;
    }

    if (this.state === GameState.LEVEL_COMPLETE) {
      this.renderer.effects.updateParticles(dt);
      this.renderer.effects.updateOverlayFade(dt, true);
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.resetLevel();
        return;
      }
      if (this.input.wasKeyJustPressed('KeyM')) {
        this.audio.playSound('click');
        this._returnToMenu();
        return;
      }

      if (this._levelLegitimatelyCompleted && this.currentLevelIndex + 1 < LEVELS.length) {
        const enterPressed = this.input.wasKeyJustPressed('Enter');
        let buttonClicked = false;

        if (this.input.mouse.justPressed) {
          const mx = this.input.mouse.x;
          const my = this.input.mouse.y;
          // Dedicated NEXT LEVEL button bounds: (490..710, 398..444)
          buttonClicked = mx >= 490 && mx <= 710 && my >= 398 && my <= 444;
        }

        if (enterPressed || buttonClicked) {
          this.audio.playSound('click');
          this.nextLevel();
        }
      }
      return;
    }

    if (this.state === GameState.GAME_COMPLETED) {
      this.renderer.effects.updateParticles(dt);
      this.renderer.effects.updateOverlayFade(dt, true);
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.audio.playSound('click');
        this.resetLevel();
        return;
      }
      if (this.input.wasKeyJustPressed('KeyL')) {
        this.audio.playSound('click');
        this.selectedLevelSlot = 0;
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this.state = GameState.LEVEL_SELECT;
        return;
      }
      if (this.input.wasKeyJustPressed('KeyM') || this.input.wasKeyJustPressed('Escape')) {
        this.audio.playSound('click');
        this._returnToMenu();
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        // REPLAY button (250..450, 480..526)
        if (mx >= 250 && mx <= 450 && my >= 480 && my <= 526) {
          this.audio.playSound('click');
          this.resetLevel();
          return;
        }
        // LEVEL SELECT button (490..710, 480..526)
        if (mx >= 490 && mx <= 710 && my >= 480 && my <= 526) {
          this.audio.playSound('click');
          this.selectedLevelSlot = 0;
          this._confirmResetPending = false;
          this._resetFeedbackMessage = '';
          this.state = GameState.LEVEL_SELECT;
          return;
        }
        // MAIN MENU button (750..950, 480..526)
        if (mx >= 750 && mx <= 950 && my >= 480 && my <= 526) {
          this.audio.playSound('click');
          this._returnToMenu();
          return;
        }
      }
      return;
    }

    if (this.state === GameState.GAME_OVER) {
      if (this.input.wasKeyJustPressed('KeyR')) {
        this.audio.playSound('click');
        this.resetLevel();
        return;
      }
      if (this.input.wasKeyJustPressed('KeyM')) {
        this.audio.playSound('click');
        this._returnToMenu();
        return;
      }

      if (this.input.mouse.justPressed) {
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        // RETRY (R) button (380..580, 404..450)
        if (mx >= 380 && mx <= 580 && my >= 404 && my <= 450) {
          this.audio.playSound('click');
          this.resetLevel();
          return;
        }
        // MAIN MENU (M) button (620..820, 404..450)
        if (mx >= 620 && mx <= 820 && my >= 404 && my <= 450) {
          this.audio.playSound('click');
          this._returnToMenu();
        }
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
        levelStars: LEVELS.map((lvl) => this.progression.getLevelRecord(lvl.id).bestStars),
        totalStars: LEVELS.reduce(
          (sum, lvl) => sum + this.progression.getLevelRecord(lvl.id).bestStars,
          0
        ),
        maxStars: LEVELS.length * 3,
        confirmResetPending: this._confirmResetPending,
        resetFeedbackMessage: this._resetFeedbackMessage,
        resetFeedbackIsWarning: this._resetFeedbackIsWarning,
      },
      this.resonance,
      this.elapsedTime,
      this.obstacles,
      {
        timeRemaining: this.timeRemaining,
        shotsRemaining: this.shotsRemaining,
        maxShots: this.currentLevel.maxShots ?? null,
        gameOverReason: this.gameOverReason,
        completionResult: this.lastCompletionResult,
        achievements: this.progression.getAchievementsStatus(),
      }
    );
  }
}
