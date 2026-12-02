/**
 * HudRenderer
 * Draws adventure platformer HUD: level title & objective, vector health hearts,
 * collectible counters, puzzle progress, checkpoint status, timer, audio mute/pause
 * buttons, interactive Resonance Dial panel, toast feedback, and mobile touch controls.
 */

import { TOUCH_CONTROL_RECTS } from '../input.js';

export const HUD_BUTTON_RECTS = {
  pause: { x: 1094, y: 18, w: 40, h: 36 },
  mute: { x: 1142, y: 18, w: 40, h: 36 },
  tunerDialCenter: { x: 470, y: 315, r: 64 },
  tunerClose: { x: 716, y: 204, w: 32, h: 28 },
};

export function drawVectorStar(ctx, cx, cy, outerR, filled = true) {
  const innerR = outerR * 0.44;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#fde047' : '#2a2018';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = filled ? '#f59e0b' : '#6b5a4a';
  ctx.stroke();
  ctx.restore();
}

export class HudRenderer {
  render(ctx, canvasWidth, hudData) {
    const {
      level,
      player,
      resonance,
      timeRemaining,
      notesCollected,
      totalNotes,
      secretsCollected,
      totalSecrets,
      keysCount,
      partsCount,
      checkpointsActivated,
      totalCheckpoints,
      muted,
      toast,
      isTouchActive,
    } = hudData;

    this._drawTopLeftPanel(ctx, level, player, notesCollected, totalNotes, secretsCollected, totalSecrets, keysCount, partsCount, checkpointsActivated, totalCheckpoints);
    this._drawTopCenterBanner(ctx, canvasWidth, level, timeRemaining, resonance);
    this._drawTopRightButtons(ctx, muted);

    const activeStation = resonance?.getActiveStation?.();
    if (activeStation) {
      this._drawResonanceStationOverlay(ctx, resonance, activeStation);
    }

    if (toast && toast.timer > 0) {
      this._drawToast(ctx, canvasWidth, toast);
    }

    if (isTouchActive) {
      this._drawTouchControls(ctx);
    }
  }

