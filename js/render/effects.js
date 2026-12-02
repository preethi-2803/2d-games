/**
 * EffectsSystem
 * Bounded Canvas particle, steam plume, and screen-shake manager
 * for G1465 – Luthier Theodolite. Uses delta time for all animations.
 */

const MAX_PARTICLES = 180;

export class EffectsSystem {
  constructor() {
    this.particles = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeMagnitude = 0;
    this.overlayFade = 0;
    this._steamAccum = 0;
    this._ambientAccum = 0;
  }

  reset() {
    this.particles.length = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeMagnitude = 0;
    this.overlayFade = 0;
    this._steamAccum = 0;
    this._ambientAccum = 0;
  }

  updateParticles(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
  }

  update(dt, obstacles = null, resonance = null) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    this.updateParticles(dt);

    // Emit subtle steam puffs from warning/active steam traps
    if (obstacles?.steamTraps) {
      this._steamAccum += dt;
      if (this._steamAccum >= 0.08) {
        this._steamAccum = 0;
        for (const st of obstacles.steamTraps) {
          if (st.isDisabled || st.state === 'idle') continue;
          const count = st.state === 'active' ? 2 : 1;
          for (let i = 0; i < count; i++) {
            this.spawnParticle({
              x: st.x + 8 + Math.random() * Math.max(8, st.width - 16),
              y: st.y + st.height - 6,
              vx: (Math.random() - 0.5) * 26,
              vy: st.state === 'active' ? -150 - Math.random() * 80 : -45 - Math.random() * 25,
              gravity: -10,
              size: st.state === 'active' ? 6.5 : 3.2,
              life: st.state === 'active' ? 0.58 : 0.4,
              color: st.state === 'active' ? 'rgba(226, 232, 240, 0.55)' : 'rgba(251, 191, 36, 0.45)',
              kind: 'steam',
            });
          }
        }
      }
    }

    // Subtle gear & tuning resonance sparkles
    this._ambientAccum += dt;
    if (this._ambientAccum >= 0.18) {
      this._ambientAccum = 0;

      if (obstacles?.gears) {
        for (const g of obstacles.gears) {
          if (g.isDisabled || Math.random() >= 0.35) continue;
          this.spawnParticle({
            x: g.x + Math.cos(g.angle) * (g.radius - 3),
            y: g.y + Math.sin(g.angle) * (g.radius - 3),
            vx: (Math.random() - 0.5) * 18,
            vy: -15 - Math.random() * 14,
            gravity: 28,
            size: 2,
            life: 0.35,
            color: g.isWindowAligned ? 'rgba(94, 234, 212, 0.6)' : 'rgba(245, 158, 11, 0.5)',
            kind: 'spark',
          });
        }
      }

      if (resonance?.targets && obstacles) {
        for (const t of resonance.targets.values()) {
          if (!t.isResonating) continue;
          const node = obstacles.getNode(t.id);
          if (!node) continue;
          const a = Math.random() * Math.PI * 2;
          this.spawnParticle({
            x: node.x + Math.cos(a) * node.radius,
            y: node.y + Math.sin(a) * node.radius,
            vx: Math.cos(a) * 20,
            vy: Math.sin(a) * 20,
            gravity: 0,
            size: 2.4,
            life: 0.42,
            color: t.isActivated || t.lockProgress > 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(94, 234, 212, 0.65)',
            kind: 'pulse',
          });
        }
      }
    }
  }

  updateOverlayFade(dt, isEndScreen) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (isEndScreen) {
      this.overlayFade = Math.min(1, this.overlayFade + dt * 3.5);
    } else {
      this.overlayFade = 0;
    }
  }

  spawnParticle(cfg) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push({
      x: cfg.x,
      y: cfg.y,
      vx: cfg.vx ?? 0,
      vy: cfg.vy ?? 0,
      gravity: cfg.gravity ?? 0,
      size: cfg.size ?? 2.5,
      life: cfg.life ?? 0.5,
      maxLife: cfg.life ?? 0.5,
      color: cfg.color ?? '#fde047',
      kind: cfg.kind ?? 'spark',
    });
  }

  triggerShake(magnitude, duration) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  getShakeOffset() {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) {
      return { x: 0, y: 0 };
    }
    const factor = this.shakeTime / this.shakeDuration;
    const amp = this.shakeMagnitude * factor;
    return {
      x: (Math.random() * 2 - 1) * amp,
      y: (Math.random() * 2 - 1) * amp,
    };
  }

  emitBurst(x, y, color = '#5eead4', count = 12, speed = 85) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 25 + Math.random() * speed;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 18,
        gravity: 95,
        size: 2.2 + Math.random() * 1.8,
        life: 0.32 + Math.random() * 0.25,
        color,
        kind: 'spark',
      });
    }
  }

  emitDust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: (Math.random() - 0.5) * 65,
        vy: -12 - Math.random() * 35,
        gravity: 40,
        size: 3 + Math.random() * 2,
        life: 0.26 + Math.random() * 0.16,
        color: 'rgba(200, 157, 102, 0.55)',
        kind: 'steam',
      });
    }
  }

  emitCompletionBurst(x, y) {
    this.emitBurst(x, y, '#fde047', 20, 125);
    this.emitBurst(x, y, '#5eead4', 14, 95);
    this.triggerShake(5.5, 0.24);
  }

  render(ctx) {
    if (this.particles.length === 0) return;

    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const radius = p.kind === 'steam' ? p.size * (1.7 - alpha * 0.7) : p.size;
      ctx.arc(p.x, p.y, Math.max(0.5, radius), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
