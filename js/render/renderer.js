/**
 * Renderer
 * Coordinates workshop rendering, particles, HUD, and full-screen overlays
 * (Main Menu, Level Select + Two-Step Reset Confirmation, Achievements,
 * Pause Menu, Level Complete, Game Completed, Game Over) using Canvas graphics.
 */

import { WorkshopRenderer } from './workshop.js';
import { HudRenderer, drawVectorStar } from './hud.js';
import { EffectsSystem } from './effects.js';

export class Renderer {
  constructor() {
    this.workshopRenderer = new WorkshopRenderer();
    this.hudRenderer = new HudRenderer();
    this.effects = new EffectsSystem();
  }

  render(ctx, canvas, view) {
    const {
      state,
      level,
      player,
      obstacles,
      resonance,
      camera,
      elapsedTime,
      hasNextLevel,
      levelSelectInfo,
      hudData,
      resourceInfo,
    } = view;

    const shake = state === 'PLAYING' ? this.effects.getShakeOffset() : { x: 0, y: 0 };

    ctx.save();
    ctx.translate(shake.x, shake.y);
    this.workshopRenderer.render(ctx, level, view);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    this.effects.render(ctx);
    ctx.restore();
    ctx.restore();

    if (state === 'PLAYING' || state === 'PAUSED') {
      this.hudRenderer.render(ctx, canvas.width, hudData);
    }

    this._drawOverlay(
      ctx,
      canvas.width,
      canvas.height,
      state,
      level,
      hasNextLevel,
      levelSelectInfo,
      resourceInfo,
      hudData?.muted
    );
  }

  _drawOverlay(ctx, w, h, state, level, hasNextLevel, levelSelectInfo, resourceInfo, muted) {
    if (state === 'MENU') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.8)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 38px "Segoe UI", sans-serif';
      ctx.fillText('G1465 – LUTHIER THEODOLITE', w / 2, 215);
      ctx.fillStyle = '#c89d66';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText('Steampunk Acoustic Adventure Platformer', w / 2, 250);
      ctx.fillStyle = '#9c8a78';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Explore the ancient workshop, repair strings, tune harmonics, and restore the machine.', w / 2, 282);

      const drawMenuBtn = (x, y, bw, bh, label, border) => {
        ctx.fillStyle = '#2d2219';
        ctx.strokeStyle = border;
        ctx.lineWidth = 2.5;
        ctx.fillRect(x, y, bw, bh);
        ctx.strokeRect(x, y, bw, bh);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 16px "Segoe UI", sans-serif';
        ctx.fillText(label, x + bw / 2, y + 29);
      };

