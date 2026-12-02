/**
 * WorkshopRenderer
 * Draws the 2D side-view steampunk acoustic workshop:
 * background, chasm, wooden/metal benches, target node, and brass theodolite rig.
 */

export class WorkshopRenderer {
  render(ctx, level, theodolite, viaduct = null, tension = null, resonance = null, elapsedTime = 0, obstacles = null) {
    this._drawBackground(ctx, level.worldWidth, level.worldHeight);
    this._drawChasm(ctx, level.chasm, level.worldHeight);
    this._drawBenches(ctx, level.benches);
    this._drawAcousticLinks(ctx, resonance, elapsedTime);
    this._drawSoundboards(ctx, level.soundboards, resonance);
    this._drawStrings(ctx, tension);
    this._drawShutters(ctx, obstacles);
    this._drawGears(ctx, obstacles);
    const liveNodes = obstacles ? obstacles.nodes : level.nodes;
    this._drawNodes(ctx, liveNodes, level.benches, viaduct, resonance, elapsedTime);
    this._drawTheodolite(ctx, theodolite);
  }

  _drawBackground(ctx, w, h) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#16110d');
    bgGrad.addColorStop(0.65, '#241b14');
    bgGrad.addColorStop(1, '#120d0a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle steampunk blueprint grid
    ctx.strokeStyle = 'rgba(168, 122, 68, 0.09)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x <= w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Overhead acoustic workshop beam & pipes
    ctx.fillStyle = '#2d2219';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#7c5832';
    ctx.fillRect(0, 28, w, 4);

    // Subtle ambient steampunk pipes & warm hanging lamp glow
    ctx.fillStyle = '#3a2a1d';
    ctx.fillRect(0, 62, w, 5);
    ctx.fillStyle = '#5c4028';
    for (let px = 180; px < w; px += 420) {
      ctx.fillRect(px - 4, 32, 8, 35);
      const lampGlow = ctx.createRadialGradient(px, 76, 6, px, 140, 150);
      lampGlow.addColorStop(0, 'rgba(251, 191, 36, 0.11)');
      lampGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lampGlow;
      ctx.fillRect(px - 150, 68, 300, 220);
      ctx.fillStyle = '#5c4028';
    }
  }

  _drawChasm(ctx, chasm, worldHeight) {
    const chasmWidth = chasm.xEnd - chasm.xStart;
    const chasmGrad = ctx.createLinearGradient(0, chasm.yTop, 0, worldHeight);
    chasmGrad.addColorStop(0, '#0d0907');
    chasmGrad.addColorStop(1, '#040302');
    ctx.fillStyle = chasmGrad;
    ctx.fillRect(chasm.xStart, chasm.yTop, chasmWidth, worldHeight - chasm.yTop);

    // Subtle depth markers along chasm walls
    ctx.strokeStyle = 'rgba(180, 120, 60, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chasm.xStart, chasm.yTop);
    ctx.lineTo(chasm.xStart, worldHeight);
    ctx.moveTo(chasm.xEnd, chasm.yTop);
    ctx.lineTo(chasm.xEnd, worldHeight);
    ctx.stroke();
  }

