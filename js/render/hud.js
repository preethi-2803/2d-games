/**
 * HudRenderer
 * Draws the brass steampunk pressure gauge, percentage readout,
 * normal/warning/critical states, and redline warning banner.
 */

export class HudRenderer {
  render(ctx, canvasWidth, pressureSystem, tensionSystem = null, resonanceSystem = null, viaductLocked = false, resourceInfo = null) {
    this._drawPressureGauge(ctx, canvasWidth - 110, 96, pressureSystem);
    if (tensionSystem) {
      this._drawTensionGauge(ctx, canvasWidth - 190, 178, tensionSystem);
    }
    if (resonanceSystem) {
      this._drawResonanceTuner(ctx, 20, 40, resonanceSystem, viaductLocked);
    }
    if (resourceInfo) {
      this._drawResourceCounters(ctx, canvasWidth, resourceInfo, viaductLocked, pressureSystem, tensionSystem);
    }
    if (pressureSystem.isWarning && !pressureSystem.isOverloaded) {
      this._drawWarningBanner(ctx, canvasWidth, pressureSystem);
    }
  }

  _getHighPressureThreshold(tensionSystem, fallback = 45) {
    const raw = tensionSystem?.config?.highPressureThreshold;
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > 100) {
      return fallback;
    }
    return raw;
  }

  _drawResourceCounters(ctx, canvasWidth, info, viaductLocked, pressureSystem, tensionSystem = null) {
    const cx = canvasWidth / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(27, 20, 15, 0.86)';
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 135, 36, 270, 34);
    ctx.strokeRect(cx - 135, 36, 270, 34);

    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';

    if (info.timeRemaining !== null) {
      const t = info.timeRemaining;
      ctx.fillStyle = t <= 7 ? '#ef4444' : t <= 15 ? '#f59e0b' : '#e8dcc4';
      ctx.fillText(`TIME: ${t.toFixed(1)}s`, cx - 64, 58);
    }

    if (info.shotsRemaining !== null) {
      const s = info.shotsRemaining;
      ctx.fillStyle = s === 0 && !viaductLocked ? '#ef4444' : s <= 1 ? '#f59e0b' : '#5eead4';
      ctx.fillText(`SHOTS: ${s}/${info.maxShots}`, cx + 64, 58);
    }

    if (info.shotsRemaining === 0 && !viaductLocked) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText('NO SHOTS REMAINING', cx, 92);
    } else if (pressureSystem.isVenting) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillText('VENTING PRESSURE (V)', cx, 92);
    } else if (pressureSystem.pressure >= this._getHighPressureThreshold(tensionSystem, 45)) {
      ctx.fillStyle = '#c89d66';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillText('Hold V to Vent Pressure Faster', cx, 90);
    }

    ctx.restore();
  }

  _drawResonanceTuner(ctx, x, y, rs, viaductLocked) {
    const targets = rs.getAllTargetStates();
    const primary = targets[0];
    if (!primary) return;

    const cx = x + 66;
    const cy = y + 66;
    const radius = 52;
    const startAngle = Math.PI * 0.75;
    const totalSweep = Math.PI * 1.5;
    const freqToAngle = (f) =>
      startAngle + ((f - rs.minFrequency) / (rs.maxFrequency - rs.minFrequency)) * totalSweep;

    ctx.save();

    // Outer brass bezel
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    ctx.fillStyle = '#5c4028';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = primary.isActivated ? '#fde047' : '#d4a259';
    ctx.stroke();

    // Dial face
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#1b140f';
    ctx.fill();

    // Tick marks (200 to 800 Hz every 50 Hz)
    for (let f = rs.minFrequency; f <= rs.maxFrequency; f += 50) {
      const a = freqToAngle(f);
      const isMajor = f % 200 === 0;
      const rIn = isMajor ? radius - 11 : radius - 7;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * (radius - 2), cy + Math.sin(a) * (radius - 2));
      ctx.strokeStyle = isMajor ? '#e8dcc4' : '#8c6239';
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = '#c89d66';
        ctx.font = 'bold 9px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${f}`,
          cx + Math.cos(a) * (radius - 20),
          cy + Math.sin(a) * (radius - 20) + 3
        );
      }
    }

    // Target frequency marker
    const targetAngle = freqToAngle(primary.targetFrequency);
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(targetAngle) * (radius - 4),
      cy + Math.sin(targetAngle) * (radius - 4),
      4,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#5eead4';
    ctx.fill();

    // Harmonic lock progress arc (outer rim)
    if (primary.lockProgress > 0) {
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        radius + 4,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * primary.lockProgress
      );
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Current frequency needle
    const curAngle = freqToAngle(rs.frequency);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(curAngle) * (radius - 12),
      cy + Math.sin(curAngle) * (radius - 12)
    );
    ctx.strokeStyle = primary.isActivated ? '#fde047' : '#e8dcc4';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Center brass cap
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a259';
    ctx.fill();

    // Side readout panel
    const rx = cx + radius + 18;
    const freqText = Number.isFinite(rs.frequency) ? `${rs.frequency.toFixed(1)} Hz` : '-- Hz';
    const targetText = Number.isFinite(primary.targetFrequency) ? `${primary.targetFrequency.toFixed(1)} Hz` : '-- Hz';
    const mismatchText = Number.isFinite(primary.mismatch) ? primary.mismatch.toFixed(1) : '--';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(`FREQ: ${freqText}`, rx, cy - 18);

    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(`TARGET: ${targetText}`, rx, cy + 2);

    // Resonance strength bar with activation threshold marker
    const barW = 130;
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(rx, cy + 12, barW, 8);
    ctx.fillStyle = primary.isActivated
      ? '#fde047'
      : primary.resonanceStrength >= primary.activationThreshold
        ? '#5eead4'
        : primary.isResonating
          ? '#38bdf8'
          : '#f59e0b';
    ctx.fillRect(rx, cy + 12, barW * primary.resonanceStrength, 8);

    // Threshold tick on bar
    const threshX = rx + barW * primary.activationThreshold;
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(threshX - 1, cy + 10, 2, 12);

    const statusText = !viaductLocked
      ? 'STEP 1: Aim & Fire (Click / Space)'
      : !primary.pathValid
        ? this._getBlockedPathStatus(rs)
        : primary.pathAttenuation < primary.activationThreshold
          ? `SIGNAL WEAK (${Math.round(primary.pathAttenuation * 100)}%) — Vent Tension!`
          : primary.lockProgress > 0
            ? `HOLD STEADY — LOCKING ${Math.round(primary.lockProgress * 100)}%`
            : primary.isResonating
              ? `STEP 2: Approaching (${mismatchText} Hz off)`
              : `STEP 2: Tune Dial (Sig ${Math.round(primary.pathAttenuation * 100)}%)`;

    ctx.fillStyle = primary.lockProgress > 0 ? '#fde047' : viaductLocked ? '#c89d66' : '#8c6239';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(statusText, rx, cy + 36);

    ctx.restore();
  }

  _getBlockedPathStatus(rs) {
    const links = Array.isArray(rs?.acousticLinks) ? rs.acousticLinks : [];
    const hasSnappedString = links.some((link) => Boolean(link?.isSnapped));
    if (hasSnappedString) {
      return 'STRING SNAPPED — Vent to Recover';
    }
    const hasObstacleBlock = links.some((link) => Boolean(link?.blockedByObstacle));
    if (hasObstacleBlock) {
      return 'WAITING FOR SHUTTER / GEAR';
    }
    return 'NO ACOUSTIC PATH';
  }

  _drawTensionGauge(ctx, x, y, ts) {
    const w = 160;
    const h = 14;
    const pct = Math.round(ts.tension);
    const warningThreshold = this._getHighPressureThreshold(ts, 45);

    let barColor = '#5eead4';
    if (ts.isBlocking()) {
      barColor = '#ef4444';
    } else if (ts.tension >= warningThreshold) {
      barColor = '#f59e0b';
    }

    ctx.save();
    ctx.fillStyle = '#1b140f';
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = barColor;
    ctx.fillRect(x + 2, y + 2, ((w - 4) * Math.min(100, ts.tension)) / 100, h - 4);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText(`TENSION: ${pct}%${ts.isBlocking() ? ' (BLOCKING)' : ''}`, x, y - 5);
    ctx.restore();
  }

  _drawPressureGauge(ctx, cx, cy, ps) {
    const radius = 56;
    const pct = Math.round(ps.pressure);

    ctx.save();

    // Outer brass bezel
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    ctx.fillStyle = '#5c4028';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4a259';
    ctx.stroke();

    // Dial face
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#1b140f';
    ctx.fill();

    // Gauge arc range: 135 deg to 405 deg (270 deg sweep)
    const startAngle = Math.PI * 0.75;
    const totalSweep = Math.PI * 1.5;

    // Background track
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 10, startAngle, startAngle + totalSweep);
    ctx.strokeStyle = '#33261c';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Redline zone (configured threshold - 100%)
    const rawThresh = Number(ps?.config?.redlineThreshold);
    const redlinePct = Number.isFinite(rawThresh)
      ? Math.max(0, Math.min(100, rawThresh))
      : 85;
    const redStart = startAngle + totalSweep * (redlinePct / 100);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 10, redStart, startAngle + totalSweep);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Active pressure arc
    const fillRatio = Math.max(0, Math.min(1, ps.pressure / 100));
    if (fillRatio > 0) {
      let arcColor = '#5eead4'; // Normal
      if (ps.isOverloaded || ps.getRedlineProgress() > 0.5) {
        arcColor = '#ef4444'; // Critical
      } else if (ps.isWarning) {
        arcColor = '#f59e0b'; // Warning
      }

      ctx.beginPath();
      ctx.arc(cx, cy, radius - 10, startAngle, startAngle + totalSweep * fillRatio);
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    // Needle
    const needleAngle = startAngle + totalSweep * fillRatio;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(needleAngle) * (radius - 16),
      cy + Math.sin(needleAngle) * (radius - 16)
    );
    ctx.strokeStyle = '#e8dcc4';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a259';
    ctx.fill();

    // Percentage readout
    ctx.textAlign = 'center';
    ctx.fillStyle = ps.isWarning ? '#fca5a5' : '#e8dcc4';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText(`${pct}%`, cx, cy + 28);

    ctx.fillStyle = '#c89d66';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText('PRESSURE', cx, cy + 44);

    ctx.restore();
  }

  _drawWarningBanner(ctx, canvasWidth, ps) {
    const rawDuration = Number(ps?.config?.overloadDuration);
    const overloadDuration = Number.isFinite(rawDuration) ? rawDuration : 2.5;
    const rawTimer = Number(ps?.redlineTimer);
    const redlineTimer = Number.isFinite(rawTimer) ? rawTimer : 0;
    const remaining = Math.max(0, overloadDuration - redlineTimer).toFixed(1);

    const rawThresh = Number(ps?.config?.redlineThreshold);
    const redlinePct = Number.isFinite(rawThresh)
      ? Math.max(0, Math.min(100, Math.round(rawThresh)))
      : 85;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText(
      `CRITICAL REDLINE (>${redlinePct}%) — VENTING REQUIRED (${remaining}s)`,
      canvasWidth / 2,
      114
    );
    ctx.restore();
  }
}
