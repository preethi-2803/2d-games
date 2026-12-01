/**
 * ViaductSystem
 * Computes straight laser raycasts from the theodolite, checks intersection
 * with target nodes and workshop benches, and locks successful viaducts.
 */

export class ViaductSystem {
  constructor(level) {
    this.level = level;
    this.lockedViaduct = null;
    this.activeBeam = null;
    this.missTimer = 0;
    this.missReason = '';
  }

  reset(level) {
    this.level = level;
    this.lockedViaduct = null;
    this.activeBeam = null;
    this.missTimer = 0;
    this.missReason = '';
  }

  update(dt) {
    if (this.missTimer > 0) {
      this.missTimer = Math.max(0, this.missTimer - dt);
    }
    if (this.activeBeam) {
      this.activeBeam.timer -= dt;
      if (this.activeBeam.timer <= 0) {
        this.activeBeam = null;
      }
    }
  }

  /**
   * Fires a straight ray from the theodolite and checks for node/bench/string hits.
   * @param {import('./theodolite.js').TheodoliteSystem} theodolite
   * @param {import('./tension.js').TensionSystem|null} tensionSystem
   * @returns {boolean} true if a viaduct was locked
   */
  fire(theodolite, tensionSystem = null) {
    if (this.lockedViaduct) return false;

    const dir = theodolite.getDirection();
    const ox = theodolite.x;
    const oy = theodolite.y;
    const maxDist = 1400;

    let closestDist = maxDist;
    let hitNode = null;
    let blockedByString = false;

    // 1. Check ray-circle intersection against target nodes (with slight tolerance)
    for (const node of this.level.nodes) {
      const hitRadius = node.radius + 6;
      const dist = this._rayCircleIntersect(ox, oy, dir.x, dir.y, node.x, node.y, hitRadius);
      if (dist !== null && dist < closestDist) {
        closestDist = dist;
        hitNode = node;
      }
    }

    // 2. Check ray-AABB intersection against benches
    for (const bench of this.level.benches) {
      const dist = this._rayRectIntersect(
        ox,
        oy,
        dir.x,
        dir.y,
        bench.x,
        bench.y,
        bench.width,
        bench.height
      );
      if (dist !== null && dist < closestDist) {
        closestDist = dist;
        hitNode = null;
      }
    }

    // 3. Check ray-segment intersection against active blocking strings (>70% tension)
    if (tensionSystem) {
      for (const seg of tensionSystem.getBlockingSegments()) {
        const dist = this._raySegmentIntersect(ox, oy, dir.x, dir.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (dist !== null && dist < closestDist) {
          closestDist = dist;
          hitNode = null;
          blockedByString = true;
        }
      }
    }

    const endX = hitNode ? hitNode.x : ox + dir.x * closestDist;
    const endY = hitNode ? hitNode.y : oy + dir.y * closestDist;

    if (hitNode) {
      this.lockedViaduct = {
        x1: ox,
        y1: oy,
        x2: hitNode.x,
        y2: hitNode.y,
        nodeId: hitNode.id,
      };
      this.activeBeam = {
        x1: ox,
        y1: oy,
        x2: endX,
        y2: endY,
        hit: true,
        timer: 0.25,
      };
      this.missTimer = 0;
      this.missReason = '';
      return true;
    }

    this.activeBeam = {
      x1: ox,
      y1: oy,
      x2: endX,
      y2: endY,
      hit: false,
      timer: 0.22,
    };
    this.missTimer = 0.85;
    this.missReason = blockedByString
      ? 'BEAM BLOCKED BY DISSONANT STRING (>70%)'
      : 'ALIGNMENT MISSED — Adjust Aim & Retry';
    return false;
  }

  _raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;

    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t > 0 && u >= 0 && u <= 1) return t;
    return null;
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
