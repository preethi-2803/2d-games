/**
 * Renderer
 * Coordinates Canvas rendering for the workshop, aiming reticle/sightline,
 * laser beam, locked viaduct, miss feedback, and state overlays.
 */

import { WorkshopRenderer } from './workshop.js';
import { HudRenderer } from './hud.js';
import { EffectsSystem } from './effects.js';

export class Renderer {
  constructor() {
    this.workshopRenderer = new WorkshopRenderer();
    this.hudRenderer = new HudRenderer();
    this.effects = new EffectsSystem();
  }

  render(ctx, canvas, state, level, theodolite, viaduct, pressure, tension, mouse, hasNextLevel = false, levelSelectInfo = null, resonance = null, elapsedTime = 0, obstacles = null, resourceInfo = null) {
    const shake = state === 'PLAYING' ? this.effects.getShakeOffset() : { x: 0, y: 0 };

    ctx.save();
    ctx.translate(shake.x, shake.y);
    this.workshopRenderer.render(ctx, level, theodolite, viaduct, tension, resonance, elapsedTime, obstacles);

    if (!viaduct.lockedViaduct) {
      this._drawAimingSightline(ctx, theodolite, mouse);
    }

    this._drawLockedViaduct(ctx, viaduct.lockedViaduct, resonance, elapsedTime);
    this._drawActiveBeam(ctx, viaduct.activeBeam);
    this.effects.render(ctx);
    ctx.restore();

    this._drawMissFeedback(ctx, canvas.width, viaduct.missTimer, viaduct.missReason);
    this.hudRenderer.render(ctx, canvas.width, pressure, tension, resonance, Boolean(viaduct.lockedViaduct), resourceInfo);
    this._drawOverlay(ctx, canvas.width, canvas.height, state, level, hasNextLevel, levelSelectInfo, resourceInfo);
  }