      drawMenuBtn(490, 342, 220, 46, 'PLAY GAME (ENTER)', '#fde047');
      drawMenuBtn(490, 404, 220, 46, 'LEVEL SELECT (L)', '#d4a259');
      drawMenuBtn(490, 466, 220, 46, 'ACHIEVEMENTS (A)', '#8c6239');
      return;
    }

    if (state === 'LEVEL_SELECT' && levelSelectInfo) {
      this._drawLevelSelect(ctx, w, h, levelSelectInfo);
      return;
    }

    if (state === 'ACHIEVEMENTS' && resourceInfo?.achievements) {
      this._drawAchievements(ctx, w, h, resourceInfo.achievements);
      return;
    }

    if (state === 'PAUSED') {
      ctx.fillStyle = 'rgba(10, 7, 5, 0.72)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#211812';
      ctx.strokeStyle = '#d4a259';
      ctx.lineWidth = 2.5;
      ctx.fillRect(420, 175, 360, 340);
      ctx.strokeRect(420, 175, 360, 340);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillText('WORKSHOP PAUSED', w / 2, 225);

      const drawBtn = (y, label, border) => {
        ctx.fillStyle = '#2d2219';
        ctx.strokeStyle = border;
        ctx.lineWidth = 2;
        ctx.fillRect(490, y, 220, 44);
        ctx.strokeRect(490, y, 220, 44);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 15px "Segoe UI", sans-serif';
        ctx.fillText(label, w / 2, y + 28);
      };

      drawBtn(260, 'RESUME (P / ESC)', '#5eead4');
      drawBtn(318, 'RESTART BENCH (R)', '#fde047');
      drawBtn(376, `AUDIO: ${muted ? 'MUTED' : 'ON'}`, muted ? '#ef4444' : '#d4a259');
      drawBtn(434, 'MAIN MENU (M)', '#8c6239');
      return;
    }

    if (state === 'LEVEL_COMPLETE') {
      ctx.save();
      const rawFade = Number(this.effects.overlayFade);
      ctx.globalAlpha = Number.isFinite(rawFade) ? Math.max(0.25, Math.min(1, rawFade)) : 1;
      ctx.fillStyle = 'rgba(12, 9, 6, 0.82)';
      ctx.fillRect(0, 0, w, h);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 30px "Segoe UI", sans-serif';
      ctx.fillText(`${level.name.toUpperCase()} — CLEARED!`, w / 2, 185);

      const res = resourceInfo?.completionResult;
      if (res) {
        for (let s = 0; s < 3; s++) {
          drawVectorStar(ctx, w / 2 + (s - 1) * 42, 238, 15, s < res.stars);
        }

        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 20px "Segoe UI", sans-serif';
        ctx.fillText(`SCORE: ${res.score}   (BEST: ${res.bestScore})`, w / 2, 286);

        ctx.fillStyle = '#5eead4';
        ctx.font = '14px "Segoe UI", sans-serif';
        ctx.fillText(
          `Notes: ${res.notesCollected}/${res.totalNotes}   |   Hidden Relics: ${res.secretsCollected}/${res.totalSecrets}`,
          w / 2,
          316
        );

        if (res.newlyUnlockedAchievements.length > 0) {
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 14px "Segoe UI", sans-serif';
          const names = res.newlyUnlockedAchievements.map((a) => a.title).join('  -  ');
          ctx.fillText(`ACHIEVEMENT UNLOCKED: ${names}`, w / 2, 348);
        }
      }

      if (hasNextLevel) {
        ctx.fillStyle = '#2d2219';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.fillRect(490, 398, 220, 46);
        ctx.strokeRect(490, 398, 220, 46);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 17px "Segoe UI", sans-serif';
        ctx.fillText('NEXT BENCH (ENTER)', w / 2, 427);
      }

      ctx.fillStyle = '#c89d66';
      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.fillText('Press R to Replay   |   M for Main Menu', w / 2, 476);
      ctx.restore();
      return;
    }

    if (state === 'GAME_COMPLETED') {
      this._drawGameCompleted(ctx, w, h, levelSelectInfo, resourceInfo);
      return;
    }

    if (state === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(20, 6, 6, 0.82)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText('WORKSHOP FAILURE — GAME OVER', w / 2, h / 2 - 30);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText(resourceInfo?.gameOverReason || 'Engineer incapacitated.', w / 2, h / 2 + 8);

      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.fillRect(380, 404, 200, 46);
      ctx.strokeRect(380, 404, 200, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('RETRY (R)', 480, 433);

      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#c89d66';
      ctx.lineWidth = 2;
      ctx.fillRect(620, 404, 200, 46);
      ctx.strokeRect(620, 404, 200, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('MAIN MENU (M)', 720, 433);
    }
  }

  _drawLevelSelect(ctx, w, h, info) {
    ctx.fillStyle = 'rgba(12, 9, 6, 0.9)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 32px "Segoe UI", sans-serif';
    ctx.fillText('SELECT WORKSHOP BENCH', w / 2, 115);

    ctx.fillStyle = '#c89d66';
    ctx.font = '15px "Segoe UI", sans-serif';
    ctx.fillText('Click/Tap an unlocked bench or use WASD / Arrows + ENTER', w / 2, 150);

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

      const isUnlocked = i <= info.unlockedLevelIndex && i < info.availableLevels;
      const isSelected = i === info.selectedLevelSlot;

      ctx.fillStyle = isUnlocked ? '#2d2219' : '#18130f';
      ctx.fillRect(x, y, cardW, cardH);

      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = isSelected ? '#fde047' : isUnlocked ? '#d4a259' : '#4a3828';
      ctx.strokeRect(x, y, cardW, cardH);

      ctx.fillStyle = isUnlocked ? '#e8dcc4' : '#6b5a4a';
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillText(`${i + 1}`, x + cardW / 2, y + 44);

      if (isUnlocked) {
        const stars = info.levelStars?.[i] ?? 0;
        for (let s = 0; s < 3; s++) {
          drawVectorStar(ctx, x + cardW / 2 + (s - 1) * 20, y + 68, 7.5, s < stars);
        }
      }

      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillStyle = isUnlocked ? '#5eead4' : '#7c6652';
      ctx.fillText(isUnlocked ? 'UNLOCKED' : 'LOCKED', x + cardW / 2, y + 96);
    }

    if (info.resetFeedbackMessage) {
      ctx.fillStyle = info.resetFeedbackIsWarning ? '#ef4444' : '#5eead4';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText(info.resetFeedbackMessage, w / 2, 502);
    }

    ctx.fillStyle = '#2d2219';
    ctx.strokeStyle = '#c89d66';
    ctx.lineWidth = 2;
    ctx.fillRect(360, 539, 180, 42);
    ctx.strokeRect(360, 539, 180, 42);
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('BACK (ESC)', 450, 566);

    ctx.fillStyle = '#2d1c19';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.fillRect(620, 539, 220, 42);
    ctx.strokeRect(620, 539, 220, 42);
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('RESET PROGRESS', 730, 566);

    if (info.confirmResetPending) {
      ctx.fillStyle = 'rgba(10, 7, 5, 0.88)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#221813';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.fillRect(330, 250, 540, 210);
      ctx.strokeRect(330, 250, 540, 210);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.fillText('RESET ALL PROGRESS?', w / 2, 300);

      ctx.fillStyle = '#e8dcc4';
      ctx.font = '14px "Segoe UI", sans-serif';
      ctx.fillText('This clears unlocked benches, best scores, stars, and achievements.', w / 2, 336);

      ctx.fillStyle = '#4a1c17';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.fillRect(390, 385, 190, 46);
      ctx.strokeRect(390, 385, 190, 46);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.fillText('CONFIRM RESET (Y)', 485, 414);

      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#c89d66';
      ctx.lineWidth = 2;
      ctx.fillRect(620, 385, 190, 46);
      ctx.strokeRect(620, 385, 190, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.fillText('CANCEL (ESC / N)', 715, 414);
    }
  }

  _drawAchievements(ctx, w, h, achievements) {
    ctx.fillStyle = 'rgba(12, 9, 6, 0.92)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText('WORKSHOP ACHIEVEMENTS', w / 2, 96);

    const startY = 140;
    const rowH = 60;
    const cardW = 680;
    const x = (w - cardW) / 2;

    achievements.forEach((a, idx) => {
      const y = startY + idx * (rowH + 8);
      ctx.fillStyle = a.unlocked ? '#2d2219' : '#18130f';
      ctx.strokeStyle = a.unlocked ? '#fde047' : '#4a3828';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, cardW, rowH);
      ctx.strokeRect(x, y, cardW, rowH);

      ctx.textAlign = 'left';
      ctx.fillStyle = a.unlocked ? '#fde047' : '#8c7a6b';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText(a.title, x + 18, y + 25);

      ctx.fillStyle = a.unlocked ? '#e8dcc4' : '#6b5a4a';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(a.description, x + 18, y + 46);

      ctx.textAlign = 'right';
      ctx.fillStyle = a.unlocked ? '#5eead4' : '#7c6652';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText(a.unlocked ? 'UNLOCKED' : 'LOCKED', x + cardW - 18, y + 36);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2d2219';
    ctx.strokeStyle = '#c89d66';
    ctx.lineWidth = 2;
    ctx.fillRect(510, 560, 180, 42);
    ctx.strokeRect(510, 560, 180, 42);
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('BACK (ESC)', w / 2, 587);
  }

  _drawGameCompleted(ctx, w, h, levelSelectInfo, resourceInfo) {
    ctx.save();
    const rawFade = Number(this.effects.overlayFade);
    ctx.globalAlpha = Number.isFinite(rawFade) ? Math.max(0.25, Math.min(1, rawFade)) : 1;
    ctx.fillStyle = 'rgba(10, 8, 5, 0.9)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.fillText('GRAND LUTHIER — ACOUSTIC MACHINE RESTORED!', w / 2, 165);

    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('All 10 Ancient Workshop Benches Synchronized & Unlocked', w / 2, 200);

    const res = resourceInfo?.completionResult;
    if (res) {
      for (let s = 0; s < 3; s++) {
        drawVectorStar(ctx, w / 2 + (s - 1) * 44, 248, 16, s < res.stars);
      }

      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(`FINAL MACHINE SCORE: ${res.score}   (BEST: ${res.bestScore})`, w / 2, 296);
    }

    const totalStars = levelSelectInfo?.totalStars ?? 0;
    const maxStars = levelSelectInfo?.maxStars ?? 30;
    const achs = resourceInfo?.achievements || [];
    const unlockedCount = achs.filter((a) => a.unlocked).length;

    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(
      `WORKSHOP STARS: ${totalStars} / ${maxStars}     |     ACHIEVEMENTS: ${unlockedCount} / ${achs.length}`,
      w / 2,
      344
    );

    if (res && res.newlyUnlockedAchievements.length > 0) {
      ctx.fillStyle = '#5eead4';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      const names = res.newlyUnlockedAchievements.map((a) => a.title).join('  -  ');
      ctx.fillText(`NEW ACHIEVEMENT: ${names}`, w / 2, 378);
    }

    const drawBtn = (x, bw, label, border) => {
      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.fillRect(x, 480, bw, 46);
      ctx.strokeRect(x, 480, bw, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.fillText(label, x + bw / 2, 509);
    };

    drawBtn(250, 200, 'REPLAY LEVEL 10 (R)', '#d4a259');
    drawBtn(490, 220, 'LEVEL SELECT (L)', '#fde047');
    drawBtn(750, 200, 'MAIN MENU (M)', '#c89d66');
    ctx.restore();
  }
}
