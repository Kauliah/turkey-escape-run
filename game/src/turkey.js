// Gobble Dash — the turkey: physics and drawing.
// One job: how the player bird moves, and what it looks like on screen.

import { GRAVITY, GROUND_Y, JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, PLAYER, TURKEY_X } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
    this.runPhase = 0; // leg-cycle animation clock
    this.blink = 0;
  }

  reset() {
    this.x = TURKEY_X;
    this.y = GROUND_Y; // feet on the ground
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.hiding = false;
    this.hideTimer = 0;
    this.stumbleTimer = 0;
    this.mercyTimer = 0;
    this.lives = PLAYER.lives;
    this.dead = false;
  }

  get width() {
    return PLAYER.width;
  }

  get height() {
    return this.hiding ? 34 : PLAYER.height;
  }

  get top() {
    return this.y - this.height;
  }

  jump(sounds) {
    if (this.hiding) return false;
    if (this.onGround) {
      this.vy = JUMP_VELOCITY;
      this.onGround = false;
      this.jumpsUsed = 1;
      sounds.jump();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = DOUBLE_JUMP_VELOCITY;
      this.jumpsUsed = 2;
      sounds.doubleJump();
      return true;
    }
    return false;
  }

  startHide() {
    if (!this.onGround || this.hiding) return false;
    this.hiding = true;
    this.hideTimer = PLAYER.hideSeconds;
    return true;
  }

  takeHit(sounds) {
    if (this.mercyTimer > 0 || this.dead) return false;
    this.lives -= 1;
    this.stumbleTimer = PLAYER.stumbleSeconds;
    this.mercyTimer = PLAYER.mercySeconds;
    this.hiding = false;
    sounds.thud();
    if (this.lives <= 0) this.dead = true;
    return true;
  }

  update(dt, speed, hidingAllowed) {
    this.runPhase += dt * (speed / 34);
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.mercyTimer > 0) this.mercyTimer -= dt;
    if (this.hiding) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0 || !hidingAllowed) this.hiding = false;
    }
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumpsUsed = 0;
      }
    }
    // A blink every few seconds, for comic timing.
    this.blink = (this.blink + dt) % 3.4;
  }

  draw(ctx) {
    if (this.mercyTimer > 0 && Math.floor(this.mercyTimer * 12) % 2 === 0) return; // flash while invulnerable
    const x = this.x;
    const feet = this.y;
    const bodyY = feet - 34;
    const legSwing = this.onGround ? Math.sin(this.runPhase) * 10 : 6;
    ctx.save();
    ctx.translate(x, 0);

    if (this.hiding) {
      // Only the turkey's head pokes out of the hay.
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.ellipse(0, feet - 8, 46, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawHead(ctx, 0, feet - 26, 1);
      ctx.restore();
      return;
    }

    // Legs, scissoring as it runs.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + 16);
    ctx.lineTo(-8 + legSwing, feet);
    ctx.moveTo(10, bodyY + 16);
    ctx.lineTo(10 - legSwing, feet);
    ctx.stroke();

    // Tail fan, three autumn feathers.
    const fan = ['#c1440e', '#e8912d', '#7a3b06'];
    fan.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(-26, bodyY - 4);
      ctx.rotate(-0.9 + i * 0.45);
      ctx.beginPath();
      ctx.ellipse(0, -22, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Body: a plump brown oval with a cream breast.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(2, bodyY, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a066';
    ctx.beginPath();
    ctx.ellipse(12, bodyY + 8, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping harder in the air.
    const flap = this.onGround ? Math.sin(this.runPhase * 2) * 4 : -12;
    ctx.fillStyle = '#4a2c12';
    ctx.beginPath();
    ctx.ellipse(-2, bodyY + 2 + flap, 20, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();

    this.drawHead(ctx, 26, bodyY - 22, 1);
    ctx.restore();
  }

  drawHead(ctx, hx, hy, scale) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(scale, scale);
    // Neck and head.
    ctx.fillStyle = '#c1440e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#d9381e';
    ctx.beginPath();
    ctx.ellipse(4, 10, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(22, 2);
    ctx.lineTo(9, 6);
    ctx.closePath();
    ctx.fill();
    // Eye: wide with panic, blinking now and then.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2, -5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(3, -5, this.blink < 0.12 ? 0.6 : 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
