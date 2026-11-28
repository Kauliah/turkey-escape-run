// Gobble Dash — the world: hazards, corn, haystacks and stage flow.
// One job: what the turkey runs into, what it collects, and how the three
// stages (farmyard, barn, kitchen) hand the run over to the woods.

import { GROUND_Y, STAGES, mulberry32 } from './config.js';

export const Kind = {
  FENCE: 'fence',
  BALE: 'bale',
  PUMPKIN: 'pumpkin',
  CRATE: 'crate',
  OVEN: 'oven',
  PAN: 'pan',
  KNIFE: 'knife',
  CORN: 'corn',
  HAY: 'hay',
};

// Width, height and whether the turkey must jump it, duck under it or hide.
const SHAPES = {
  fence: { w: 26, h: 74, jump: true },
  bale: { w: 62, h: 62, jump: true },
  pumpkin: { w: 46, h: 40, jump: true },
  crate: { w: 56, h: 56, jump: true },
  oven: { w: 96, h: 84, jump: true },
  pan: { w: 70, h: 26, jump: true },
  knife: { w: 64, h: 20, flying: true },
  corn: { w: 30, h: 44, pickup: true },
  hay: { w: 92, h: 70, hide: true },
};

export class World {
  constructor(seed = 20261128) {
    this.rng = mulberry32(seed);
    this.items = []; // { kind, x, y, w, h, passed, bob }
    this.nextSpawnX = 900;
    this.spawnedToM = 0;
  }

  stageAt(distanceM) {
    for (const stage of STAGES) {
      if (distanceM >= stage.fromM && distanceM < stage.toM) return stage;
    }
    return STAGES[STAGES.length - 1];
  }

  stageIndexAt(distanceM) {
    return STAGES.findIndex((s) => distanceM >= s.fromM && distanceM < s.toM);
  }

  // Keep the road ahead stocked up to `aheadX` world pixels.
  populate(distanceM, aheadX) {
    const stage = this.stageAt(distanceM);
    while (this.nextSpawnX < aheadX) {
      const roll = this.rng();
      const kind = stage.kinds[Math.floor(roll * stage.kinds.length)];
      const shape = SHAPES[kind];
      const x = this.nextSpawnX;
      let y = GROUND_Y - shape.h;
      if (kind === 'knife') y = GROUND_Y - 120 - this.rng() * 70; // flying knives at head height
      if (kind === 'corn') y = GROUND_Y - 90 - this.rng() * 90; // corn floats where a jump reaches
      this.items.push({ kind, x, y, w: shape.w, h: shape.h, passed: false, bob: this.rng() * 6 });
      const gap = stage.gapMin + this.rng() * (stage.gapMax - stage.gapMin);
      this.nextSpawnX += shape.w + gap;
    }
  }

  // Scroll everything left by the run speed; drop what left the screen.
  scroll(dx) {
    for (const item of this.items) item.x -= dx;
    this.items = this.items.filter((item) => item.x + item.w > -140);
    this.nextSpawnX -= dx;
  }

  // The nearest haystack the turkey could hide in right now.
  haystackNear(turkeyX) {
    return this.items.find(
      (item) => item.kind === 'hay' && Math.abs(item.x + item.w / 2 - turkeyX) < 110,
    );
  }

  // Overlap test between the turkey's box and an item's box.
  static overlaps(turkey, item) {
    const tx0 = turkey.x - turkey.width / 2;
    const tx1 = turkey.x + turkey.width / 2;
    const ty0 = turkey.top;
    const ty1 = turkey.y;
    return tx1 > item.x + 6 && tx0 < item.x + item.w - 6 && ty1 > item.y + 6 && ty0 < item.y + item.h - 4;
  }

  draw(ctx, distanceM, time) {
    const stage = this.stageAt(distanceM);
    for (const item of this.items) {
      switch (item.kind) {
        case 'fence': this.drawFence(ctx, item); break;
        case 'bale': this.drawBale(ctx, item); break;
        case 'pumpkin': this.drawPumpkin(ctx, item); break;
        case 'crate': this.drawCrate(ctx, item); break;
        case 'oven': this.drawOven(ctx, item, time); break;
        case 'pan': this.drawPan(ctx, item); break;
        case 'knife': this.drawKnife(ctx, item, time); break;
        case 'corn': this.drawCorn(ctx, item, time); break;
        case 'hay': this.drawHay(ctx, item); break;
        default: break;
      }
    }
    void stage;
  }

