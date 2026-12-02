/**
 * ObstacleSystem
 * Single source of truth for platforms (static, broken, moving, puzzle-revealed),
 * sliding mechanical shutters, rotating gears, cyclic steam traps, and doors.
 * All motion uses delta time and deterministic rules.
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, valueOr(v, min)));
}

function valueOr(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

function normalizeAngle(rad) {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function angularDiff(a, b) {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, Math.PI * 2 - diff);
}

export class ObstacleSystem {
  constructor(level = {}) {
    this.reset(level);
  }

  reset(level = {}) {
    this.level = level;

    // 1. Platforms (solid benches, broken ledges, moving carriers, puzzle bridges)
    this.platforms = (level.platforms || []).map((cfg, idx) => ({
      id: cfg.id || `plat-${idx}`,
      kind: cfg.kind || 'wood', // 'bench' | 'wood' | 'broken' | 'moving' | 'puzzle'
      x: cfg.x,
      y: cfg.y,
      baseX: cfg.x,
      baseY: cfg.y,
      width: cfg.width,
      height: cfg.height ?? 20,
      oneWay: Boolean(cfg.oneWay),
      motion: cfg.motion ? { ...cfg.motion, phase: cfg.motion.phase ?? 0 } : null,
      appearsWhenActivated: cfg.appearsWhenActivated || null,
      active: cfg.appearsWhenActivated ? false : true,
      revealProgress: cfg.appearsWhenActivated ? 0 : 1,
      dx: 0,
      dy: 0,
    }));

    // 2. Sliding mechanical shutters (act as physical gates + acoustic blockers)
    this.shutters = (level.shutters || []).map((cfg, idx) => {
      const s = {
        id: cfg.id || `shutter-${idx}`,
        x: cfg.x,
        y: cfg.y,
        width: cfg.width ?? 24,
        height: cfg.height ?? 110,
        openX: cfg.openX ?? cfg.x,
        openY: cfg.openY ?? cfg.y - (cfg.travel ?? 100),
        closedX: cfg.closedX ?? cfg.x,
        closedY: cfg.closedY ?? cfg.y,
        speed: cfg.speed ?? 1.1,
        openThreshold: cfg.openThreshold ?? 0.45,
        phase: cfg.phase ?? 0,
        openAmount: 0,
        isOpen: false,
        isWarning: false,
        controlledBy: cfg.controlledBy || null, // optional puzzle id holds open permanently
        forcedOpen: false,
        currentX: cfg.x,
        currentY: cfg.y,
      };
      this._applyShutterState(s);
      return s;
    });

    // 3. Rotating gear obstacles
    this.gears = (level.gears || []).map((cfg, idx) => {
      const g = {
        id: cfg.id || `gear-${idx}`,
        x: cfg.x,
        y: cfg.y,
        radius: cfg.radius ?? 44,
        rotationSpeed: cfg.rotationSpeed ?? 1.1,
        safeWindowAngle: cfg.safeWindowAngle ?? 0,
        safeWindowWidth: cfg.safeWindowWidth ?? Math.PI * 0.55,
        phase: cfg.phase ?? 0,
        angle: normalizeAngle(cfg.phase ?? 0),
        hazard: cfg.hazard !== false,
        blocksAcoustic: Boolean(cfg.blocksAcoustic),
        disabledBy: cfg.disabledBy || null,
        isDisabled: false,
        isWindowAligned: false,
        isWarning: false,
      };
      g.isWindowAligned =
        angularDiff(g.angle, g.safeWindowAngle) <= g.safeWindowWidth / 2;
      return g;
    });

    // 4. Steam pressure traps (idle -> warning -> active cycle)
    this.steamTraps = (level.steamTraps || []).map((cfg, idx) => ({
      id: cfg.id || `steam-${idx}`,
      x: cfg.x,
      y: cfg.y,
      width: cfg.width ?? 42,
      height: cfg.height ?? 95,
      direction: cfg.direction || 'up', // 'up' | 'down' | 'right' | 'left'
      cycleDuration: cfg.cycleDuration ?? 4.0,
      warningDuration: cfg.warningDuration ?? 0.9,
      activeDuration: cfg.activeDuration ?? 1.3,
      timer: (cfg.phase ?? 0) % (cfg.cycleDuration ?? 4.0),
      disabledBy: cfg.disabledBy || null,
      isDisabled: false,
      state: 'idle', // 'idle' | 'warning' | 'active'
      justActivated: false,
    }));

    // 5. Locked & acoustic workshop doors
    this.doors = (level.doors || []).map((cfg, idx) => ({
      id: cfg.id || `door-${idx}`,
      x: cfg.x,
      y: cfg.y,
      width: cfg.width ?? 28,
      height: cfg.height ?? 116,
      requiresKeyId: cfg.requiresKeyId || null,
      requiresMechanismId: cfg.requiresMechanismId || null,
      isExitDoor: Boolean(cfg.isExitDoor),
      isOpen: false,
      openProgress: 0,
    }));

    // Backward-compatible target nodes list if referenced by subsystems
    this.nodes = (level.nodes || []).map((cfg) => ({
      ...cfg,
      baseX: cfg.x,
      baseY: cfg.y,
      x: cfg.x,
      y: cfg.y,
      motionPhase: cfg.motion?.phase ?? 0,
    }));
  }

  update(dt, activatedMechanisms = new Set()) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    // Update moving & puzzle-activated platforms
    for (const p of this.platforms) {
      if (p.appearsWhenActivated) {
        p.active = activatedMechanisms.has(p.appearsWhenActivated);
        p.revealProgress = p.active
          ? Math.min(1, p.revealProgress + dt * 2.8)
          : Math.max(0, p.revealProgress - dt * 2.8);
      }
      if (!p.motion) {
        p.dx = 0;
        p.dy = 0;
        continue;
      }
      const prevX = p.x;
      const prevY = p.y;
      const speed = p.motion.speed ?? 1;
      p.motion.phase += speed * dt;
      const wave = Math.sin(p.motion.phase);
      const rx = p.motion.rangeX ?? 0;
      const ry = p.motion.rangeY ?? 0;

      if (p.motion.axis === 'x' || p.motion.axis === 'both') {
        p.x = p.baseX + wave * rx;
      }
      if (p.motion.axis === 'y' || p.motion.axis === 'both') {
        p.y = p.baseY + wave * ry;
      }
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }

    // Update moving acoustic nodes
    for (const node of this.nodes) {
      const m = node.motion;
      if (!m) continue;
      node.motionPhase += (m.speed ?? 1) * dt;
      const wave = Math.sin(node.motionPhase);
      if (m.axis === 'x' || m.axis === 'both') node.x = node.baseX + wave * (m.rangeX ?? 0);
      if (m.axis === 'y' || m.axis === 'both') node.y = node.baseY + wave * (m.rangeY ?? 0);
    }

    // Update sliding shutters
    for (const s of this.shutters) {
      s.forcedOpen = Boolean(s.controlledBy && activatedMechanisms.has(s.controlledBy));
      if (!s.forcedOpen) {
        s.phase += s.speed * dt;
      }
      this._applyShutterState(s);
    }

    // Update rotating gears
    for (const g of this.gears) {
      g.isDisabled = Boolean(g.disabledBy && activatedMechanisms.has(g.disabledBy));
      if (!g.isDisabled) {
        g.phase += g.rotationSpeed * dt;
      }
      g.angle = normalizeAngle(g.phase);
      const diff = angularDiff(g.angle, g.safeWindowAngle);
      g.isWindowAligned = g.isDisabled || diff <= g.safeWindowWidth / 2;
      g.isWarning = !g.isDisabled && diff > g.safeWindowWidth / 2 && diff <= g.safeWindowWidth / 2 + 0.35;
    }

    // Update cyclic steam traps
    for (const st of this.steamTraps) {
      st.justActivated = false;
      st.isDisabled = Boolean(st.disabledBy && activatedMechanisms.has(st.disabledBy));
      if (st.isDisabled) {
        st.state = 'idle';
        continue;
      }
      const prevState = st.state;
      st.timer = (st.timer + dt) % st.cycleDuration;
      const warnStart = st.cycleDuration - st.activeDuration - st.warningDuration;
      const activeStart = st.cycleDuration - st.activeDuration;
      if (st.timer >= activeStart) {
        st.state = 'active';
      } else if (st.timer >= warnStart) {
        st.state = 'warning';
      } else {
        st.state = 'idle';
      }
      if (prevState !== 'active' && st.state === 'active') {
        st.justActivated = true;
      }
    }

    // Update doors
    for (const d of this.doors) {
      if (d.requiresMechanismId && activatedMechanisms.has(d.requiresMechanismId)) {
        d.isOpen = true;
      }
      if (d.isOpen && d.openProgress < 1) {
        d.openProgress = Math.min(1, d.openProgress + dt * 2.5);
      }
    }
  }

  _applyShutterState(s) {
    if (s.forcedOpen) {
      s.openAmount = 1;
      s.isOpen = true;
      s.isWarning = false;
    } else {
      const sinVal = Math.sin(s.phase);
      const cosVal = Math.cos(s.phase);
      s.openAmount = (sinVal + 1) * 0.5;
      s.isOpen = s.openAmount >= s.openThreshold;
      s.isWarning = s.isOpen && cosVal < 0 && s.openAmount <= s.openThreshold + 0.16;
    }
    s.currentX = s.closedX + (s.openX - s.closedX) * s.openAmount;
    s.currentY = s.closedY + (s.openY - s.closedY) * s.openAmount;
  }

  /**
   * Returns all solid & one-way AABB colliders active this frame for player physics.
   */
  getSolidColliders() {
    const out = [];
    for (const p of this.platforms) {
      if (!p.active) continue;
      out.push(p);
    }
    for (const s of this.shutters) {
      if (!s.isOpen) {
        out.push({
          id: s.id,
          x: s.closedX,
          y: s.closedY,
          width: s.width,
          height: s.height,
          oneWay: false,
          active: true,
        });
      }
    }
    for (const d of this.doors) {
      if (!d.isOpen && d.openProgress < 0.7) {
        out.push({
          id: d.id,
          x: d.x,
          y: d.y,
          width: d.width,
          height: d.height,
          oneWay: false,
          active: true,
        });
      }
    }
    return out;
  }

  /**
   * Checks if player AABB touches any active hazard (spinning gear or active steam jet).
   */
  checkPlayerHazard(px, py, pw, ph) {
    for (const g of this.gears) {
      if (g.isDisabled || !g.hazard) continue;
      if (g.isWindowAligned && !g.hazardWhenAligned) continue;
      const closestX = Math.max(px, Math.min(g.x, px + pw));
      const closestY = Math.max(py, Math.min(g.y, py + ph));
      const dist = Math.hypot(g.x - closestX, g.y - closestY);
      if (dist < g.radius - 4) {
        return { kind: 'gear', id: g.id, cx: g.x, cy: g.y };
      }
    }

    for (const st of this.steamTraps) {
      if (st.isDisabled || st.state !== 'active') continue;
      if (
        px < st.x + st.width &&
        px + pw > st.x &&
        py < st.y + st.height &&
        py + ph > st.y
      ) {
        return { kind: 'steam', id: st.id, cx: st.x + st.width / 2, cy: st.y + st.height / 2 };
      }
    }
    return null;
  }

  getNode(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }

  /**
   * Checks if a finite line segment (x1, y1) -> (x2, y2) is blocked by
   * any closed shutter or misaligned blocking gear.
   */
  isSegmentBlocked(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return false;
    const hit = this.raycastObstacles(x1, y1, dx / len, dy / len, len);
    return hit !== null && hit.dist <= len;
  }

  raycastObstacles(ox, oy, dx, dy, maxDist = 1400) {
    let closest = null;

    for (const s of this.shutters) {
      if (s.isOpen) continue;
      const dist = this._rayRectIntersect(
        ox, oy, dx, dy,
        s.closedX, s.closedY, s.width, s.height
      );
      if (dist !== null && dist <= maxDist && (!closest || dist < closest.dist)) {
        closest = { dist, kind: 'shutter', id: s.id };
      }
    }

    for (const g of this.gears) {
      if (!g.blocksAcoustic || g.isWindowAligned) continue;
      const dist = this._rayCircleIntersect(ox, oy, dx, dy, g.x, g.y, g.radius);
      if (dist !== null && dist <= maxDist && (!closest || dist < closest.dist)) {
        closest = { dist, kind: 'gear', id: g.id };
      }
    }

    return closest;
  }

  _rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / 2;
    const t2 = (-b + sqrtDisc) / 2;
    if (t1 > 0) return t1;
    if (t2 > 0) return t2;
    return null;
  }

  _rayRectIntersect(ox, oy, dx, dy, rx, ry, rw, rh) {
    const invDx = dx !== 0 ? 1 / dx : Infinity;
    const invDy = dy !== 0 ? 1 / dy : Infinity;
    const t1 = (rx - ox) * invDx;
    const t2 = (rx + rw - ox) * invDx;
    const t3 = (ry - oy) * invDy;
    const t4 = (ry + rh - oy) * invDy;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax < 0 || tmin > tmax) return null;
    return tmin > 0 ? tmin : tmax;
  }
}
