/**
 * GameEngine
 * Manages the requestAnimationFrame game loop, clamped delta time (max 0.05s),
 * game state machine, player platforming, camera tracking, workshop interactions,
 * acoustic tuning stations, progression, checkpoints, and audio/rendering coordination.
 */

import { LEVELS } from './levels.js';
import { PlayerSystem } from './systems/player.js';
import { ObstacleSystem } from './systems/obstacles.js';
import { ResonanceSystem } from './systems/resonance.js';
import { ProgressionSystem } from './systems/progression.js';
import { AudioSystem } from './systems/audio.js';
import { Renderer } from './render/renderer.js';
import { HUD_BUTTON_RECTS } from './render/hud.js';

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

const STORAGE_KEY = 'g1465_luthier_platformer_unlocked';

function hitRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class GameEngine {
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
    this.selectedLevelSlot = 0;
    this.currentLevel = LEVELS[0];

    this.player = new PlayerSystem(this.currentLevel.spawn);
    this.obstacles = new ObstacleSystem(this.currentLevel);
    this.resonance = new ResonanceSystem(this.currentLevel);
    this.progression = new ProgressionSystem();
    this.audio = new AudioSystem();
    this.renderer = new Renderer();

    this.camera = { x: 0, y: 0 };
    this.timeRemaining = this.currentLevel.timeLimit ?? 120;
    this.collectedIds = new Set();
    this.keysHeld = new Set();
    this.partsHeld = new Set();
    this.activatedCheckpoints = new Set();
    this.seenTutorials = new Set();
    this.tookDamage = false;

    this.toast = null;
    this.lastCompletionResult = null;
    this.gameOverReason = '';

    this._audioInitialized = false;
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
      // Ignore storage errors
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
    if (!this.isLevelUnlocked(index)) return false;

    this.currentLevelIndex = index;
    this.currentLevel = LEVELS[index];
    this.elapsedTime = 0;

    this.player.reset(this.currentLevel.spawn, this.currentLevel.maxHealth ?? 3);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, true, null, 0, this.obstacles);

    this.timeRemaining = this.currentLevel.timeLimit ?? 120;
    this.collectedIds = new Set();
    this.keysHeld = new Set();
    this.partsHeld = new Set();
    this.activatedCheckpoints = new Set();
    this.seenTutorials = new Set();
    this.tookDamage = false;

    this.toast = null;
    this.lastCompletionResult = null;
    this.gameOverReason = '';
    this.renderer.effects.reset();
    this._isDraggingDial = false;
    this._levelLegitimatelyCompleted = false;
    this._snapCameraToPlayer();

    this.state = GameState.PLAYING;
    return true;
  }

  nextLevel() {
    if (!this._levelLegitimatelyCompleted) return false;
    const nextIndex = this.currentLevelIndex + 1;
    if (!this.isLevelUnlocked(nextIndex)) return false;
    return this.loadLevel(nextIndex);
  }

  resetLevel() {
    this.loadLevel(this.currentLevelIndex);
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

  _returnToMenu() {
    this.currentLevelIndex = 0;
    this.currentLevel = LEVELS[0];
    this.elapsedTime = 0;
    this.player.reset(this.currentLevel.spawn, this.currentLevel.maxHealth ?? 3);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, true, null, 0, this.obstacles);
    this.renderer.effects.reset();
    this._isDraggingDial = false;
    this._confirmResetPending = false;
    this._resetFeedbackMessage = '';
    this._resetFeedbackIsWarning = false;
    this._snapCameraToPlayer();
    this.state = GameState.MENU;
  }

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

    this.player.reset(this.currentLevel.spawn, this.currentLevel.maxHealth ?? 3);
    this.obstacles.reset(this.currentLevel);
    this.resonance.reset(this.currentLevel);
    this.resonance.evaluateNetwork(this.currentLevel, true, null, 0, this.obstacles);
    this.timeRemaining = this.currentLevel.timeLimit ?? 120;
    this.collectedIds.clear();
    this.keysHeld.clear();
    this.partsHeld.clear();
    this.activatedCheckpoints.clear();
    this.gameOverReason = '';
    this.renderer.effects.reset();
    this._snapCameraToPlayer();

    if (allCleared) {
      this._resetFeedbackMessage = 'All saved progress cleared.';
      this._resetFeedbackIsWarning = false;
    } else {
      this._resetFeedbackMessage = 'Session reset, but storage failed — progress may return on refresh.';
      this._resetFeedbackIsWarning = true;
    }
  }

  _snapCameraToPlayer() {
    const maxCamX = Math.max(0, (this.currentLevel.worldWidth ?? 1200) - 1200);
    const targetX = this.player.x + this.player.width / 2 - 460;
    this.camera.x = Math.max(0, Math.min(maxCamX, targetX));
    this.camera.y = 0;
  }

  _showToast(text, color = '#5eead4', duration = 2.0) {
    this.toast = { text, color, timer: duration };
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

    if (this.state === GameState.MENU) {
      this._updateMenu();
      return;
    }

    if (this.state === GameState.ACHIEVEMENTS) {
      if (this.input.wasKeyJustPressed('Escape') || this.input.wasKeyJustPressed('KeyB')) {
        this.audio.playSound('click');
        this._returnToMenu();
        return;
      }
      if (this.input.mouse.justPressed) {
        const { x: mx, y: my } = this.input.mouse;
        if (mx >= 510 && mx <= 690 && my >= 560 && my <= 602) {
          this.audio.playSound('click');
          this._returnToMenu();
        }
      }
      return;
    }

    if (this.state === GameState.LEVEL_SELECT) {
      this._updateLevelSelect();
      return;
    }

    if (this.state === GameState.PAUSED) {
      this._updatePaused();
      return;
    }

    if (this.state === GameState.LEVEL_COMPLETE) {
      this._updateLevelComplete(dt);
      return;
    }

    if (this.state === GameState.GAME_COMPLETED) {
      this._updateGameCompleted(dt);
      return;
    }

    if (this.state === GameState.GAME_OVER) {
      this._updateGameOver();
      return;
    }

    if (this.state === GameState.PLAYING) {
      this._updatePlaying(dt);
    }
  }

  _updateMenu() {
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
      const { x: mx, y: my } = this.input.mouse;
      if (mx >= 490 && mx <= 710 && my >= 342 && my <= 388) {
        this.audio.playSound('click');
        this.startNewGame();
        return;
      }
      if (mx >= 490 && mx <= 710 && my >= 404 && my <= 450) {
        this.audio.playSound('click');
        this.selectedLevelSlot = 0;
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this.state = GameState.LEVEL_SELECT;
        return;
      }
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
  }

  _updateLevelSelect() {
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
        const { x: mx, y: my } = this.input.mouse;
        if (mx >= 390 && mx <= 580 && my >= 385 && my <= 431) {
          this.audio.playSound('click');
          this.resetAllProgress();
          return;
        }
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
      const { x: mx, y: my } = this.input.mouse;
      if (mx >= 360 && mx <= 540 && my >= 539 && my <= 581) {
        this.audio.playSound('click');
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this._returnToMenu();
        return;
      }
      if (mx >= 620 && mx <= 840 && my >= 539 && my <= 581) {
        this.audio.playSound('click');
        this._confirmResetPending = true;
        this._resetFeedbackMessage = '';
        return;
      }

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
  }

  _updatePaused() {
    this._isDraggingDial = false;
    if (this.input.wasKeyJustPressed('KeyP') || this.input.wasKeyJustPressed('Escape')) {
      this.audio.playSound('click');
      this.state = GameState.PLAYING;
      return;
    }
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
      const { x: mx, y: my } = this.input.mouse;
      if (mx >= 490 && mx <= 710) {
        if (my >= 260 && my <= 304) {
          this.audio.playSound('click');
          this.state = GameState.PLAYING;
        } else if (my >= 318 && my <= 362) {
          this.audio.playSound('click');
          this.resetLevel();
        } else if (my >= 376 && my <= 420) {
          this.audio.toggleMute();
          this.audio.playSound('click');
        } else if (my >= 434 && my <= 478) {
          this.audio.playSound('click');
          this._returnToMenu();
        }
      }
    }
  }

  _updateLevelComplete(dt) {
    this.renderer.effects.updateParticles(dt);
    this.renderer.effects.updateOverlayFade(dt, true);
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
    if (this._levelLegitimatelyCompleted && this.currentLevelIndex + 1 < LEVELS.length) {
      const enterPressed = this.input.wasKeyJustPressed('Enter');
      let buttonClicked = false;
      if (this.input.mouse.justPressed) {
        const { x: mx, y: my } = this.input.mouse;
        buttonClicked = mx >= 490 && mx <= 710 && my >= 398 && my <= 444;
      }
      if (enterPressed || buttonClicked) {
        this.audio.playSound('click');
        this.nextLevel();
      }
    }
  }

  _updateGameCompleted(dt) {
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
      const { x: mx, y: my } = this.input.mouse;
      if (mx >= 250 && mx <= 450 && my >= 480 && my <= 526) {
        this.audio.playSound('click');
        this.resetLevel();
      } else if (mx >= 490 && mx <= 710 && my >= 480 && my <= 526) {
        this.audio.playSound('click');
        this.selectedLevelSlot = 0;
        this._confirmResetPending = false;
        this._resetFeedbackMessage = '';
        this.state = GameState.LEVEL_SELECT;
      } else if (mx >= 750 && mx <= 950 && my >= 480 && my <= 526) {
        this.audio.playSound('click');
        this._returnToMenu();
      }
    }
  }

  _updateGameOver() {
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
      const { x: mx, y: my } = this.input.mouse;
      if (mx >= 380 && mx <= 580 && my >= 404 && my <= 450) {
        this.audio.playSound('click');
        this.resetLevel();
      } else if (mx >= 620 && mx <= 820 && my >= 404 && my <= 450) {
        this.audio.playSound('click');
        this._returnToMenu();
      }
    }
  }

  _updatePlaying(dt) {
    // HUD top-right Pause & Mute clicks
    if (this.input.mouse.justPressed) {
      const { x: mx, y: my } = this.input.mouse;
      if (hitRect(mx, my, HUD_BUTTON_RECTS.mute)) {
        this.audio.toggleMute();
        this.audio.playSound('click');
        return;
      }
      if (hitRect(mx, my, HUD_BUTTON_RECTS.pause)) {
        this.audio.playSound('click');
        this.state = GameState.PAUSED;
        return;
      }
    }

    const activeStation = this.resonance.getActiveStation();
    if (this.input.wasKeyJustPressed('KeyP') || (!activeStation && this.input.wasKeyJustPressed('Escape'))) {
      this.state = GameState.PAUSED;
      return;
    }

    // Active Tuning Station input handling
    if (activeStation) {
      if (
        this.input.wasKeyJustPressed('Escape') ||
        this.input.wasKeyJustPressed('Space') ||
        (this.input.mouse.justPressed && hitRect(this.input.mouse.x, this.input.mouse.y, HUD_BUTTON_RECTS.tunerClose))
      ) {
        this.audio.playSound('click');
        this.resonance.closeStation();
        this._isDraggingDial = false;
        return;
      }

      const prevFreq = this.resonance.frequency;
      const mx = this.input.mouse.x;
      const my = this.input.mouse.y;
      const dial = HUD_BUTTON_RECTS.tunerDialCenter;
      if (this.input.mouse.justPressed && Math.hypot(mx - dial.x, my - dial.y) <= dial.r + 12) {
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

      const wheel = this.input.getWheelDelta();
      if (wheel !== 0) {
        stepOneHz(-Math.sign(wheel));
      }

      const shift = this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');
      if (this.input.wasKeyJustPressed('KeyQ')) {
        if (shift) stepOneHz(-1);
        else this.resonance.tuneSmooth(-5);
      } else if (this.input.wasKeyJustPressed('KeyE')) {
        if (shift) stepOneHz(1);
        else this.resonance.tuneSmooth(5);
      }

      if (this.resonance.frequency !== prevFreq) {
        const tState = this.resonance.getTargetState(activeStation.linkedMechanismId);
        this.audio.playTuningCue(tState ? tState.resonanceStrength : 0);
      }

      // Close tuning station automatically if player walks away
      const pcx = this.player.x + this.player.width / 2;
      const pcy = this.player.y + this.player.height / 2;
      const scx = activeStation.x + activeStation.width / 2;
      const scy = activeStation.y + activeStation.height / 2;
      if (Math.hypot(pcx - scx, pcy - scy) > 95) {
        this.resonance.closeStation();
        this._isDraggingDial = false;
      }
    } else {
      this._isDraggingDial = false;
    }

    // World timers
    this.elapsedTime += dt;
    if (this.toast && this.toast.timer > 0) {
      this.toast.timer = Math.max(0, this.toast.timer - dt);
    }

    if (this.timeRemaining !== null) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.gameOverReason = 'TIME EXPIRED — Clockwork Cycle Ended';
        this.audio.playSound('gameover');
        this.state = GameState.GAME_OVER;
        return;
      }
    }

    // Track mechanism activations before evaluating acoustic network
    const prevActivated = new Set(this.resonance.activatedMechanisms);
    const prevDoorsOpen = new Set(this.obstacles.doors.filter((d) => d.isOpen).map((d) => d.id));

    // Update obstacles first so moving platforms calculate frame dx/dy
    this.obstacles.update(dt, this.resonance.activatedMechanisms);

    // Evaluate acoustic wave routing & tuning lock progress
    this.resonance.evaluateNetwork(this.currentLevel, true, null, dt, this.obstacles);

    // Play feedback if a mechanism newly latched active
    for (const id of this.resonance.activatedMechanisms) {
      if (!prevActivated.has(id)) {
        this.audio.playSound('resonance');
        this.audio.playSound('mechanism');
        const node = this.obstacles.getNode(id);
        if (node) this.renderer.effects.emitBurst(node.x, node.y, '#5eead4', 18, 100);
        this._showToast('Mechanism Synchronized!', '#5eead4', 2.4);
      }
    }

    // Sync doors with newly activated mechanisms & notify
    this.obstacles.update(0, this.resonance.activatedMechanisms);
    for (const d of this.obstacles.doors) {
      if (d.isOpen && !prevDoorsOpen.has(d.id)) {
        this.audio.playSound('door');
        this.renderer.effects.emitBurst(d.x + d.width / 2, d.y + d.height / 2, '#fde047', 12, 75);
      }
    }

    // Steam trap audio cues when erupting near camera
    for (const st of this.obstacles.steamTraps) {
      if (st.justActivated && Math.abs(st.x - (this.camera.x + 600)) < 750) {
        this.audio.playSound('steam');
      }
    }

    // Update player physics & solid collisions (prevent Space jump while closing/using tuner)
    const colliders = this.obstacles.getSolidColliders();
    const prevY = this.player.y;
    const prevHealth = this.player.health;
    this.player.update(
      dt,
      {
        moveAxis: this.input.getHorizontalAxis(),
        jumpPressed: !activeStation && this.input.wasJumpJustPressed(),
        canControl: true,
      },
      colliders,
      { width: this.currentLevel.worldWidth, height: this.currentLevel.worldHeight }
    );

    if (this.player.justJumped) {
      this.audio.playSound('jump');
      this.renderer.effects.emitDust(this.player.x + this.player.width / 2, this.player.y + this.player.height, 5);
    }
    if (this.player.justLanded) {
      this.audio.playSound('land');
      this.renderer.effects.emitDust(this.player.x + this.player.width / 2, this.player.y + this.player.height, 4);
    }
    if (this.player.justDamaged) {
      this.tookDamage = true;
      this.audio.playSound('damage');
      this.renderer.effects.triggerShake(6, 0.2);
      if (prevY <= this.currentLevel.worldHeight) {
        this.renderer.effects.emitBurst(this.player.x + 15, this.player.y + 20, '#ef4444', 12, 95);
      }
      if (this.player.health < prevHealth && this.player.health > 0) {
        this._showToast('Damaged! Watch the hazards', '#fca5a5', 1.6);
      }
    }

    // Hazard contact check
    const haz = this.obstacles.checkPlayerHazard(this.player.x, this.player.y, this.player.width, this.player.height);
    if (haz) {
      const knockDir = this.player.x + this.player.width / 2 < haz.cx ? -220 : 220;
      if (this.player.applyDamage(1, false, knockDir)) {
        this.tookDamage = true;
        this.audio.playSound('damage');
        this.renderer.effects.triggerShake(6, 0.22);
        this.renderer.effects.emitBurst(this.player.x + 15, this.player.y + 20, '#ef4444', 14, 100);
        this._showToast(haz.kind === 'gear' ? 'Hit Spinning Gear!' : 'Scalded by Steam Vent!', '#fca5a5', 1.6);
      }
    }

    if (this.player.isDead || this.player.health <= 0) {
      this.gameOverReason = 'WORKSHOP FAILURE — Engineer Out of Health';
      this.audio.playSound('gameover');
      this.state = GameState.GAME_OVER;
      return;
    }

    // Collectibles, checkpoints, auto-key doors, and E/tap interactions
    this._checkCollectibles();
    this._checkCheckpoints();
    this._checkAutoKeyDoors();

    const interactPressed = !activeStation && this.input.wasInteractJustPressed();
    const tap = this.input.touchState.tap;
    if (interactPressed || tap) {
      this._tryWorldInteract(tap ? { x: tap.x + this.camera.x, y: tap.y + this.camera.y } : null);
    }

    // Exit Gate completion check
    if (this._checkExitReached()) {
      this._completeCurrentLevel();
      return;
    }

    // Smooth camera tracking
    const maxCamX = Math.max(0, (this.currentLevel.worldWidth ?? 1200) - 1200);
    const desiredCamX = Math.max(0, Math.min(maxCamX, this.player.x + this.player.width / 2 - 460));
    const lerp = 1 - Math.exp(-9 * dt);
    this.camera.x += (desiredCamX - this.camera.x) * lerp;

    this.renderer.effects.update(dt, this.obstacles, this.resonance);
  }

  _checkCollectibles() {
    const px = this.player.x;
    const py = this.player.y;
    const pw = this.player.width;
    const ph = this.player.height;

    for (const c of this.currentLevel.collectibles || []) {
      if (this.collectedIds.has(c.id)) continue;
      if (Math.abs(px + pw / 2 - c.x) <= 26 && Math.abs(py + ph / 2 - c.y) <= 30) {
        this.collectedIds.add(c.id);
        this.audio.playSound('collect');
        if (c.kind === 'key' && c.keyId) {
          this.keysHeld.add(c.keyId);
          this.renderer.effects.emitBurst(c.x, c.y, '#fde047', 14, 85);
          this._showToast(`Collected ${c.label || 'Workshop Key'}!`, '#fde047', 2.2);
        } else if (c.kind === 'part' && c.partId) {
          this.partsHeld.add(c.partId);
          this.renderer.effects.emitBurst(c.x, c.y, '#fb923c', 14, 85);
          this._showToast(`Collected ${c.label || 'String Coil'}!`, '#fb923c', 2.2);
        } else if (c.kind === 'secret') {
          this.renderer.effects.emitBurst(c.x, c.y, '#f472b6', 16, 95);
          this._showToast(`Hidden Relic: ${c.label || 'Workshop Relic'}!`, '#f472b6', 2.4);
        } else {
          this.renderer.effects.emitBurst(c.x, c.y, '#5eead4', 10, 70);
        }
      }
    }
  }

  _checkCheckpoints() {
    const pcx = this.player.x + this.player.width / 2;
    const pcy = this.player.y + this.player.height / 2;
    for (const cp of this.currentLevel.checkpoints || []) {
      if (this.activatedCheckpoints.has(cp.id)) continue;
      if (Math.hypot(pcx - cp.x, pcy - (cp.y + 26)) <= 48) {
        this.activatedCheckpoints.add(cp.id);
        this.player.setCheckpoint(cp.respawnX, cp.respawnY);
        this.audio.playSound('checkpoint');
        this.renderer.effects.emitBurst(cp.x, cp.y, '#5eead4', 14, 80);
        this._showToast('Checkpoint Activated', '#5eead4', 1.8);
      }
    }
  }

  _checkAutoKeyDoors() {
    const pcx = this.player.x + this.player.width / 2;
    const pcy = this.player.y + this.player.height / 2;
    for (const d of this.obstacles.doors) {
      if (d.isOpen || !d.requiresKeyId) continue;
      if (d.requiresMechanismId && !this.resonance.activatedMechanisms.has(d.requiresMechanismId)) continue;
      if (this.keysHeld.has(d.requiresKeyId)) {
        const distX = Math.max(0, d.x - (pcx + 15), pcx - 15 - (d.x + d.width));
        const distY = Math.max(0, d.y - (pcy + 23), pcy - 23 - (d.y + d.height));
        if (Math.hypot(distX, distY) <= 22) {
          d.isOpen = true;
          this.audio.playSound('door');
          this.renderer.effects.emitBurst(d.x + d.width / 2, d.y + d.height / 2, '#fde047', 14, 85);
          this._showToast('Door Unlocked!', '#fde047', 2.0);
        }
      }
    }
  }

  _tryWorldInteract(tapWorldPos = null) {
    const pcx = this.player.x + this.player.width / 2;
    const pcy = this.player.y + this.player.height / 2;
    const nearTap = (wx, wy, maxTap = 62) =>
      !tapWorldPos || Math.hypot(tapWorldPos.x - wx, tapWorldPos.y - wy) <= maxTap;

    // 1. Broken acoustic strings nearby
    for (const str of this.resonance.strings) {
      if (!str.isBroken) continue;
      const mx = (str.x1 + str.x2) / 2;
      const my = (str.y1 + str.y2) / 2;
      const dist = pointToSegmentDist(pcx, pcy, str.x1, str.y1, str.x2, str.y2);
      if (dist <= 90 && (nearTap(mx, my, 75) || nearTap(str.x1, str.y1, 65))) {
        if (!str.requiresPartId || this.partsHeld.has(str.requiresPartId)) {
          this.resonance.repairString(str.id);
          this.audio.playSound('interact');
          this.renderer.effects.emitBurst(mx, my, '#5eead4', 16, 90);
          this._showToast('Acoustic String Repaired!', '#5eead4', 2.2);
          return true;
        }
        this.audio.playSound('click');
        this._showToast('Requires String Coil to Repair!', '#fca5a5', 2.0);
        return false;
      }
    }

    // 2. Mechanical valves / switches
    for (const item of this.currentLevel.interactables || []) {
      const ix = item.x + item.width / 2;
      const iy = item.y + item.height / 2;
      if (Math.hypot(pcx - ix, pcy - iy) <= 72 && nearTap(ix, iy)) {
        if (!this.resonance.activatedMechanisms.has(item.activatesMechanismId)) {
          this.resonance.activatedMechanisms.add(item.activatesMechanismId);
          this.audio.playSound('mechanism');
          this.audio.playSound('vent');
          this.renderer.effects.emitBurst(ix, iy, '#5eead4', 14, 85);
          this._showToast(`${item.label} Activated!`, '#5eead4', 2.2);
          return true;
        }
      }
    }

    // 3. Interactive Tuning Stations
    for (const st of this.resonance.stations) {
      const sx = st.x + st.width / 2;
      const sy = st.y + st.height / 2;
      if (Math.hypot(pcx - sx, pcy - sy) <= 72 && nearTap(sx, sy)) {
        this.resonance.openStation(st.id);
        this.audio.playSound('interact');
        return true;
      }
    }

    // 4. Key doors feedback if player interacts without key
    for (const d of this.obstacles.doors) {
      if (d.isOpen) continue;
      const dx = d.x + d.width / 2;
      const dy = d.y + d.height / 2;
      if (Math.hypot(pcx - dx, pcy - dy) <= 68 && nearTap(dx, dy, 80)) {
        if (d.requiresKeyId && !this.keysHeld.has(d.requiresKeyId)) {
          this._showToast('Door Locked — Find the Key!', '#fde047', 1.8);
        } else if (d.requiresMechanismId && !this.resonance.activatedMechanisms.has(d.requiresMechanismId)) {
          this._showToast('Door Locked — Tune Harmonic Station!', '#38bdf8', 1.8);
        }
        return false;
      }
    }
    return false;
  }

  _getNearbyPrompt() {
    if (this.resonance.getActiveStation()) return null;
    const pcx = this.player.x + this.player.width / 2;
    const pcy = this.player.y + this.player.height / 2;

    for (const str of this.resonance.strings) {
      if (!str.isBroken) continue;
      if (pointToSegmentDist(pcx, pcy, str.x1, str.y1, str.x2, str.y2) <= 90) {
        const hasPart = !str.requiresPartId || this.partsHeld.has(str.requiresPartId);
        return {
          x: (str.x1 + str.x2) / 2,
          y: Math.min((str.y1 + str.y2) / 2, pcy - 34),
          text: hasPart ? 'E / Tap: Repair Broken String' : 'Need Brass String Coil',
          color: hasPart ? '#5eead4' : '#fca5a5',
        };
      }
    }

    for (const item of this.currentLevel.interactables || []) {
      if (this.resonance.activatedMechanisms.has(item.activatesMechanismId)) continue;
      const ix = item.x + item.width / 2;
      const iy = item.y + item.height / 2;
      if (Math.hypot(pcx - ix, pcy - iy) <= 72) {
        return { x: ix, y: item.y - 10, text: `E / Tap: Turn ${item.label}`, color: '#fde047' };
      }
    }

    for (const st of this.resonance.stations) {
      const sx = st.x + st.width / 2;
      const sy = st.y + st.height / 2;
      if (Math.hypot(pcx - sx, pcy - sy) <= 72) {
        const t = this.resonance.getTargetState(st.linkedMechanismId);
        return {
          x: sx,
          y: st.y - 14,
          text: t?.isActivated ? `${st.label} (Synced)` : `E / Tap: Tune ${st.label}`,
          color: t?.isActivated ? '#5eead4' : '#fde047',
        };
      }
    }

    for (const d of this.obstacles.doors) {
      if (d.isOpen) continue;
      const dx = d.x + d.width / 2;
      const dy = d.y + d.height / 2;
      if (Math.hypot(pcx - dx, pcy - dy) <= 68) {
        const msg = d.requiresMechanismId && !this.resonance.activatedMechanisms.has(d.requiresMechanismId)
          ? 'Locked: Sync Tuning Station'
          : d.requiresKeyId && !this.keysHeld.has(d.requiresKeyId)
            ? 'Locked: Find Workshop Key'
            : 'Approach to Unlock';
        return { x: dx, y: d.y - 10, text: msg, color: '#fde047' };
      }
    }
    return null;
  }

  _getActiveTutorialHint() {
    const pcx = this.player.x + this.player.width / 2;
    const pcy = this.player.y + this.player.height / 2;
    for (const tut of this.currentLevel.tutorials || []) {
      if (pcx >= tut.x && pcx <= tut.x + tut.w && pcy >= tut.y && pcy <= tut.y + tut.h) {
        return { x: pcx, y: this.player.y - 12, text: tut.text };
      }
    }
    return null;
  }

  _checkExitReached() {
    const exit = this.currentLevel.exit;
    if (!exit) return false;
    const exitLocked = this.obstacles.doors.some((d) => d.isExitDoor && !d.isOpen);
    if (exitLocked) return false;
    return (
      this.player.x < exit.x + exit.width &&
      this.player.x + this.player.width > exit.x &&
      this.player.y < exit.y + exit.height &&
      this.player.y + this.player.height > exit.y
    );
  }

  _completeCurrentLevel() {
    if (this._levelLegitimatelyCompleted) return;
    this._levelLegitimatelyCompleted = true;
    this.resonance.closeStation();
    this._unlockNextLevelOnCompletion();

    const collectibles = this.currentLevel.collectibles || [];
    const totalNotes = collectibles.filter((c) => c.kind === 'note').length;
    const totalSecrets = collectibles.filter((c) => c.kind === 'secret').length;
    const notesCollected = collectibles.filter((c) => c.kind === 'note' && this.collectedIds.has(c.id)).length;
    const secretsCollected = collectibles.filter((c) => c.kind === 'secret' && this.collectedIds.has(c.id)).length;

    const targetStates = this.resonance.getAllTargetStates();
    const avgFrequencyMatch = targetStates.length > 0
      ? targetStates.reduce((acc, t) => acc + t.frequencyMatch, 0) / targetStates.length
      : 1;
    const avgMismatch = targetStates.length > 0
      ? targetStates.reduce((acc, t) => acc + t.mismatch, 0) / targetStates.length
      : 99;

    const hasMechanicalChallenge = Boolean(
      (this.currentLevel.shutters?.length || 0) > 0 ||
      (this.currentLevel.gears?.length || 0) > 0 ||
      (this.currentLevel.steamTraps?.length || 0) > 0 ||
      this.currentLevel.platforms?.some((p) => p.kind === 'moving')
    );

    this.lastCompletionResult = this.progression.recordCompletion(this.currentLevel, {
      timeRemaining: this.timeRemaining ?? 0,
      notesCollected,
      totalNotes,
      secretsCollected,
      totalSecrets,
      mechanismsActivated: this.resonance.activatedMechanisms.size,
      healthRemaining: this.player.health,
      avgFrequencyMatch,
      avgMismatch,
      noDamage: !this.tookDamage && this.player.health === this.player.maxHealth,
      hasMechanicalChallenge,
    });

    const ex = this.currentLevel.exit;
    if (ex) {
      this.renderer.effects.emitCompletionBurst(ex.x + ex.width / 2, ex.y + ex.height / 2);
    }
    this.audio.playSound('complete');
    const isFinalLevel = this.currentLevelIndex === LEVELS.length - 1;
    this.state = isFinalLevel ? GameState.GAME_COMPLETED : GameState.LEVEL_COMPLETE;
  }

  render() {
    const collectibles = this.currentLevel.collectibles || [];
    const totalNotes = collectibles.filter((c) => c.kind === 'note').length;
    const totalSecrets = collectibles.filter((c) => c.kind === 'secret').length;
    const notesCollected = collectibles.filter((c) => c.kind === 'note' && this.collectedIds.has(c.id)).length;
    const secretsCollected = collectibles.filter((c) => c.kind === 'secret' && this.collectedIds.has(c.id)).length;
    const hasNextLevel = this.currentLevelIndex + 1 < LEVELS.length;

    this.renderer.render(this.ctx, this.canvas, {
      state: this.state,
      level: this.currentLevel,
      player: this.player,
      obstacles: this.obstacles,
      resonance: this.resonance,
      camera: this.camera,
      elapsedTime: this.elapsedTime,
      collectedIds: this.collectedIds,
      activatedCheckpoints: this.activatedCheckpoints,
      nearbyPrompt: this.state === GameState.PLAYING ? this._getNearbyPrompt() : null,
      tutorialHint: this.state === GameState.PLAYING ? this._getActiveTutorialHint() : null,
      playerHasKeyFn: (keyId) => this.keysHeld.has(keyId),
      playerHasPartFn: (partId) => this.partsHeld.has(partId),
      hasNextLevel,
      levelSelectInfo: {
        unlockedLevelIndex: this.unlockedLevelIndex,
        selectedLevelSlot: this.selectedLevelSlot,
        availableLevels: LEVELS.length,
        levelStars: LEVELS.map((lvl) => this.progression.getLevelRecord(lvl.id).bestStars),
        totalStars: LEVELS.reduce((sum, lvl) => sum + this.progression.getLevelRecord(lvl.id).bestStars, 0),
        maxStars: LEVELS.length * 3,
        confirmResetPending: this._confirmResetPending,
        resetFeedbackMessage: this._resetFeedbackMessage,
        resetFeedbackIsWarning: this._resetFeedbackIsWarning,
      },
      hudData: {
        level: this.currentLevel,
        player: this.player,
        resonance: this.resonance,
        timeRemaining: this.timeRemaining,
        notesCollected,
        totalNotes,
        secretsCollected,
        totalSecrets,
        keysCount: this.keysHeld.size,
        partsCount: this.partsHeld.size,
        checkpointsActivated: this.activatedCheckpoints.size,
        totalCheckpoints: (this.currentLevel.checkpoints || []).length,
        muted: this.audio.muted,
        toast: this.toast,
        isTouchActive: this.input.isTouchActive,
      },
      resourceInfo: {
        gameOverReason: this.gameOverReason,
        completionResult: this.lastCompletionResult,
        achievements: this.progression.getAchievementsStatus(),
      },
    });
  }
}
