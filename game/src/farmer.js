// Gobble Dash — the farmer: chase AI and drawing.
// One job: the pursuer's brain (chase, search, corner, lunge) and his look.
//
// The farmer is measured in "gap": pixels behind the turkey. He never moves
// on screen by his own x — the turkey is fixed and the world scrolls — so
// the gap is the whole chase: it shrinks when the turkey stumbles, grows
// when the turkey eats corn or hides well, and a lunge can close it fast.

import { FARMER, GROUND_Y } from './config.js';

export const FarmerMode = {
  CHASE: 'chase',
  SEARCH: 'search', // sniffing around a haystack the turkey hid in
  CORNER: 'corner', // closing in, telegraphing a lunge
  LUNGE: 'lunge', // the grab itself
};

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER.startGap;
    this.mode = FarmerMode.CHASE;
    this.modeTimer = 0;
    this.searchesDone = 0;
    this.runPhase = 0;
    this.lungeWarned = false;
  }

  get x() {
    return 300 - this.gap - 46; // turkey sits at x=300; farmer trails behind
  }

  // Called every frame while the run is live.
  update(dt, turkey, speed, nearHaystack, sounds) {
    this.runPhase += dt * (speed / 30);
    const wasFar = this.gap > FARMER.maxGap * 0.75;

    if (this.mode === FarmerMode.SEARCH) {
      this.modeTimer -= dt;
      // The farmer paws through the hay, then gives up and the turkey slips away.
      if (this.modeTimer <= 0) {
        this.gap = Math.min(this.gap + FARMER.hideGain, FARMER.maxGap);
        this.mode = FarmerMode.CHASE;
        this.searchesDone += 1;
      }
      return;
    }

    if (this.mode === FarmerMode.CORNER) {
      this.modeTimer -= dt;
      // He creeps closer while winding up the grab.
      this.gap = Math.max(this.gap - 26 * dt, FARMER.catchGap);
      if (!this.lungeWarned) {
        this.lungeWarned = true;
        sounds.alarm();
      }
      if (this.modeTimer <= 0) {
        this.mode = FarmerMode.LUNGE;
        this.modeTimer = 0.5;
      }
      return;
    }

    if (this.mode === FarmerMode.LUNGE) {
      this.modeTimer -= dt;
      // The grab closes the gap fast — unless the turkey is airborne, in
      // which case the farmer swipes at empty air and never quite reaches.
      if (!turkey.onGround && !turkey.hiding) {
        this.gap = Math.max(this.gap - 30 * dt, Math.min(this.gap, 40));
      } else {
        this.gap = Math.max(this.gap - FARMER.lungeGain * dt * 2.4, FARMER.catchGap);
      }
      if (this.modeTimer <= 0) {
        this.mode = FarmerMode.CHASE;
        this.lungeWarned = false;
        // A lunge that missed leaves him a little behind again — but a
        // lunge that closed the gap to zero is a catch, never reset.
        if (this.gap > FARMER.catchGap) this.gap = Math.max(this.gap, 110);
      }
      return;
    }

    // CHASE: he gains slowly on his own, faster the further behind he is —
    // the chase never quite ends, it only eases when the turkey plays well.
    // A turkey that ignores the corn and the haystacks is caught in about
    // a minute; one that eats and hides keeps the gap open to the woods.
    const drift = 2 + (this.gap / FARMER.maxGap) * 3;
    this.gap -= drift * dt;
    if (this.gap > FARMER.maxGap) {
      // Too far back: he stops, scratches his head, and searches the field.
      this.mode = FarmerMode.SEARCH;
      this.modeTimer = 1.4;
    } else if (this.gap < 130 && nearHaystack && turkey.hiding) {
      // The turkey ducked into the hay right under his nose.
      this.mode = FarmerMode.SEARCH;
      this.modeTimer = 1.8;
    } else if (this.gap < 110) {
      this.mode = FarmerMode.CORNER;
      this.modeTimer = FARMER.lungeWarnMs / 1000;
    }

    if (!wasFar && this.gap > FARMER.maxGap * 0.75) sounds.alarm();
  }

  stumble() {
    if (this.mode === FarmerMode.LUNGE) return;
    this.gap = Math.max(this.gap - FARMER.stumbleLoss, FARMER.catchGap);
  }

  eatCorn() {
    this.gap = Math.min(this.gap + FARMER.cornGain, FARMER.maxGap);
  }

  get caught() {
    return this.gap <= FARMER.catchGap;
  }

  get danger() {
    // 0 = far behind, 1 = about to grab. Drives the HUD warning and music.
    return 1 - Math.min(Math.max(this.gap / FARMER.maxGap, 0), 1);
  }

  draw(ctx) {
    const x = this.x;
    const feet = GROUND_Y;
    const legSwing = Math.sin(this.runPhase) * 12;
    const leaning = this.mode === FarmerMode.LUNGE ? 0.35 : 0.12;
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(0); // the farmer runs upright; the lean is in his limbs

    // Legs: big boots pounding.
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, feet - 62);
    ctx.lineTo(-6 + legSwing, feet);
    ctx.moveTo(8, feet - 62);
    ctx.lineTo(8 - legSwing, feet);
    ctx.stroke();

    // Overalls.
    ctx.fillStyle = '#2f5d8a';
    ctx.fillRect(-18, feet - 108, 38, 50);
    ctx.fillStyle = '#2f5d8a';
    ctx.fillRect(-18, feet - 62, 16, 10);
    ctx.fillRect(4, feet - 62, 16, 10);

    // Red checked shirt and arms reaching forward.
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(-20, feet - 132, 42, 30);
    ctx.strokeStyle = '#f5d7a1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(18, feet - 124);
    ctx.lineTo(44 + leaning * 40, feet - 108 + (this.mode === FarmerMode.LUNGE ? 18 : 0));
    ctx.moveTo(16, feet - 110);
    ctx.lineTo(40 + leaning * 40, feet - 92);
    ctx.stroke();

    // Head: moustache, angry brows, straw hat.
    ctx.fillStyle = '#f5d7a1';
    ctx.beginPath();
    ctx.arc(2, feet - 146, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(-8, feet - 140, 20, 4); // moustache
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-6, feet - 156, 8, 3); // brow
    ctx.fillRect(6, feet - 156, 8, 3);
    // Straw hat.
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath();
    ctx.ellipse(2, feet - 158, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, feet - 172, 26, 14);

    // Search mode: a big "?" floats over his head; corner mode: "!".
    if (this.mode === FarmerMode.SEARCH || this.mode === FarmerMode.CORNER) {
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.mode === FarmerMode.SEARCH ? '#ffffff' : '#ffdd33';
      ctx.strokeStyle = '#7a1f0d';
      ctx.lineWidth = 5;
      const mark = this.mode === FarmerMode.SEARCH ? '?' : '!';
      ctx.strokeText(mark, 2, feet - 190);
      ctx.fillText(mark, 2, feet - 190);
    }
    ctx.restore();
  }
}
