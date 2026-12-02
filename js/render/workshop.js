/**
 * WorkshopRenderer
 * Draws the parallax steampunk workshop backgrounds, benches/platforms,
 * rotating gears, timed shutters, steam traps, acoustic strings/soundboards,
 * tuning stations, collectibles, doors, checkpoints, exit core, and animated player.
 */

export class WorkshopRenderer {
  render(ctx, level, gameView) {
    const {
      player,
      obstacles,
      resonance,
      camera,
      elapsedTime,
      collectedIds,
      activatedCheckpoints,
      nearbyPrompt,
      tutorialHint,
      playerHasPartFn,
      playerHasKeyFn,
    } = gameView;

    this._drawParallaxBackground(ctx, 1200, 700, camera, elapsedTime);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    this._drawChasmBackdrop(ctx, level.worldWidth, level.worldHeight);
    this._drawPlatforms(ctx, obstacles?.platforms || []);
    this._drawAcousticLinks(ctx, resonance, elapsedTime);
    this._drawSoundboards(ctx, level.soundboards, resonance);
    this._drawNodes(ctx, obstacles?.nodes || [], resonance, elapsedTime);
    this._drawTuningStations(ctx, resonance, elapsedTime);
    this._drawInteractables(ctx, level.interactables || [], resonance?.activatedMechanisms);
    this._drawCheckpoints(ctx, level.checkpoints || [], activatedCheckpoints, elapsedTime);
    this._drawShutters(ctx, obstacles?.shutters || []);
    this._drawGears(ctx, obstacles?.gears || []);
    this._drawSteamTraps(ctx, obstacles?.steamTraps || [], elapsedTime);
    this._drawDoors(ctx, obstacles?.doors || [], playerHasKeyFn);
    this._drawExitGate(ctx, level.exit, obstacles?.doors || [], elapsedTime);
    this._drawCollectibles(ctx, level.collectibles || [], collectedIds, elapsedTime);
    this._drawPlayer(ctx, player, elapsedTime);

    if (tutorialHint) {
      this._drawWorldPrompt(ctx, tutorialHint.x, tutorialHint.y, tutorialHint.text, '#fde047');
    }
    if (nearbyPrompt) {
      this._drawWorldPrompt(ctx, nearbyPrompt.x, nearbyPrompt.y, nearbyPrompt.text, nearbyPrompt.color || '#5eead4');
    }

    ctx.restore();

    // Level 8 Dark Workshop warm lantern shadow mask
    if (level.isDark) {
      this._drawDarknessOverlay(ctx, level, player, camera, collectedIds);
    }
  }