  drawFence(ctx, item) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(item.x, item.y, 8, item.h);
    ctx.fillRect(item.x + item.w - 8, item.y, 8, item.h);
    ctx.fillRect(item.x - 4, item.y + 12, item.w + 8, 10);
    ctx.fillRect(item.x - 4, item.y + 40, item.w + 8, 10);
    ctx.fillStyle = '#9c6a35';
    ctx.fillRect(item.x - 4, item.y + 12, item.w + 8, 3);
  }

  drawBale(ctx, item) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(item.x + item.w / 2, item.y + item.h / 2, item.w / 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPumpkin(ctx, item) {
    ctx.fillStyle = '#e8722a';
    ctx.beginPath();
    ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b3500f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(item.x + item.w / 2, item.y + 4);
    ctx.lineTo(item.x + item.w / 2, item.y + item.h - 4);
    ctx.stroke();
    ctx.fillStyle = '#4a7a2d';
    ctx.fillRect(item.x + item.w / 2 - 3, item.y - 6, 6, 10);
  }

  drawCrate(ctx, item) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(item.x, item.y, item.w, item.h);
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 4;
    ctx.strokeRect(item.x + 3, item.y + 3, item.w - 6, item.h - 6);
    ctx.beginPath();
    ctx.moveTo(item.x, item.y);
    ctx.lineTo(item.x + item.w, item.y + item.h);
    ctx.moveTo(item.x + item.w, item.y);
    ctx.lineTo(item.x, item.y + item.h);
    ctx.stroke();
  }

  drawOven(ctx, item, time) {
    // The oven: a hot black box with a glowing door and licking flames.
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(item.x, item.y, item.w, item.h);
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(item.x + 6, item.y + 6, item.w - 12, 18);
    const flicker = 0.6 + Math.sin(time * 9 + item.x) * 0.4;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + flicker * 80)}, 0, ${0.75 + flicker * 0.25})`;
    ctx.fillRect(item.x + 14, item.y + 30, item.w - 28, item.h - 40);
    ctx.fillStyle = '#ffdd33';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', item.x + item.w / 2, item.y - 8);
  }

  drawPan(ctx, item) {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(item.x + item.w - 6, item.y + item.h / 2 - 4, 26, 8);
    ctx.fillStyle = '#e8e8e8';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GREASE', item.x + item.w / 2, item.y - 6);
  }

  drawKnife(ctx, item, time) {
    const spin = Math.sin(time * 6 + item.x * 0.01) * 0.35;
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
    ctx.rotate(spin);
    // Blade.
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(-30, -6);
    ctx.lineTo(18, -8);
    ctx.lineTo(30, 0);
    ctx.lineTo(18, 8);
    ctx.lineTo(-30, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a97a0';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Handle.
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(-44, -6, 16, 12);
    ctx.restore();
    ctx.fillStyle = '#ffdd33';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', item.x + item.w / 2, item.y - 10);
  }

  drawCorn(ctx, item, time) {
    const bobY = Math.sin(time * 3 + item.bob) * 5;
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2 + bobY);
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.arc(r * 5, -6, 2.4, 0, Math.PI * 2);
      ctx.arc(r * 5, 2, 2.4, 0, Math.PI * 2);
      ctx.arc(r * 5, 10, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4a7a2d';
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(-16, 24);
    ctx.lineTo(-2, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawHay(ctx, item) {
    ctx.fillStyle = '#e0aa3e';
    ctx.beginPath();
    ctx.moveTo(item.x, item.y + item.h);
    ctx.quadraticCurveTo(item.x + item.w / 2, item.y - 26, item.x + item.w, item.y + item.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b57f1e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const px = item.x + 14 + i * 15;
      ctx.beginPath();
      ctx.moveTo(px, item.y + item.h - 8);
      ctx.quadraticCurveTo(px + 4, item.y + 22, px + 10, item.y + item.h - 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE ↓', item.x + item.w / 2, item.y - 8);
  }
}
