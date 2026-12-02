/**
 * PlayerSystem
 * Handles platformer physics, gravity, jumping (with coyote time & jump buffer,
 * strictly no unintended double jumps), moving-platform riding, solid AABB
 * collision resolution, health/damage, checkpoint respawn, and animation state.
 */

const MOVE_SPEED = 310;
const GROUND_ACCEL = 2600;
const AIR_ACCEL = 1850;
const GROUND_DECEL = 2800;
const GRAVITY = 1650;
const JUMP_VY = -640;
const MAX_FALL = 880;
const COYOTE_TIME = 0.08;
const JUMP_BUFFER = 0.09;
const INVULN_DURATION = 1.1;

function aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class PlayerSystem {
  constructor(spawn = { x: 80, y: 420 }) {
    this.width = 30;
    this.height = 46;
    this.reset(spawn);
  }

  reset(spawn = { x: 80, y: 420 }, maxHealth = 3) {
    this.spawnX = spawn.x ?? 80;
    this.spawnY = spawn.y ?? 420;
    this.checkpointX = this.spawnX;
    this.checkpointY = this.spawnY;

    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;

    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.invulnTimer = 0;
    this.hurtFlashTimer = 0;

    this.facing = 1;
    this.grounded = false;
    this.wasGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hasJumped = false;
    this.ridingPlatformId = null;

    this.state = 'idle'; // 'idle' | 'run' | 'jump' | 'fall'
    this.animTime = 0;
    this.justJumped = false;
    this.justLanded = false;
    this.justDamaged = false;
    this.isDead = false;
  }

  setCheckpoint(x, y) {
    this.checkpointX = x;
    this.checkpointY = y;
  }

  respawnAtCheckpoint() {
    this.x = this.checkpointX;
    this.y = this.checkpointY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hasJumped = true; // require landing before jumping after air respawn
    this.ridingPlatformId = null;
  }

  applyDamage(amount = 1, respawn = false, knockX = 0) {
    if (this.isDead || this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = INVULN_DURATION;
    this.hurtFlashTimer = 0.25;
    this.justDamaged = true;

    if (this.health <= 0) {
      this.isDead = true;
      return true;
    }

    if (respawn) {
      this.respawnAtCheckpoint();
    } else {
      this.vy = -260;
      if (knockX !== 0) this.vx = knockX;
    }
    return true;
  }

  /**
   * Advances physics & collision against solid colliders and one-way platforms.
   * @param {number} dt
   * @param {{ moveAxis: number, jumpPressed: boolean, canControl: boolean }} controls
   * @param {Array<object>} colliders - { id, x, y, width, height, dx?, dy?, oneWay?, active? }
   * @param {{ width: number, height: number }} worldBounds
   */
  update(dt, controls, colliders = [], worldBounds = { width: 1200, height: 700 }) {
    this.justJumped = false;
    this.justLanded = false;
    this.justDamaged = false;

    if (!Number.isFinite(dt) || dt <= 0 || this.isDead) return;

    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);

    const activeColliders = colliders.filter((c) => c.active !== false);

    // 1. Carry player with moving platform they stood on last frame
    if (this.grounded && this.ridingPlatformId) {
      const plat = activeColliders.find((c) => c.id === this.ridingPlatformId);
      if (plat) {
        const dx = plat.dx || 0;
        const dy = plat.dy || 0;
        this.x += dx;
        this.y += dy;
      }
    }

    // 2. Movement & Jump inputs
    const moveAxis = controls.canControl ? controls.moveAxis : 0;
    const targetVx = moveAxis * MOVE_SPEED;
    const accel = this.grounded
      ? moveAxis !== 0
        ? GROUND_ACCEL
        : GROUND_DECEL
      : AIR_ACCEL;

    if (this.vx < targetVx) {
      this.vx = Math.min(targetVx, this.vx + accel * dt);
    } else if (this.vx > targetVx) {
      this.vx = Math.max(targetVx, this.vx - accel * dt);
    }

    if (moveAxis !== 0) {
      this.facing = moveAxis > 0 ? 1 : -1;
    }

    if (this.grounded) {
      this.coyoteTimer = COYOTE_TIME;
      this.hasJumped = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (controls.canControl && controls.jumpPressed) {
      this.jumpBufferTimer = JUMP_BUFFER;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Execute jump strictly once per ground contact (coyote allowed only if !hasJumped)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && !this.hasJumped) {
      this.vy = JUMP_VY;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.hasJumped = true;
      this.ridingPlatformId = null;
      this.justJumped = true;
    }

    // Gravity
    this.vy = Math.min(MAX_FALL, this.vy + GRAVITY * dt);

    // 3. Horizontal movement & solid collision resolution
    this.x += this.vx * dt;
    this.x = Math.max(0, Math.min(worldBounds.width - this.width, this.x));

    for (const c of activeColliders) {
      if (c.oneWay) continue;
      if (!aabbOverlap(this.x, this.y, this.width, this.height, c.x, c.y, c.width, c.height)) {
        continue;
      }
      // Push horizontally out of overlap
      const overlapLeft = this.x + this.width - c.x;
      const overlapRight = c.x + c.width - this.x;
      if (overlapLeft < overlapRight) {
        this.x = c.x - this.width;
      } else {
        this.x = c.x + c.width;
      }
      this.vx = 0;
    }

    // 4. Vertical movement & solid + one-way resolution
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;
    this.wasGrounded = this.grounded;
    this.grounded = false;
    this.ridingPlatformId = null;

    for (const c of activeColliders) {
      if (!aabbOverlap(this.x, this.y, this.width, this.height, c.x, c.y, c.width, c.height)) {
        continue;
      }
      if (c.oneWay) {
        const platPrevTop = c.y - (c.dy || 0);
        if (this.vy >= 0 && prevBottom <= platPrevTop + 8) {
          this.y = c.y - this.height;
          this.vy = 0;
          this.grounded = true;
          this.ridingPlatformId = c.id;
        }
        continue;
      }

      const overlapTop = this.y + this.height - c.y;
      const overlapBottom = c.y + c.height - this.y;
      if (this.vy >= 0 && overlapTop <= overlapBottom + 4) {
        this.y = c.y - this.height;
        this.vy = 0;
        this.grounded = true;
        this.ridingPlatformId = c.id;
      } else if (this.vy < 0 && overlapBottom < overlapTop) {
        this.y = c.y + c.height;
        this.vy = 0;
      } else {
        // Fallback horizontal ejection if a moving shutter closes onto player
        const pushLeft = this.x + this.width - c.x;
        const pushRight = c.x + c.width - this.x;
        if (pushLeft < pushRight) {
          this.x = Math.max(0, c.x - this.width);
        } else {
          this.x = Math.min(worldBounds.width - this.width, c.x + c.width);
        }
      }
    }

    if (!this.wasGrounded && this.grounded) {
      this.justLanded = true;
    }

    // 5. Animation state
    if (!this.grounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 22) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }

    // 6. Pit fall check
    if (this.y > worldBounds.height + 64) {
      this.applyDamage(1, true);
    }
  }
}