  _drawBenches(ctx, benches) {
    for (const bench of benches) {
      // Wooden bench body
      const woodGrad = ctx.createLinearGradient(0, bench.y, 0, bench.y + bench.height);
      woodGrad.addColorStop(0, '#4a3222');
      woodGrad.addColorStop(1, '#261910');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(bench.x, bench.y, bench.width, bench.height);

      // Brass/iron top plate
      ctx.fillStyle = '#8c6239';
      ctx.fillRect(bench.x, bench.y, bench.width, 10);
      ctx.fillStyle = '#c89d66';
      ctx.fillRect(bench.x, bench.y, bench.width, 3);

      // Rivets along top plate
      ctx.fillStyle = '#e8dcc4';
      for (let rx = bench.x + 18; rx < bench.x + bench.width - 10; rx += 42) {
        ctx.beginPath();
        ctx.arc(rx, bench.y + 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawAcousticLinks(ctx, resonance, elapsedTime) {
    if (!resonance || !Array.isArray(resonance.acousticLinks)) return;

    for (const link of resonance.acousticLinks) {
      ctx.save();
      if (!link.active || link.signal <= 0) {
        // Clearly distinguish obstacle/tension-blocked vs disconnected paths
        const isBlocked = Boolean(link.blockedByObstacle || link.isSnapped);
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = isBlocked
          ? 'rgba(239, 68, 68, 0.45)'
          : 'rgba(140, 98, 57, 0.25)';
        ctx.lineWidth = isBlocked ? 2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(link.x1, link.y1);
        ctx.lineTo(link.x2, link.y2);
        ctx.stroke();

        if (isBlocked) {
          const mx = (link.x1 + link.x2) / 2;
          const my = (link.y1 + link.y2) / 2;
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(mx - 6, my - 6);
          ctx.lineTo(mx + 6, my + 6);
          ctx.moveTo(mx + 6, my - 6);
          ctx.lineTo(mx - 6, my + 6);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      // Active acoustic wave propagation; amplitude & opacity show signal strength
      const dx = link.x2 - link.x1;
      const dy = link.y2 - link.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const isStrong = link.signal >= 0.85;
      const amp = 2 + link.signal * 7;
      const alpha = 0.35 + link.signal * 0.55;

      ctx.strokeStyle = isStrong
        ? `rgba(94, 234, 212, ${alpha})`
        : `rgba(245, 158, 11, ${alpha})`;
      ctx.lineWidth = isStrong ? 2.8 : 1.8;
      ctx.beginPath();
      const steps = 32;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const env = Math.sin(t * Math.PI);
        const wave = Math.sin(t * Math.PI * 6 - elapsedTime * 12) * amp * env;
        const px = link.x1 + dx * t + nx * wave;
        const py = link.y1 + dy * t + ny * wave;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawSoundboards(ctx, soundboards, resonance) {
    if (!Array.isArray(soundboards) || soundboards.length === 0) return;

    for (const sb of soundboards) {
      const sig = resonance?.soundboardSignals?.get(sb.id) ?? 0;
      const isDisabled = sb.enabled === false;
      const isActive = !isDisabled && sig > 0;

      ctx.save();
      // Resonator body
      ctx.fillStyle = isDisabled ? '#1b140f' : '#3a2819';
      ctx.strokeStyle = isDisabled
        ? '#5c4028'
        : isActive
          ? '#5eead4'
          : '#d4a259';
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.fillRect(sb.x, sb.y, sb.width, sb.height);
      ctx.strokeRect(sb.x, sb.y, sb.width, sb.height);

      // Angled acoustic reflector plate inside soundboard
      ctx.beginPath();
      ctx.moveTo(sb.x + 8, sb.y + sb.height - 8);
      ctx.lineTo(sb.x + sb.width - 8, sb.y + 8);
      ctx.strokeStyle = isDisabled
        ? 'rgba(140, 98, 57, 0.35)'
        : isActive
          ? `rgba(253, 224, 71, ${0.4 + sig * 0.6})`
          : '#c89d66';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isDisabled ? '#7c6652' : '#e8dcc4';
      ctx.font = 'bold 9px "Segoe UI", sans-serif';
      ctx.fillText(
        isDisabled ? 'OFFLINE' : isActive ? `${Math.round(sig * 100)}%` : 'BOARD',
        sb.x + sb.width / 2,
        sb.y + sb.height - 4
      );
      ctx.restore();
    }
  }

  _drawStrings(ctx, tension) {
    if (!tension || !tension.strings || tension.strings.length === 0) return;

    const t = tension.tension;
    let color = '#5eead4'; // Calm (<45%)
    if (t > tension.config.blockThreshold) {
      color = '#ef4444'; // Critical (>70%, blocking)
    } else if (t >= 45) {
      color = '#f59e0b'; // Warning (45%-70%)
    }

    for (const s of tension.strings) {
      if (s.isSnapped) {
        // Draw faint dashed snapped indicator
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Anchor pins
      ctx.fillStyle = '#d4a259';
      ctx.beginPath();
      ctx.arc(s.x1, s.y1, 4, 0, Math.PI * 2);
      ctx.arc(s.x2, s.y2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Vibrating string
      const amp = (t / 100) * 6;
      const midX = (s.x1 + s.x2) / 2 + Math.sin(tension.elapsed * 32) * amp;
      const midY = (s.y1 + s.y2) / 2;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = t > tension.config.blockThreshold ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.quadraticCurveTo(midX, midY, s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawShutters(ctx, obstacles) {
    if (!obstacles || !obstacles.shutters || obstacles.shutters.length === 0) return;

    for (const s of obstacles.shutters) {
      ctx.save();
      // Guide rail / closed gate zone
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = s.isOpen
        ? 'rgba(94, 234, 212, 0.35)'
        : 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.closedX, s.closedY, s.width, s.height);
      ctx.setLineDash([]);

      // Moving brass shutter plate
      ctx.fillStyle = s.isOpen ? '#2d3b32' : '#5c2b22';
      ctx.strokeStyle = s.isOpen ? '#5eead4' : '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.fillRect(s.currentX, s.currentY, s.width, s.height);
      ctx.strokeRect(s.currentX, s.currentY, s.width, s.height);

      // Diagonal hazard stripes on plate
      ctx.strokeStyle = s.isOpen ? 'rgba(94, 234, 212, 0.35)' : 'rgba(239, 68, 68, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.currentX + 4, s.currentY + 6);
      ctx.lineTo(s.currentX + s.width - 4, s.currentY + s.height - 6);
      ctx.stroke();

      // Open/closed label
      ctx.textAlign = 'center';
      ctx.fillStyle = s.isOpen ? '#5eead4' : '#fca5a5';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.fillText(
        s.isOpen ? 'OPEN' : 'CLOSED',
        s.closedX + s.width / 2,
        s.closedY + s.height + 14
      );
      ctx.restore();
    }
  }

  _drawGears(ctx, obstacles) {
    if (!obstacles || !obstacles.gears || obstacles.gears.length === 0) return;

    for (const g of obstacles.gears) {
      ctx.save();
      ctx.translate(g.x, g.y);

      // Safe alignment target zone marker (fixed reference direction)
      ctx.beginPath();
      ctx.arc(0, 0, g.radius + 7, -0.15, 0.15);
      ctx.strokeStyle = g.isWindowAligned ? '#5eead4' : '#c89d66';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.rotate(g.angle);

      // Gear body
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = g.isWindowAligned ? '#233329' : '#3a2718';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = g.isWindowAligned ? '#5eead4' : '#d4a259';
      ctx.stroke();

      // Safe alignment window sector wedge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(
        0,
        0,
        g.radius - 2,
        g.safeWindowAngle - g.safeWindowWidth / 2,
        g.safeWindowAngle + g.safeWindowWidth / 2
      );
      ctx.closePath();
      ctx.fillStyle = g.isWindowAligned
        ? 'rgba(94, 234, 212, 0.45)'
        : 'rgba(253, 224, 71, 0.25)';
      ctx.fill();

      // Gear teeth around perimeter (skipping safe window)
      const toothCount = 12;
      for (let i = 0; i < toothCount; i++) {
        const a = (i / toothCount) * Math.PI * 2;
        const diff = Math.abs(
          Math.atan2(
            Math.sin(a - g.safeWindowAngle),
            Math.cos(a - g.safeWindowAngle)
          )
        );
        if (diff <= g.safeWindowWidth / 2) continue;
        ctx.fillStyle = '#d4a259';
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(g.radius - 2, -4, 7, 8);
        ctx.restore();
      }

      // Center axle
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#e8dcc4';
      ctx.fill();
      ctx.restore();

      // Gear alignment status label
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = g.isWindowAligned ? '#5eead4' : '#c89d66';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.fillText(
        g.isWindowAligned ? 'ALIGNED' : 'GEAR',
        g.x,
        g.y + g.radius + 18
      );
      ctx.restore();
    }
  }

  _drawNodes(ctx, nodes, benches, viaduct, resonance = null, elapsedTime = 0) {
    for (const node of nodes) {
      // Draw reachable path guide for moving targets
      if (node.motion) {
        const bx = node.baseX ?? node.x;
        const by = node.baseY ?? node.y;
        const rx = node.motion.axis === 'x' || node.motion.axis === 'both' ? (node.motion.rangeX ?? 0) : 0;
        const ry = node.motion.axis === 'y' || node.motion.axis === 'both' ? (node.motion.rangeY ?? 0) : 0;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - rx, by - ry);
        ctx.lineTo(bx + rx, by + ry);
        ctx.stroke();
        ctx.restore();
      }
      const isLocked = viaduct?.lockedViaduct?.nodeId === node.id;
      const targetState = resonance ? resonance.getTargetState(node.id) : null;
      const supportingBench = (benches || []).find(
        (b) => node.x >= b.x && node.x <= b.x + b.width
      );
      const baseY = supportingBench ? supportingBench.y : 470;
      const pedestalTop = node.y + node.radius - 2;
      const pedestalHeight = Math.max(0, baseY - pedestalTop);

      // Mounting pedestal
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(node.x - 6, pedestalTop, 12, pedestalHeight);

      // Harmonic rings when connected to a locked viaduct
      if (isLocked && targetState) {
        const strength = targetState.resonanceStrength;
        const pulse = (Math.sin(elapsedTime * (4 + strength * 6)) + 1) * 0.5;
        const ringRadius = node.radius + 8 + (1 - strength) * 14 + pulse * 4;
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle =
          strength >= targetState.activationThreshold
            ? 'rgba(253, 224, 71, 0.85)'
            : strength > 0
              ? 'rgba(94, 234, 212, 0.65)'
              : 'rgba(245, 158, 11, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Secondary expanding harmonic ripple when resonating
        if (targetState.isResonating) {
          const ripplePhase = (elapsedTime * 1.6) % 1;
          ctx.beginPath();
          ctx.arc(
            node.x,
            node.y,
            node.radius + 6 + ripplePhase * 22,
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = `rgba(94, 234, 212, ${(1 - ripplePhase) * 0.55 * strength})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Lock-in progress arc around the node
        if (targetState.lockProgress > 0) {
          ctx.beginPath();
          ctx.arc(
            node.x,
            node.y,
            node.radius + 6,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * targetState.lockProgress
          );
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Outer brass ring
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#3b2b1d';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isLocked ? '#fbbf24' : '#d4a259';
      ctx.stroke();

      // Inner acoustic core
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = isLocked ? '#fde047' : '#5eead4';
      ctx.fill();
    }
  }

  _drawTheodolite(ctx, theodolite) {
    const { x, y, angle } = theodolite;

    // Tripod / brass base
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x - 18, y + 24);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + 18, y + 24);
    ctx.stroke();

    // Base plate
    ctx.fillStyle = '#c89d66';
    ctx.fillRect(x - 22, y + 21, 44, 5);

    // Protractor arc
    ctx.beginPath();
    ctx.arc(x, y, 22, -Math.PI * 0.45, Math.PI * 0.25);
    ctx.strokeStyle = 'rgba(212, 162, 89, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating transit scope
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Scope barrel
    ctx.fillStyle = '#d4a259';
    ctx.fillRect(-14, -6, 46, 12);
    ctx.fillStyle = '#8c6239';
    ctx.fillRect(24, -8, 10, 16);

    // Lens glow
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(32, -5, 4, 10);

    ctx.restore();

    // Center pivot
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e8dcc4';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5c4028';
    ctx.stroke();
  }
}
