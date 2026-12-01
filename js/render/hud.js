/**
 * HudRenderer
 * Draws the brass steampunk pressure gauge, percentage readout,
 * normal/warning/critical states, and redline warning banner.
 */

export class HudRenderer {
  render(ctx, canvasWidth, pressureSystem, tensionSystem = null, resonanceSystem = null, viaductLocked = false) {
    this._drawPressureGauge(ctx, canvasWidth - 110, 96, pressureSystem);
    if (tensionSystem) {
      this._drawTensionGauge(ctx, canvasWidth - 190, 178, tensionSystem);
    }
    if (resonanceSystem) {
      this._drawResonanceTuner(ctx, 20, 40, resonanceSystem, viaductLocked);
    }
    if (pressureSystem.isWarning && !pressureSystem.isOverloaded) {
      this._drawWarningBanner(ctx, canvasWidth, pressureSystem);
    }
  }

  _drawResonanceTuner(ctx, x, y, rs, viaductLocked) {
    const targets = rs.getAllTargetStates();
    const primary = targets[0];
    if (!primary) return;

    ctx.save();
    ctx.fillStyle = 'rgba(27, 20, 15, 0.85)';
    ctx.strokeStyle = primary.isActivated ? '#fde047' : '#8c6239';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, 250, 62);
    ctx.strokeRect(x, y, 250, 62);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8dcc4';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText(`FREQ: ${rs.frequency} Hz  (Target: ${primary.targetFrequency} Hz)`, x + 10, y + 20);

    // Resonance strength bar
    const barW = 230;
    const barH = 10;
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(x + 10, y + 28, barW, barH);
    ctx.fillStyle = primary.isActivated
      ? '#fde047'
      : primary.isResonating
        ? '#5eead4'
        : '#f59e0b';
    ctx.fillRect(x + 10, y + 28, barW * primary.resonanceStrength, barH);

    ctx.fillStyle = viaductLocked ? '#5eead4' : '#c89d66';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(
      viaductLocked ? 'Q / E: Tune Frequency to Match Target' : 'Lock Viaduct First to Tune Resonance',
      x + 10,
      y + 53
    );
    ctx.restore();
  }

  _drawTensionGauge(ctx, x, y, ts) {
    const w = 160;
    const h = 14;
    const pct = Math.round(ts.tension);

    let barColor = '#5eead4';
    if (ts.isBlocking()) {
      barColor = '#ef4444';
    } else if (ts.tension >= 45) {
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

    // Redline zone (85% - 100%)
    const redStart = startAngle + totalSweep * 0.85;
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
    const remaining = Math.max(
      0,
      ps.config.overloadDuration - ps.redlineTimer
    ).toFixed(1);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText(
      `CRITICAL REDLINE (>85%) — VENTING REQUIRED (${remaining}s)`,
      canvasWidth / 2,
      48
    );
    ctx.restore();
  }
}