  _drawParallaxBackground(ctx, vw, vh, camera, elapsedTime) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, vh);
    bgGrad.addColorStop(0, '#130e0b');
    bgGrad.addColorStop(0.6, '#211812');
    bgGrad.addColorStop(1, '#0e0a08');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, vw, vh);

    // Layer 1 (far clockwork arches & silhouette gears, 0.25x parallax)
    const farShift = -(camera.x * 0.22) % 320;
    ctx.save();
    for (let x = farShift - 320; x < vw + 320; x += 320) {
      ctx.strokeStyle = 'rgba(140, 98, 57, 0.14)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 30, vh);
      ctx.lineTo(x + 30, 170);
      ctx.arc(x + 160, 170, 130, Math.PI, 0);
      ctx.lineTo(x + 290, vh);
      ctx.stroke();

      // Distant slowly turning background cog
      ctx.save();
      ctx.translate(x + 160, 230);
      ctx.rotate(elapsedTime * 0.18);
      ctx.strokeStyle = 'rgba(168, 122, 68, 0.11)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.stroke();
      for (let t = 0; t < 8; t++) {
        const a = (t / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // Layer 2 (mid pipes & warm hanging workshop lamps, 0.5x parallax)
    const midShift = -(camera.x * 0.45) % 420;
    ctx.fillStyle = '#261b13';
    ctx.fillRect(0, 56, vw, 8);
    for (let lx = midShift - 200; lx < vw + 420; lx += 420) {
      ctx.fillStyle = '#4a3321';
      ctx.fillRect(lx - 3, 64, 6, 36);
      const glow = ctx.createRadialGradient(lx, 108, 6, lx, 160, 145);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.13)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 145, 76, 290, 240);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(lx, 104, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawChasmBackdrop(ctx, w, h) {
    ctx.strokeStyle = 'rgba(168, 122, 68, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  _drawPlatforms(ctx, platforms) {
    for (const p of platforms) {
      if (!p.active && p.revealProgress <= 0) {
        // Faint dashed outline showing where a puzzle bridge will materialize
        if (p.appearsWhenActivated) {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x, p.y, p.width, p.height);
          ctx.restore();
        }
        continue;
      }

      ctx.save();
      if (p.kind === 'puzzle') {
        ctx.globalAlpha = Math.max(0.2, p.revealProgress);
        ctx.fillStyle = 'rgba(20, 83, 75, 0.88)';
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2.5;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeRect(p.x, p.y, p.width, p.height);
        ctx.restore();
        continue;
      }

      if (p.kind === 'moving') {
        // Track rail behind moving platform
        if (p.motion) {
          const rx = p.motion.axis === 'x' || p.motion.axis === 'both' ? (p.motion.rangeX ?? 0) : 0;
          const ry = p.motion.axis === 'y' || p.motion.axis === 'both' ? (p.motion.rangeY ?? 0) : 0;
          ctx.strokeStyle = 'rgba(212, 162, 89, 0.28)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(p.baseX + p.width / 2 - rx, p.baseY + p.height / 2 - ry);
          ctx.lineTo(p.baseX + p.width / 2 + rx, p.baseY + p.height / 2 + ry);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = '#3c4b47';
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeRect(p.x, p.y, p.width, p.height);
        ctx.fillStyle = '#d4a259';
        ctx.beginPath();
        ctx.arc(p.x + 12, p.y + p.height / 2, 3, 0, Math.PI * 2);
        ctx.arc(p.x + p.width - 12, p.y + p.height / 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (p.kind === 'bench') {
        const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.height);
        grad.addColorStop(0, '#4c3422');
        grad.addColorStop(1, '#22160e');
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.width, p.height);

        ctx.fillStyle = '#8c6239';
        ctx.fillRect(p.x, p.y, p.width, 10);
        ctx.fillStyle = '#d4a259';
        ctx.fillRect(p.x, p.y, p.width, 3);

        ctx.fillStyle = '#e8dcc4';
        for (let rx = p.x + 20; rx < p.x + p.width - 12; rx += 56) {
          ctx.beginPath();
          ctx.arc(rx, p.y + 6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'broken') {
        ctx.fillStyle = '#5a3a22';
        ctx.strokeStyle = '#a87846';
        ctx.lineWidth = 2;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeRect(p.x, p.y, p.width, p.height);
        // Jagged wood fracture marks at edges
        ctx.strokeStyle = '#23160d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 14, p.y);
        ctx.lineTo(p.x + 20, p.y + p.height);
        ctx.moveTo(p.x + p.width - 18, p.y);
        ctx.lineTo(p.x + p.width - 12, p.y + p.height);
        ctx.stroke();
      } else {
        // Wooden loft / one-way plank
        ctx.fillStyle = '#523823';
        ctx.strokeStyle = p.oneWay ? '#c89d66' : '#8c6239';
        ctx.lineWidth = 2;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeRect(p.x, p.y, p.width, p.height);
        if (p.oneWay) {
          ctx.fillStyle = '#e8dcc4';
          ctx.fillRect(p.x, p.y, p.width, 2);
        }
      }
      ctx.restore();
    }
  }

  _drawAcousticLinks(ctx, resonance, elapsedTime) {
    if (!resonance || !Array.isArray(resonance.acousticLinks)) return;

    for (const link of resonance.acousticLinks) {
      ctx.save();
      if (link.isBroken) {
        const mx = (link.x1 + link.x2) / 2;
        const my = (link.y1 + link.y2) / 2;
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(link.x1, link.y1);
        ctx.lineTo(mx - 12, my - 4);
        ctx.moveTo(mx + 12, my + 4);
        ctx.lineTo(link.x2, link.y2);
        ctx.stroke();

        // Broken coil highlight node
        ctx.setLineDash([]);
        ctx.fillStyle = '#7f1d1d';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (!link.active || link.signal <= 0) {
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = link.blockedByObstacle
          ? 'rgba(239, 68, 68, 0.55)'
          : 'rgba(180, 130, 75, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(link.x1, link.y1);
        ctx.lineTo(link.x2, link.y2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const dx = link.x2 - link.x1;
      const dy = link.y2 - link.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const amp = 3 + link.signal * 6;

      ctx.strokeStyle = 'rgba(94, 234, 212, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const env = Math.sin(t * Math.PI);
        const wave = Math.sin(t * Math.PI * 6 - elapsedTime * 11) * amp * env;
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
    if (!Array.isArray(soundboards)) return;
    for (const sb of soundboards) {
      const sig = resonance?.soundboardSignals?.get(sb.id) ?? 0;
      const isDisabled = sb.enabled === false;
      const isActive = !isDisabled && sig > 0;
      ctx.save();
      ctx.fillStyle = isDisabled ? '#1b140f' : '#3a2819';
      ctx.strokeStyle = isDisabled ? '#5c4028' : isActive ? '#5eead4' : '#d4a259';
      ctx.lineWidth = isActive ? 2.8 : 2;
      ctx.fillRect(sb.x, sb.y, sb.width, sb.height);
      ctx.strokeRect(sb.x, sb.y, sb.width, sb.height);

      ctx.beginPath();
      ctx.moveTo(sb.x + 8, sb.y + sb.height - 8);
      ctx.lineTo(sb.x + sb.width - 8, sb.y + 8);
      ctx.strokeStyle = isDisabled ? '#4a3828' : isActive ? '#fde047' : '#c89d66';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isDisabled ? '#7c6652' : '#e8dcc4';
      ctx.font = 'bold 9px "Segoe UI", sans-serif';
      ctx.fillText(isDisabled ? 'OFFLINE' : isActive ? `${Math.round(sig * 100)}%` : 'BOARD', sb.x + sb.width / 2, sb.y + sb.height - 4);
      ctx.restore();
    }
  }

  _drawNodes(ctx, nodes, resonance, elapsedTime) {
    for (const n of nodes) {
      const st = resonance?.getTargetState(n.id);
      const active = Boolean(st?.isActivated);
      const pulse = 1 + Math.sin(elapsedTime * 5) * 0.1;

      ctx.save();
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius * pulse, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(94, 234, 212, 0.28)' : 'rgba(212, 162, 89, 0.18)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = active ? '#5eead4' : '#d4a259';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(n.x, n.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#fde047' : '#c89d66';
      ctx.fill();
      ctx.restore();
    }
  }

  _drawTuningStations(ctx, resonance, elapsedTime) {
    if (!resonance || !Array.isArray(resonance.stations)) return;
    for (const st of resonance.stations) {
      const targetState = resonance.getTargetState(st.linkedMechanismId);
      const activated = Boolean(targetState?.isActivated);
      const isOpen = resonance.activeStationId === st.id;

      ctx.save();
      // Pedestal console body
      ctx.fillStyle = '#2d2118';
      ctx.strokeStyle = activated ? '#5eead4' : isOpen ? '#fde047' : '#d4a259';
      ctx.lineWidth = isOpen ? 3 : 2;
      ctx.fillRect(st.x, st.y, st.width, st.height);
      ctx.strokeRect(st.x, st.y, st.width, st.height);

      // Brass tuning dial on console front
      const cx = st.x + st.width / 2;
      const cy = st.y + 22;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#18110c';
      ctx.fill();
      ctx.strokeStyle = activated ? '#5eead4' : '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating indicator needle matching current station frequency
      const ratio = (st.frequency - 200) / 600;
      const ang = -Math.PI * 0.75 + ratio * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle glowing antenna beacon above console
      const glowAlpha = activated ? 0.85 : 0.4 + Math.sin(elapsedTime * 4) * 0.2;
      ctx.fillStyle = activated
        ? `rgba(94, 234, 212, ${glowAlpha})`
        : `rgba(253, 224, 71, ${glowAlpha})`;
      ctx.beginPath();
      ctx.arc(cx, st.y - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = activated ? '#5eead4' : '#fde047';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.fillText(activated ? 'SYNCED' : `${Math.round(st.targetFrequency)}Hz`, cx, st.y + st.height - 6);
      ctx.restore();
    }
  }

  _drawInteractables(ctx, interactables, activatedMechanisms = new Set()) {
    for (const item of interactables) {
      const done = activatedMechanisms?.has(item.activatesMechanismId);
      ctx.save();
      ctx.fillStyle = done ? '#1e3a34' : '#4a2b1c';
      ctx.strokeStyle = done ? '#5eead4' : '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(item.x, item.y + 16, item.width, item.height - 16);
      ctx.strokeRect(item.x, item.y + 16, item.width, item.height - 16);

      // Valve wheel on top
      const cx = item.x + item.width / 2;
      const cy = item.y + 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.strokeStyle = done ? '#5eead4' : '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = done ? '#5eead4' : '#fde047';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.fillText(done ? 'SHUT OFF' : 'VALVE', cx, item.y + item.height + 13);
      ctx.restore();
    }
  }

  _drawCheckpoints(ctx, checkpoints, activatedCheckpoints, elapsedTime) {
    for (const cp of checkpoints) {
      const active = activatedCheckpoints.has(cp.id);
      ctx.save();
      // Pedestal post
      ctx.fillStyle = '#4a3525';
      ctx.strokeStyle = active ? '#5eead4' : '#8c6239';
      ctx.lineWidth = 2;
      ctx.fillRect(cp.x - 4, cp.y, 8, 52);
      ctx.strokeRect(cp.x - 4, cp.y, 8, 52);

      // Tuning-fork lantern crystal
      const bob = active ? Math.sin(elapsedTime * 4) * 2 : 0;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y - 6 + bob, 11, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(94, 234, 212, 0.35)' : 'rgba(140, 98, 57, 0.25)';
      ctx.fill();
      ctx.strokeStyle = active ? '#5eead4' : '#c89d66';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#5eead4' : '#8c6239';
      ctx.font = 'bold 9px "Segoe UI", sans-serif';
      ctx.fillText(active ? 'SAVED' : 'CHECKPT', cp.x, cp.y + 64);
      ctx.restore();
    }
  }

  _drawShutters(ctx, shutters) {
    for (const s of shutters) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = s.isOpen ? 'rgba(94, 234, 212, 0.35)' : 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.closedX, s.closedY, s.width, s.height);
      ctx.setLineDash([]);

      ctx.fillStyle = s.isWarning ? '#5c4b1e' : s.isOpen ? '#243a32' : '#5c261f';
      ctx.strokeStyle = s.isWarning ? '#fde047' : s.isOpen ? '#5eead4' : '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.fillRect(s.currentX, s.currentY, s.width, s.height);
      ctx.strokeRect(s.currentX, s.currentY, s.width, s.height);

      ctx.textAlign = 'center';
      ctx.fillStyle = s.isWarning ? '#fde047' : s.isOpen ? '#5eead4' : '#fca5a5';
      ctx.font = 'bold 9px "Segoe UI", sans-serif';
      ctx.fillText(
        s.isWarning ? 'CLOSING!' : s.isOpen ? 'OPEN' : 'SHUT',
        s.closedX + s.width / 2,
        s.closedY - 6
      );
      ctx.restore();
    }
  }

  _drawGears(ctx, gears) {
    for (const g of gears) {
      ctx.save();
      ctx.translate(g.x, g.y);

      if (!g.isDisabled) {
        // Warning danger ring
        ctx.beginPath();
        ctx.arc(0, 0, g.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = g.isWindowAligned
          ? 'rgba(94, 234, 212, 0.3)'
          : g.isWarning
            ? 'rgba(253, 224, 71, 0.5)'
            : 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.rotate(g.angle);

      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = g.isDisabled ? '#222826' : '#3a2318';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = g.isDisabled ? '#5eead4' : '#ef4444';
      ctx.stroke();

      // Safe alignment wedge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, g.radius - 2, g.safeWindowAngle - g.safeWindowWidth / 2, g.safeWindowAngle + g.safeWindowWidth / 2);
      ctx.closePath();
      ctx.fillStyle = g.isDisabled ? 'rgba(94, 234, 212, 0.35)' : 'rgba(253, 224, 71, 0.22)';
      ctx.fill();

      // Gear teeth
      const toothCount = 12;
      for (let i = 0; i < toothCount; i++) {
        const a = (i / toothCount) * Math.PI * 2;
        ctx.fillStyle = g.isDisabled ? '#5eead4' : '#d4a259';
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(g.radius - 2, -4, 7, 8);
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#e8dcc4';
      ctx.fill();
      ctx.restore();
    }
  }

  _drawSteamTraps(ctx, traps, elapsedTime) {
    for (const st of traps) {
      ctx.save();
      const baseX = st.x + st.width / 2;
      const baseY = st.y + st.height;

      // Brass vent manifold nozzle at floor
      ctx.fillStyle = '#3b2c22';
      ctx.strokeStyle = st.isDisabled ? '#5eead4' : st.state === 'active' ? '#ef4444' : st.state === 'warning' ? '#fde047' : '#8c6239';
      ctx.lineWidth = 2;
      ctx.fillRect(st.x + 4, baseY - 12, st.width - 8, 12);
      ctx.strokeRect(st.x + 4, baseY - 12, st.width - 8, 12);

      if (st.state === 'warning' && !st.isDisabled) {
        const flicker = 0.4 + Math.abs(Math.sin(elapsedTime * 18)) * 0.5;
        ctx.strokeStyle = `rgba(253, 224, 71, ${flicker})`;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(st.x + 4, st.y, st.width - 8, st.height - 12);
        ctx.setLineDash([]);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px "Segoe UI", sans-serif';
        ctx.fillText('PRESSURE!', baseX, st.y - 4);
      } else if (st.state === 'active' && !st.isDisabled) {
        const jetGrad = ctx.createLinearGradient(0, baseY - 12, 0, st.y);
        jetGrad.addColorStop(0, 'rgba(248, 250, 252, 0.75)');
        jetGrad.addColorStop(1, 'rgba(226, 232, 240, 0.15)');
        ctx.fillStyle = jetGrad;
        ctx.fillRect(st.x + 6, st.y, st.width - 12, st.height - 12);
      }
      ctx.restore();
    }
  }

  _drawDoors(ctx, doors, playerHasKeyFn) {
    for (const d of doors) {
      const slideY = d.height * d.openProgress;
      ctx.save();
      // Frame
      ctx.strokeStyle = d.isOpen ? '#5eead4' : '#d4a259';
      ctx.lineWidth = 2;
      ctx.strokeRect(d.x - 2, d.y - 2, d.width + 4, d.height + 4);

      if (d.openProgress < 1) {
        const visibleH = d.height - slideY;
        ctx.fillStyle = '#3b2416';
        ctx.fillRect(d.x, d.y, d.width, visibleH);
        ctx.strokeStyle = d.requiresMechanismId ? '#38bdf8' : '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.width, visibleH);

        // Lock emblem in center of door
        if (visibleH > 32) {
          const cx = d.x + d.width / 2;
          const cy = d.y + visibleH / 2;
          const hasKey = !d.requiresKeyId || (playerHasKeyFn && playerHasKeyFn(d.requiresKeyId));
          ctx.fillStyle = hasKey && !d.requiresMechanismId ? '#5eead4' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  _drawExitGate(ctx, exit, doors, elapsedTime) {
    if (!exit) return;
    const exitLocked = doors.some((d) => d.isExitDoor && !d.isOpen);
    const cx = exit.x + exit.width / 2;
    const cy = exit.y + exit.height / 2;

    ctx.save();
    // Steampunk portal archway
    ctx.fillStyle = exitLocked ? '#1f1611' : '#132d29';
    ctx.strokeStyle = exitLocked ? '#8c6239' : '#5eead4';
    ctx.lineWidth = 3;
    ctx.fillRect(exit.x, exit.y, exit.width, exit.height);
    ctx.strokeRect(exit.x, exit.y, exit.width, exit.height);

    if (!exitLocked) {
      const pulse = 18 + Math.sin(elapsedTime * 5) * 4;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, pulse + 14);
      g.addColorStop(0, 'rgba(94, 234, 212, 0.85)');
      g.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse + 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = exitLocked ? '#c89d66' : '#fde047';
    ctx.font = 'bold 10px "Segoe UI", sans-serif';
    ctx.fillText(exitLocked ? 'LOCKED' : 'EXIT', cx, exit.y - 7);
    ctx.restore();
  }

  _drawCollectibles(ctx, collectibles, collectedIds, elapsedTime) {
    for (const c of collectibles) {
      if (collectedIds.has(c.id)) continue;
      const bob = Math.sin(elapsedTime * 4 + c.x * 0.02) * 4;
      const cx = c.x;
      const cy = c.y + bob;

      ctx.save();
      if (c.kind === 'note') {
        // Musical eighth-note drawn cleanly in vector canvas
        ctx.fillStyle = '#5eead4';
        ctx.strokeStyle = '#e8dcc4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx - 3, cy + 5, 6.5, 4.5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 3, cy + 4);
        ctx.lineTo(cx + 3, cy - 10);
        ctx.quadraticCurveTo(cx + 12, cy - 8, cx + 10, cy - 2);
        ctx.stroke();
      } else if (c.kind === 'key') {
        // Brass Key
        ctx.strokeStyle = '#fde047';
        ctx.fillStyle = '#d4a259';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx - 6, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 13, cy);
        ctx.lineTo(cx + 13, cy + 5);
        ctx.moveTo(cx + 8, cy);
        ctx.lineTo(cx + 8, cy + 4);
        ctx.stroke();
      } else if (c.kind === 'part') {
        // Brass String Coil / Mechanical Part
        ctx.strokeStyle = '#fb923c';
        ctx.fillStyle = '#7c2d12';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.stroke();
      } else {
        // Hidden Secret Relic (Diamond Brass Star)
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 11);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawPlayer(ctx, player, elapsedTime) {
    if (!player) return;
    if (player.invulnTimer > 0 && Math.floor(elapsedTime * 16) % 2 === 0) {
      // Damage invulnerability blink
      ctx.save();
      ctx.globalAlpha = 0.45;
    } else {
      ctx.save();
    }

    const cx = player.x + player.width / 2;
    const by = player.y + player.height;
    const isMoving = player.state === 'run';
    const swing = isMoving ? Math.sin(player.animTime * 16) * 6 : 0;
    const armSwing = isMoving ? -swing * 0.8 : player.state === 'jump' ? -5 : 2;
    const bob = isMoving ? Math.abs(Math.cos(player.animTime * 16)) * -2.5 : 0;

    ctx.translate(cx, by + bob);
    ctx.scale(player.facing, 1);

    // Legs
    ctx.strokeStyle = '#2d2118';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 - swing, -2);
    ctx.moveTo(4, -14);
    ctx.lineTo(4 + swing, -2);
    ctx.stroke();

    // Engineer leather coat torso
    ctx.fillStyle = player.hurtFlashTimer > 0 ? '#ef4444' : '#8c4b2d';
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -32, 20, 19);
    ctx.strokeRect(-10, -32, 20, 19);

    // Brass backpack / acoustic tank
    ctx.fillStyle = '#c89d66';
    ctx.fillRect(-14, -30, 5, 14);

    // Head & Brass Goggles
    ctx.fillStyle = '#f3d6b6';
    ctx.beginPath();
    ctx.arc(0, -39, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Aviator cap + brass goggles
    ctx.fillStyle = '#4a3222';
    ctx.beginPath();
    ctx.arc(0, -41, 8.8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(4, -39, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf fluttering behind when moving/jumping
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.lineTo(-14 - (isMoving ? 4 : 0), -30 + Math.sin(elapsedTime * 10) * 2);
    ctx.stroke();

    // Arm
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, -28);
    ctx.lineTo(8, -19 + armSwing);
    ctx.stroke();

    ctx.restore();
  }

  _drawWorldPrompt(ctx, x, y, text, color) {
    ctx.save();
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    const w = Math.max(120, ctx.measureText(text).width + 20);
    ctx.fillStyle = 'rgba(18, 13, 10, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.fillRect(x - w / 2, y - 26, w, 24);
    ctx.strokeRect(x - w / 2, y - 26, w, 24);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y - 10);
    ctx.restore();
  }

  _drawDarknessOverlay(ctx, level, player, camera, collectedIds) {
    ctx.save();
    const px = player.x + player.width / 2 - camera.x;
    const py = player.y + player.height / 2 - camera.y;

    // Soft radial vignette darkening outside lantern & player halo
    const grad = ctx.createRadialGradient(px, py, 95, px, py, 440);
    grad.addColorStop(0, 'rgba(8, 6, 4, 0)');
    grad.addColorStop(0.55, 'rgba(8, 6, 4, 0.35)');
    grad.addColorStop(1, 'rgba(6, 4, 3, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 700);

    // Warm light pools on world lamps
    for (const lamp of level.lamps || []) {
      const lx = lamp.x - camera.x;
      const ly = lamp.y - camera.y;
      if (lx < -300 || lx > 1500) continue;
      const lg = ctx.createRadialGradient(lx, ly, 12, lx, ly, lamp.radius || 200);
      lg.addColorStop(0, 'rgba(253, 224, 71, 0.16)');
      lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lamp.radius || 200, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
