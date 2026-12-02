/**
 * EffectsSystem
 * Lightweight, bounded Canvas particle and restrained screen-shake manager
 * for G1465 – Luthier Theodolite. Uses delta time for all animations.
 */

const MAX_PARTICLES = 140;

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

  /**
   * Advances existing particles and shake decay using delta time without spawning
   * any new ambient effects. Used in completion states as well as PLAYING.
   */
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

  /**
   * Updates particles, shake, and ambient workshop emissions during PLAYING.
   */
  update(dt, pressureSystem = null, obstacles = null, resonance = null) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    this.updateParticles(dt);

    // Subtle boiler steam emission from overhead workshop pipe valve (clear of HUD gauges)
    if (pressureSystem) {
      const pNorm = Math.max(0, Math.min(1, pressureSystem.pressure / 100));
      const rate = pressureSystem.isVenting ? 26 : pNorm > 0.25 ? 4 + pNorm * 10 : 0;
      if (rate > 0) {
        this._steamAccum += rate * dt;
        while (this._steamAccum >= 1) {
          this._steamAccum -= 1;
          this.spawnParticle({
            x: 960 + (Math.random() - 0.5) * 20,
            y: 62,
            vx: (Math.random() - 0.5) * 18,
            vy: -28 - Math.random() * 24,
            gravity: -6,
            size: pressureSystem.isWarning ? 5 : pressureSystem.isVenting ? 4.5 : 3.5,
            life: 0.65 + Math.random() * 0.4,
            color: pressureSystem.isWarning ? 'rgba(252, 165, 165, 0.45)' : 'rgba(232, 220, 196, 0.3)',
            kind: 'steam',
          });
        }
      }
    }

    // Subtle acoustic & gear ambient particles
    this._ambientAccum += dt;
    if (this._ambientAccum >= 0.16) {
      this._ambientAccum = 0;

      if (obstacles?.gears) {
        for (const g of obstacles.gears) {
          if (Math.random() < 0.45) {
            this.spawnParticle({
              x: g.x + Math.cos(g.angle) * (g.radius - 4),
              y: g.y + Math.sin(g.angle) * (g.radius - 4),
              vx: (Math.random() - 0.5) * 16,
              vy: -12 - Math.random() * 14,
              gravity: 20,
              size: 2,
              life: 0.4,
              color: g.isWindowAligned ? 'rgba(94, 234, 212, 0.6)' : 'rgba(212, 162, 89, 0.45)',
              kind: 'spark',
            });
          }
        }
      }

      if (resonance?.targets) {
        for (const t of resonance.targets.values()) {
          if (t.isResonating && obstacles) {
            const node = obstacles.getNode(t.id);
            if (node) {
              const a = Math.random() * Math.PI * 2;
              this.spawnParticle({
                x: node.x + Math.cos(a) * node.radius,
                y: node.y + Math.sin(a) * node.radius,
                vx: Math.cos(a) * 18,
                vy: Math.sin(a) * 18,
                gravity: 0,
                size: 2.2,
                life: 0.45,
                color: t.lockProgress > 0 ? 'rgba(253, 224, 71, 0.8)' : 'rgba(94, 234, 212, 0.65)',
                kind: 'pulse',
              });
            }
          }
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

  emitShot(ox, oy, angle, hit, endX, endY) {
    // Muzzle flash sparks
    for (let i = 0; i < 6; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.5;
      const spd = 45 + Math.random() * 75;
      this.spawnParticle({
        x: ox + Math.cos(angle) * 28,
        y: oy + Math.sin(angle) * 28,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd,
        gravity: 40,
        size: 2.5,
        life: 0.25 + Math.random() * 0.15,
        color: '#fde047',
        kind: 'spark',
      });
    }

    // Impact sparks at beam endpoint
    if (Number.isFinite(endX) && Number.isFinite(endY)) {
      const count = hit ? 12 : 8;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 85;
        this.spawnParticle({
          x: endX,
          y: endY,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          gravity: 65,
          size: hit ? 3 : 2.2,
          life: 0.35 + Math.random() * 0.2,
          color: hit ? '#5eead4' : '#f87171',
          kind: 'spark',
        });
      }
    }

    this.triggerShake(hit ? 4.5 : 2.5, 0.16);
  }

  emitCompletionBurst(x, y) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 40 + Math.random() * 110;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        gravity: 50,
        size: 3 + Math.random() * 2,
        life: 0.65 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#fde047' : '#5eead4',
        kind: 'spark',
      });
    }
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
      const radius = p.kind === 'steam' ? p.size * (1.8 - alpha * 0.8) : p.size;
      ctx.arc(p.x, p.y, Math.max(0.5, radius), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
