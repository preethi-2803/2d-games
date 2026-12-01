/**
 * Renderer
 * Coordinates Canvas rendering for the workshop, aiming reticle/sightline,
 * and state overlays.
 */

import { WorkshopRenderer } from './workshop.js';

export class Renderer {
  constructor() {
    this.workshopRenderer = new WorkshopRenderer();
  }

  render(ctx, canvas, state, level, theodolite, mouse) {
    this.workshopRenderer.render(ctx, level, theodolite);
    this._drawAimingSightline(ctx, theodolite, mouse);
    this._drawOverlay(ctx, canvas.width, canvas.height, state, level);
  }

  _drawAimingSightline(ctx, theodolite, mouse) {
    const dir = theodolite.getDirection();
    const sightLength = 750;
    const endX = theodolite.x + dir.x * sightLength;
    const endY = theodolite.y + dir.y * sightLength;

    // Dashed brass/cyan sightline
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(theodolite.x, theodolite.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();

    // Subtle scope reticle at mouse position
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

  _drawOverlay(ctx, w, h, state, level) {
    // Top-left level label during PLAYING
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
    }
  }
}