  _drawHeart(ctx, cx, cy, filled) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 7);
    ctx.bezierCurveTo(cx - 12, cy - 2, cx - 10, cy - 11, cx, cy - 4);
    ctx.bezierCurveTo(cx + 10, cy - 11, cx + 12, cy - 2, cx, cy + 7);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ef4444' : '#2c1f1a';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = filled ? '#fca5a5' : '#6b5a4a';
    ctx.stroke();
    ctx.restore();
  }

  _drawNoteIcon(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#e8dcc4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 3, 4.5, 3.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 2);
    ctx.lineTo(cx + 2, cy - 7);
    ctx.lineTo(cx + 7, cy - 5);
    ctx.stroke();
    ctx.restore();
  }

  _drawKeyIcon(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.fillStyle = '#d4a259';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx - 4, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx + 9, cy + 4);
    ctx.stroke();
    ctx.restore();
  }

  _drawTopLeftPanel(ctx, level, player, notesCollected, totalNotes, secretsCollected, totalSecrets, keysCount, partsCount, checkpointsActivated, totalCheckpoints) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 13, 10, 0.85)';
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 2;
    ctx.fillRect(16, 16, 330, 86);
    ctx.strokeRect(16, 16, 330, 86);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText(level.name, 28, 36);

    // Health Hearts
    for (let i = 0; i < (player?.maxHealth ?? 3); i++) {
      this._drawHeart(ctx, 40 + i * 26, 59, i < (player?.health ?? 0));
    }

    // Musical Notes count
    this._drawNoteIcon(ctx, 134, 59);
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(`${notesCollected}/${totalNotes}`, 148, 63);

    // Keys / Parts / Secrets
    this._drawKeyIcon(ctx, 206, 59);
    ctx.fillStyle = keysCount > 0 ? '#fde047' : '#9c8a78';
    ctx.fillText(`x${keysCount}`, 221, 63);

    ctx.fillStyle = partsCount > 0 ? '#fb923c' : '#9c8a78';
    ctx.fillText(`COIL:${partsCount}`, 254, 63);

    ctx.fillStyle = secretsCollected > 0 ? '#f472b6' : '#9c8a78';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText(`RELIC:${secretsCollected}/${totalSecrets}`, 28, 88);

    ctx.fillStyle = checkpointsActivated > 0 ? '#5eead4' : '#9c8a78';
    ctx.fillText(`CHKPT:${checkpointsActivated}/${totalCheckpoints}`, 134, 88);
    ctx.restore();
  }

  _drawTopCenterBanner(ctx, canvasWidth, level, timeRemaining, resonance) {
    const cx = canvasWidth / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 13, 10, 0.85)';
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 210, 16, 420, 62);
    ctx.strokeRect(cx - 210, 16, 420, 62);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#c89d66';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(level.objective, cx, 36);

    const t = Math.max(0, Number(timeRemaining) || 0);
    ctx.fillStyle = t <= 12 ? '#ef4444' : t <= 25 ? '#f59e0b' : '#e8dcc4';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';

    const targets = resonance?.getAllTargetStates?.() || [];
    if (targets.length > 0) {
      const doneCount = targets.filter((s) => s.isActivated).length;
      ctx.fillText(`TIME: ${t.toFixed(1)}s   |   TUNERS: ${doneCount}/${targets.length}`, cx, 62);
    } else {
      ctx.fillText(`TIME: ${t.toFixed(1)}s`, cx, 62);
    }
    ctx.restore();
  }

  _drawTopRightButtons(ctx, muted) {
    // Pause icon button
    const p = HUD_BUTTON_RECTS.pause;
    ctx.save();
    ctx.fillStyle = 'rgba(28, 20, 14, 0.9)';
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 2;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(p.x + 12, p.y + 9, 5, 18);
    ctx.fillRect(p.x + 23, p.y + 9, 5, 18);

    // Mute speaker icon button
    const m = HUD_BUTTON_RECTS.mute;
    ctx.fillStyle = 'rgba(28, 20, 14, 0.9)';
    ctx.strokeStyle = muted ? '#ef4444' : '#5eead4';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.strokeRect(m.x, m.y, m.w, m.h);
    // Vector speaker cone
    ctx.fillStyle = muted ? '#9c8a78' : '#e8dcc4';
    ctx.beginPath();
    ctx.moveTo(m.x + 9, m.y + 14);
    ctx.lineTo(m.x + 15, m.y + 14);
    ctx.lineTo(m.x + 22, m.y + 8);
    ctx.lineTo(m.x + 22, m.y + 28);
    ctx.lineTo(m.x + 15, m.y + 22);
    ctx.lineTo(m.x + 9, m.y + 22);
    ctx.closePath();
    ctx.fill();
    if (muted) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(m.x + 26, m.y + 12);
      ctx.lineTo(m.x + 34, m.y + 24);
      ctx.moveTo(m.x + 34, m.y + 12);
      ctx.lineTo(m.x + 26, m.y + 24);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x + 23, m.y + 18, 5, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawResonanceStationOverlay(ctx, rs, station) {
    const target = rs.getTargetState(station.linkedMechanismId);
    if (!target) return;

    const panelX = 365;
    const panelY = 194;
    const panelW = 470;
    const panelH = 232;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 13, 10, 0.94)';
    ctx.strokeStyle = target.isActivated ? '#5eead4' : '#fde047';
    ctx.lineWidth = 3;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // Header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(station.label.toUpperCase(), panelX + 20, panelY + 28);

    // Close button (X)
    const cb = HUD_BUTTON_RECTS.tunerClose;
    ctx.fillStyle = '#3a221c';
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 1.8;
    ctx.fillRect(cb.x, cb.y, cb.w, cb.h);
    ctx.strokeRect(cb.x, cb.y, cb.w, cb.h);
    ctx.strokeStyle = '#e8dcc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cb.x + 9, cb.y + 7);
    ctx.lineTo(cb.x + cb.w - 9, cb.y + cb.h - 7);
    ctx.moveTo(cb.x + cb.w - 9, cb.y + 7);
    ctx.lineTo(cb.x + 9, cb.y + cb.h - 7);
    ctx.stroke();

    // Dial circle
    const { x: cx, y: cy, r: radius } = HUD_BUTTON_RECTS.tunerDialCenter;
    const startAngle = Math.PI * 0.75;
    const totalSweep = Math.PI * 1.5;
    const freqToAngle = (f) =>
      startAngle + ((f - rs.minFrequency) / (rs.maxFrequency - rs.minFrequency)) * totalSweep;

    ctx.beginPath();
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    ctx.fillStyle = '#5c4028';
    ctx.fill();
    ctx.strokeStyle = target.isActivated ? '#5eead4' : '#d4a259';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#140f0b';
    ctx.fill();

    // Target dot
    const targetAng = freqToAngle(target.targetFrequency);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(targetAng) * (radius - 6), cy + Math.sin(targetAng) * (radius - 6), 5, 0, Math.PI * 2);
    ctx.fillStyle = '#5eead4';
    ctx.fill();

    // Lock progress arc
    if (target.lockProgress > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.lockProgress);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Current needle
    const curAng = freqToAngle(station.frequency);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(curAng) * (radius - 12), cy + Math.sin(curAng) * (radius - 12));
    ctx.strokeStyle = target.isActivated ? '#5eead4' : '#e8dcc4';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a259';
    ctx.fill();

    // Readouts right of dial
    const rx = cx + radius + 28;
    const freqText = Number.isFinite(station.frequency) ? `${station.frequency.toFixed(1)} Hz` : '-- Hz';
    const targetText = Number.isFinite(target.targetFrequency) ? `${target.targetFrequency.toFixed(1)} Hz` : '-- Hz';
    const mismatchText = Number.isFinite(target.mismatch) ? target.mismatch.toFixed(1) : '--';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 17px "Segoe UI", sans-serif';
    ctx.fillText(`FREQ: ${freqText}`, rx, cy - 34);

    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(`TARGET: ${targetText}`, rx, cy - 10);

    // Strength bar
    const barW = 215;
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(rx, cy + 4, barW, 12);
    ctx.fillStyle = target.isActivated
      ? '#5eead4'
      : target.resonanceStrength >= target.activationThreshold
        ? '#fde047'
        : '#f59e0b';
    ctx.fillRect(rx, cy + 4, barW * target.resonanceStrength, 12);
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(rx + barW * target.activationThreshold - 1, cy + 2, 2, 16);

    const links = Array.isArray(rs.acousticLinks) ? rs.acousticLinks : [];
    const hasBroken = links.some((l) => l.isBroken);
    const hasBlocked = links.some((l) => l.blockedByObstacle);

    const status = target.isActivated
      ? 'MECHANISM SYNCHRONIZED!'
      : !target.pathValid
        ? hasBroken
          ? 'STRING BROKEN — Repair with Coil!'
          : hasBlocked
            ? 'WAITING FOR SHUTTER TO OPEN'
            : 'NO ACOUSTIC ROUTE'
        : target.lockProgress > 0
          ? `HOLD STEADY — SYNCING ${Math.round(target.lockProgress * 100)}%`
          : `Mismatch: ${mismatchText} Hz off`;

    ctx.fillStyle = target.isActivated ? '#5eead4' : target.lockProgress > 0 ? '#fde047' : '#c89d66';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(status, rx, cy + 38);

    ctx.fillStyle = '#9c8a78';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText('Q / E: Tune (±5 Hz)  |  Shift + Q/E or Wheel: ±1 Hz', panelX + 20, panelY + panelH - 30);
    ctx.fillText('Drag Dial Smoothly  |  Space / Esc / Move Away to Exit', panelX + 20, panelY + panelH - 13);
    ctx.restore();
  }

  _drawToast(ctx, canvasWidth, toast) {
    const alpha = Math.min(1, toast.timer * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    const w = Math.max(180, ctx.measureText(toast.text).width + 28);
    ctx.fillStyle = 'rgba(18, 13, 10, 0.9)';
    ctx.strokeStyle = toast.color || '#5eead4';
    ctx.lineWidth = 2;
    ctx.fillRect(canvasWidth / 2 - w / 2, 102, w, 30);
    ctx.strokeRect(canvasWidth / 2 - w / 2, 102, w, 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = toast.color || '#5eead4';
    ctx.fillText(toast.text, canvasWidth / 2, 122);
    ctx.restore();
  }

  _drawTouchControls(ctx) {
    const drawBtn = (r, label, accent = '#d4a259') => {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 15, 11, 0.65)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8dcc4';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 5);
      ctx.restore();
    };
    drawBtn(TOUCH_CONTROL_RECTS.left, 'LEFT');
    drawBtn(TOUCH_CONTROL_RECTS.right, 'RIGHT');
    drawBtn(TOUCH_CONTROL_RECTS.interact, 'USE', '#fde047');
    drawBtn(TOUCH_CONTROL_RECTS.jump, 'JUMP', '#5eead4');
  }
}
