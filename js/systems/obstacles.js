/**
 * ObstacleSystem
 * Single source of truth for moving target nodes, sliding mechanical shutters,
 * and rotating gear obstacles. All motion uses delta time and deterministic rules.
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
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

    // 1. Moving / static target nodes
    this.nodes = (level.nodes || []).map((cfg) => ({
      ...cfg,
      baseX: cfg.x,
      baseY: cfg.y,
      x: cfg.x,
      y: cfg.y,
      motionPhase: cfg.motion?.phase ?? 0,
    }));

    // 2. Sliding mechanical shutters
    this.shutters = (level.shutters || []).map((cfg) => {
      const s = {
        ...cfg,
        openX: cfg.openX ?? cfg.x,
        openY: cfg.openY ?? cfg.y - (cfg.travel ?? 90),
        closedX: cfg.closedX ?? cfg.x,
        closedY: cfg.closedY ?? cfg.y,
        speed: cfg.speed ?? 1.2,
        openThreshold: cfg.openThreshold ?? 0.55,
        phase: cfg.phase ?? 0,
        openAmount: 0,
        isOpen: false,
        currentX: cfg.x,
        currentY: cfg.y,
      };
      this._applyShutterState(s);
      return s;
    });

    // 3. Rotating gear obstacles
    this.gears = (level.gears || []).map((cfg) => {
      const g = {
        ...cfg,
        rotationSpeed: cfg.rotationSpeed ?? 1.1,
        safeWindowAngle: cfg.safeWindowAngle ?? 0,
        safeWindowWidth: cfg.safeWindowWidth ?? Math.PI * 0.45,
        phase: cfg.phase ?? 0,
        angle: normalizeAngle(cfg.phase ?? 0),
        isWindowAligned: false,
      };
      g.isWindowAligned =
        angularDiff(g.angle, g.safeWindowAngle) <= g.safeWindowWidth / 2;
      return g;
    });
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    // Update moving targets
    for (const node of this.nodes) {
      const m = node.motion;
      if (!m) continue;
      const speed = m.speed ?? 1;
      node.motionPhase += speed * dt;

      const wave = Math.sin(node.motionPhase);
      const rx = m.rangeX ?? 0;
      const ry = m.rangeY ?? 0;

      if (m.axis === 'x' || m.axis === 'both') {
        node.x = clamp(node.baseX + wave * rx, node.baseX - rx, node.baseX + rx);
      }
      if (m.axis === 'y' || m.axis === 'both') {
        node.y = clamp(node.baseY + wave * ry, node.baseY - ry, node.baseY + ry);
      }
    }

    // Update sliding shutters
    for (const s of this.shutters) {
      s.phase += s.speed * dt;
      this._applyShutterState(s);
    }

    // Update rotating gears
    for (const g of this.gears) {
      g.phase += g.rotationSpeed * dt;
      g.angle = normalizeAngle(g.phase);
      g.isWindowAligned =
        angularDiff(g.angle, g.safeWindowAngle) <= g.safeWindowWidth / 2;
    }
  }

  _applyShutterState(s) {
    s.openAmount = (Math.sin(s.phase) + 1) * 0.5; // 0 = closed, 1 = open
    s.isOpen = s.openAmount >= s.openThreshold;
    s.currentX = s.closedX + (s.openX - s.closedX) * s.openAmount;
    s.currentY = s.closedY + (s.openY - s.closedY) * s.openAmount;
  }

  getNode(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }

  /**
   * Checks if a ray (origin ox, oy, unit dir dx, dy) hits a closed shutter or misaligned gear.
   * Returns { dist, kind, id } for the closest hit, or null.
   */
  raycastObstacles(ox, oy, dx, dy, maxDist = 1400) {
    let closest = null;

    for (const s of this.shutters) {
      if (s.isOpen) continue;
      const dist = this._rayRectIntersect(
        ox,
        oy,
        dx,
        dy,
        s.closedX,
        s.closedY,
        s.width,
        s.height
      );
      if (dist !== null && dist <= maxDist && (!closest || dist < closest.dist)) {
        closest = { dist, kind: 'shutter', id: s.id };
      }
    }

    for (const g of this.gears) {
      if (g.isWindowAligned) continue;
      const dist = this._rayCircleIntersect(ox, oy, dx, dy, g.x, g.y, g.radius);
      if (dist !== null && dist <= maxDist && (!closest || dist < closest.dist)) {
        closest = { dist, kind: 'gear', id: g.id };
      }
    }

    return closest;
  }

  /**
   * Checks if a finite line segment (x1, y1) -> (x2, y2) is blocked by
   * any closed shutter or misaligned gear.
   */
  isSegmentBlocked(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return false;
    const hit = this.raycastObstacles(x1, y1, dx / len, dy / len, len);
    return hit !== null && hit.dist <= len;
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
