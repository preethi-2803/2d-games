/**
 * Renderer
 * Coordinates Canvas rendering for the workshop, aiming reticle/sightline,
 * laser beam, locked viaduct, miss feedback, and state overlays.
 */

import { WorkshopRenderer } from './workshop.js';
import { HudRenderer } from './hud.js';

export class Renderer {
  constructor() {
    this.workshopRenderer = new WorkshopRenderer();
    this.hudRenderer = new HudRenderer();
  }

  render(ctx, canvas, state, level, theodolite, viaduct, pressure, tension, mouse, hasNextLevel = false) {
    this.workshopRenderer.render(ctx, level, theodolite, viaduct, tension);

    if (!viaduct.lockedViaduct) {
      this._drawAimingSightline(ctx, theodolite, mouse);
    }

    this._drawLockedViaduct(ctx, viaduct.lockedViaduct);
    this._drawActiveBeam(ctx, viaduct.activeBeam);
    this._drawMissFeedback(ctx, canvas.width, viaduct.missTimer, viaduct.missReason);
    this.hudRenderer.render(ctx, canvas.width, pressure, tension);
    this._drawOverlay(ctx, canvas.width, canvas.height, state, level, hasNextLevel);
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

  _drawLockedViaduct(ctx, locked) {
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

  _drawOverlay(ctx, w, h, state, level, hasNextLevel = false) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(level.name, 20, 20);

    if (state === 'MENU') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.72)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText('G1465 – LUTHIER THEODOLITE', w / 2, h / 2 - 28);
      ctx.fillStyle = '#c89d66';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Press SPACE or Click to Enter Workshop', w / 2, h / 2 + 16);
    } else if (state === 'PAUSED') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.6)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 32px "Segoe UI", sans-serif';
      ctx.fillText('PAUSED', w / 2, h / 2 - 10);
      ctx.fillStyle = '#c89d66';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText('Press P or ESC to Resume', w / 2, h / 2 + 26);
    } else if (state === 'LEVEL_COMPLETE') {
      ctx.fillStyle = 'rgba(12, 9, 6, 0.68)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      if (hasNextLevel) {
        ctx.fillText('VIADUCT LOCKED — LEVEL COMPLETE', w / 2, h / 2 - 18);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = '18px "Segoe UI", sans-serif';
        ctx.fillText('Press ENTER, SPACE or Click for Next Level  |  R to Replay', w / 2, h / 2 + 24);
      } else {
        ctx.fillText('WORKSHOP MASTERED — GAME COMPLETED', w / 2, h / 2 - 18);
        ctx.fillStyle = '#e8dcc4';
        ctx.font = '18px "Segoe UI", sans-serif';
        ctx.fillText('All available levels complete! Press R to Replay', w / 2, h / 2 + 24);
      }
    } else if (state === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(20, 6, 6, 0.78)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText('BOILER OVERLOAD — GAME OVER', w / 2, h / 2 - 18);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText('Pressure exceeded critical redline. Press R to Restart', w / 2, h / 2 + 24);
    }
  }
}