  _drawAimingSightline(ctx, theodolite, mouse) {
    const dir = theodolite.getDirection();
    const sightLength = 750;
    const endX = theodolite.x + dir.x * sightLength;
    const endY = theodolite.y + dir.y * sightLength;

    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(theodolite.x, theodolite.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();

    if (mouse) {
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 162, 89, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 12, 0, Math.PI * 2);
      ctx.moveTo(mouse.x - 17, mouse.y);
      ctx.lineTo(mouse.x + 17, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 17);
      ctx.lineTo(mouse.x, mouse.y + 17);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawLockedViaduct(ctx, locked, resonance = null, elapsedTime = 0) {
    if (!locked) return;

    ctx.save();
    // Outer brass/amber glow
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(locked.x1, locked.y1);
    ctx.lineTo(locked.x2, locked.y2);
    ctx.stroke();

    // Solid laser viaduct core
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(locked.x1, locked.y1);
    ctx.lineTo(locked.x2, locked.y2);
    ctx.stroke();

    // Animated acoustic standing waveform along the viaduct
    const targetState = resonance ? resonance.getTargetState(locked.nodeId) : null;
    if (targetState) {
      const dx = locked.x2 - locked.x1;
      const dy = locked.y2 - locked.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const strength = targetState.resonanceStrength;
      const isMatched = strength >= targetState.activationThreshold;
      const amp = isMatched ? 10 : strength > 0 ? 7 : 4;
      const cycles = isMatched ? 6 : 11;
      const speed = isMatched ? 10 : 22;

      ctx.strokeStyle = isMatched ? '#5eead4' : strength > 0 ? '#7dd3fc' : '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const envelope = Math.sin(t * Math.PI);
        const wave = Math.sin(t * Math.PI * cycles - elapsedTime * speed) * amp * envelope;
        const px = locked.x1 + dx * t + nx * wave;
        const py = locked.y1 + dy * t + ny * wave;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawActiveBeam(ctx, beam) {
    if (!beam) return;

    ctx.save();
    ctx.strokeStyle = beam.hit ? '#5eead4' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawMissFeedback(ctx, width, missTimer, missReason) {
    if (missTimer <= 0) return;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(248, 113, 113, ${Math.min(1, missTimer * 1.5)})`;
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText(missReason || 'ALIGNMENT MISSED — Adjust Aim & Retry', width / 2, 72);
    ctx.restore();
  }

  _drawOverlay(ctx, w, h, state, level, hasNextLevel = false, levelSelectInfo = null, resourceInfo = null) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(level.name, 20, 20);

    if (state === 'MENU') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.76)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText('G1465 – LUTHIER THEODOLITE', w / 2, 260);
      ctx.fillStyle = '#c89d66';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText('Steampunk Acoustic Engineering Puzzle', w / 2, 295);

      // NEW GAME button (490..710, 342..388)
      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.fillRect(490, 342, 220, 46);
      ctx.strokeRect(490, 342, 220, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 17px "Segoe UI", sans-serif';
      ctx.fillText('NEW GAME (ENTER)', w / 2, 371);

      // LEVEL SELECT button (490..710, 404..450)
      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#d4a259';
      ctx.lineWidth = 2;
      ctx.fillRect(490, 404, 220, 46);
      ctx.strokeRect(490, 404, 220, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('LEVEL SELECT (L)', w / 2, 433);

      // ACHIEVEMENTS button (490..710, 466..512)
      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#8c6239';
      ctx.lineWidth = 2;
      ctx.fillRect(490, 466, 220, 46);
      ctx.strokeRect(490, 466, 220, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('ACHIEVEMENTS (A)', w / 2, 495);
    } else if (state === 'LEVEL_SELECT' && levelSelectInfo) {
      this._drawLevelSelect(ctx, w, h, levelSelectInfo);
    } else if (state === 'ACHIEVEMENTS' && resourceInfo?.achievements) {
      this._drawAchievements(ctx, w, h, resourceInfo.achievements);
    } else if (state === 'GAME_COMPLETED') {
      this._drawGameCompleted(ctx, w, h, levelSelectInfo, resourceInfo);
    } else if (state === 'PAUSED') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.6)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 32px "Segoe UI", sans-serif';
      ctx.fillText('PAUSED', w / 2, h / 2 - 10);
      ctx.fillStyle = '#c89d66';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText('Press P or ESC to Resume  |  M for Menu', w / 2, h / 2 + 26);
    } else if (state === 'LEVEL_COMPLETE') {
      ctx.save();
      const rawFade = Number(this.effects.overlayFade);
      ctx.globalAlpha = Number.isFinite(rawFade)
        ? Math.max(0.25, Math.min(1, rawFade))
        : 1;
      ctx.fillStyle = 'rgba(12, 9, 6, 0.78)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 32px "Segoe UI", sans-serif';
      const title = hasNextLevel
        ? 'VIADUCT LOCKED — LEVEL COMPLETE'
        : 'WORKSHOP MASTERED — GAME COMPLETED';
      ctx.fillText(title, w / 2, 200);

      const res = resourceInfo?.completionResult;
      if (res) {
        const starStr =
          '★'.repeat(res.stars) + '☆'.repeat(Math.max(0, 3 - res.stars));
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 30px "Segoe UI", sans-serif';
        ctx.fillText(starStr, w / 2, 245);

        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 20px "Segoe UI", sans-serif';
        ctx.fillText(`SCORE: ${res.score}   (BEST: ${res.bestScore})`, w / 2, 282);

        if (res.newlyUnlockedAchievements.length > 0) {
          ctx.fillStyle = '#5eead4';
          ctx.font = 'bold 14px "Segoe UI", sans-serif';
          const names = res.newlyUnlockedAchievements.map((a) => a.title).join('  •  ');
          ctx.fillText(`NEW ACHIEVEMENT: ${names}`, w / 2, 316);
        }
      }

      if (hasNextLevel) {
        // Dedicated NEXT LEVEL button (490..710, 398..444)
        ctx.fillStyle = '#2d2219';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.fillRect(490, 398, 220, 46);
        ctx.strokeRect(490, 398, 220, 46);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = 'bold 17px "Segoe UI", sans-serif';
        ctx.fillText('NEXT LEVEL (ENTER)', w / 2, 427);

        ctx.fillStyle = '#c89d66';
        ctx.font = '15px "Segoe UI", sans-serif';
        ctx.fillText('Press R to Replay  |  M for Menu', w / 2, 476);
      } else {
        ctx.fillStyle = '#e8dcc4';
        ctx.font = '18px "Segoe UI", sans-serif';
        ctx.fillText('All available levels complete! Press R to Replay  |  M for Menu', w / 2, 426);
      }
      ctx.restore();
    } else if (state === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(20, 6, 6, 0.78)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText('WORKSHOP FAILURE — GAME OVER', w / 2, h / 2 - 22);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText(
        resourceInfo?.gameOverReason || 'Pressure exceeded critical redline.',
        w / 2,
        h / 2 + 10
      );

      // RETRY (R) button (380..580, 404..450)
      ctx.fillStyle = '#2d2219';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.fillRect(380, 404, 200, 46);
      ctx.strokeRect(380, 404, 200, 46);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText('RETRY (R)', 480, 433);

      // MAIN MENU (M) button (620..820, 404..450)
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
    ctx.fillStyle = 'rgba(12, 9, 6, 0.88)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 32px "Segoe UI", sans-serif';
    ctx.fillText('SELECT WORKSHOP BENCH', w / 2, 115);

    ctx.fillStyle = '#c89d66';
    ctx.font = '15px "Segoe UI", sans-serif';
    ctx.fillText('Click an unlocked bench or use WASD/Arrows + ENTER', w / 2, 150);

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
      ctx.strokeStyle = isSelected
        ? '#fde047'
        : isUnlocked
          ? '#d4a259'
          : '#4a3828';
      ctx.strokeRect(x, y, cardW, cardH);

      ctx.fillStyle = isUnlocked ? '#e8dcc4' : '#6b5a4a';
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillText(`${i + 1}`, x + cardW / 2, y + 46);

      if (isUnlocked) {
        const stars = info.levelStars?.[i] ?? 0;
        ctx.fillStyle = stars > 0 ? '#fde047' : '#7c6652';
        ctx.font = 'bold 14px "Segoe UI", sans-serif';
        ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), x + cardW / 2, y + 72);
      }

      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillStyle = isUnlocked ? '#5eead4' : '#7c6652';
      ctx.fillText(isUnlocked ? 'UNLOCKED' : 'LOCKED', x + cardW / 2, y + 95);
    }

    // Feedback message after reset (or storage failure warning)
    if (info.resetFeedbackMessage) {
      ctx.fillStyle = info.resetFeedbackIsWarning ? '#ef4444' : '#5eead4';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText(info.resetFeedbackMessage, w / 2, 502);
    }

    // Back button (360..540, 539..581)
    ctx.fillStyle = '#2d2219';
    ctx.strokeStyle = '#c89d66';
    ctx.lineWidth = 2;
    ctx.fillRect(360, 539, 180, 42);
    ctx.strokeRect(360, 539, 180, 42);
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('BACK (ESC)', 450, 566);

    // Reset Progress button (620..840, 539..581)
    ctx.fillStyle = '#2d1c19';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.fillRect(620, 539, 220, 42);
    ctx.strokeRect(620, 539, 220, 42);
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('RESET PROGRESS', 730, 566);

    // Two-step confirmation modal
    if (info.confirmResetPending) {
      ctx.fillStyle = 'rgba(10, 7, 5, 0.86)';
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
      ctx.fillText(
        'This clears unlocked benches, best scores, stars, and achievements.',
        w / 2,
        336
      );

      // CONFIRM RESET button (390..580, 385..431)
      ctx.fillStyle = '#4a1c17';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.fillRect(390, 385, 190, 46);
      ctx.strokeRect(390, 385, 190, 46);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.fillText('CONFIRM RESET (Y)', 485, 414);

      // CANCEL button (620..810, 385..431)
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
    ctx.fillStyle = 'rgba(12, 9, 6, 0.9)';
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

    // Back button (510..690, 560..602)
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
    ctx.globalAlpha = Number.isFinite(rawFade)
      ? Math.max(0.25, Math.min(1, rawFade))
      : 1;
    ctx.fillStyle = 'rgba(10, 8, 5, 0.88)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.fillText('GRAND LUTHIER — ALL 10 BENCH TRIALS COMPLETE!', w / 2, 165);

    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('The Steampunk Acoustic Workshop Is Fully Tuned & Bridged', w / 2, 200);

    const res = resourceInfo?.completionResult;
    if (res) {
      const starStr =
        '★'.repeat(res.stars) + '☆'.repeat(Math.max(0, 3 - res.stars));
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 32px "Segoe UI", sans-serif';
      ctx.fillText(starStr, w / 2, 250);

      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(
        `FINAL TRIAL SCORE: ${res.score}   (BEST: ${res.bestScore})`,
        w / 2,
        290
      );
    }

    const totalStars = levelSelectInfo?.totalStars ?? 0;
    const maxStars = levelSelectInfo?.maxStars ?? 30;
    const achs = resourceInfo?.achievements || [];
    const unlockedCount = achs.filter((a) => a.unlocked).length;

    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(
      `WORKSHOP STARS: ${totalStars} / ${maxStars} ★     |     ACHIEVEMENTS: ${unlockedCount} / ${achs.length}`,
      w / 2,
      340
    );

    if (res && res.newlyUnlockedAchievements.length > 0) {
      ctx.fillStyle = '#5eead4';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      const names = res.newlyUnlockedAchievements.map((a) => a.title).join('  •  ');
      ctx.fillText(`NEW ACHIEVEMENT: ${names}`, w / 2, 376);
    }

    // Buttons: REPLAY (250..450), LEVEL SELECT (490..710), MAIN MENU (750..950) at y=480..526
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
