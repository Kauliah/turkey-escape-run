// Gobble Dash — everything drawn that is not a character or an obstacle:
// the scrolling scenery for each stage, the HUD, and the title and end
// screens. One job: what the game looks like.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scrollX = 0;
  }

  clear() {
    this.ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  }

  drawBackground(stage, distanceM, time) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(0.72, stage.skyBottom);
    sky.addColorStop(0.72, stage.ground);
    sky.addColorStop(1, stage.ground);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Sun, low and amber over the farm.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1060, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
    ctx.beginPath();
    ctx.arc(1060, 110, 70, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 - this.scrollX * 0.12 + time * 8) % 1400 + 1400) % 1400 - 80;
      const cy = 70 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawScenery(ctx, stage, distanceM);

    // Ground: dirt with a grassy lip, and a dashed trail the turkey follows.
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y + 14, VIEW_W, VIEW_H - GROUND_Y - 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let x = -((this.scrollX % 90) + 90) % 90; x < VIEW_W; x += 90) {
      ctx.fillRect(x, GROUND_Y + 46, 44, 5);
    }
  }

  drawScenery(ctx, stage, distanceM) {
    // Parallax silhouettes: near trees, far barns, kitchen windows.
    const far = (this.scrollX * 0.3) % 320;
    const near = (this.scrollX * 0.6) % 260;
    ctx.fillStyle = 'rgba(90, 50, 20, 0.55)';
    for (let x = -far; x < VIEW_W + 320; x += 320) {
      if (stage.id === 'kitchen') {
        // Kitchen windows with warm light.
        ctx.fillRect(x + 40, 300, 90, 150);
        ctx.fillStyle = 'rgba(255, 220, 130, 0.8)';
        ctx.fillRect(x + 52, 320, 26, 30);
        ctx.fillRect(x + 88, 320, 26, 30);
        ctx.fillStyle = 'rgba(90, 50, 20, 0.55)';
      } else {
        // Barn roofs on the horizon.
        ctx.beginPath();
        ctx.moveTo(x + 20, 470);
        ctx.lineTo(x + 80, 380);
        ctx.lineTo(x + 140, 470);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x + 30, 430, 100, 40);
      }
    }
    ctx.fillStyle = 'rgba(60, 90, 30, 0.8)';
    for (let x = -near; x < VIEW_W + 260; x += 260) {
      // Autumn trees: orange crowns, bare trunks.
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(x + 46, 500, 12, 100);
      ctx.fillStyle = stage.id === 'kitchen' ? '#c97b2e' : '#d97b29';
      ctx.beginPath();
      ctx.arc(x + 52, 480, 42, 0, Math.PI * 2);
      ctx.arc(x + 20, 505, 28, 0, Math.PI * 2);
      ctx.arc(x + 86, 505, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    void distanceM;
  }

  drawHud(state) {
    const ctx = this.ctx;
    // Top bar.
    ctx.fillStyle = 'rgba(30, 16, 8, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 20, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`🌽 ${state.corn}`, 250, 41);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`${state.distanceM} m  ·  ${state.stageName}`, VIEW_W / 2, 41);
    // Lives as hearts.
    ctx.textAlign = 'right';
    ctx.font = '28px Georgia, serif';
    let hearts = '';
    for (let i = 0; i < 3; i++) hearts += i < state.lives ? '♥ ' : '♡ ';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(hearts, VIEW_W - 220, 42);
    // Mute state.
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(state.muted ? '🔇 M' : '🔊 M', VIEW_W - 24, 40);

    // Farmer proximity bar: the chase you can see coming.
    const barX = 20;
    const barY = 76;
    const barW = 300;
    ctx.fillStyle = 'rgba(30, 16, 8, 0.72)';
    ctx.fillRect(barX - 6, barY - 6, barW + 12, 34);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(barX, barY, barW, 22);
    const danger = state.farmerDanger;
    ctx.fillStyle = danger > 0.66 ? '#e63946' : danger > 0.4 ? '#f4a261' : '#7fae4c';
    ctx.fillRect(barX, barY, barW * danger, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', barX + 6, barY + 17);
    ctx.textAlign = 'right';
    ctx.fillText(danger > 0.66 ? 'HE IS RIGHT BEHIND YOU!' : danger > 0.4 ? 'HE IS GAINING…' : 'KEEP RUNNING!', barX + barW + 190, barY + 17);

    // Stage banner, fading after a stage change.
    if (state.bannerAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = state.bannerAlpha;
      ctx.fillStyle = 'rgba(30, 16, 8, 0.6)';
      ctx.fillRect(0, 250, VIEW_W, 90);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 52px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.stageName, VIEW_W / 2, 305);
      ctx.fillStyle = '#ffffff';
      ctx.font = '22px Georgia, serif';
      ctx.fillText(state.stageSubtitle, VIEW_W / 2, 332);
      ctx.restore();
    }

    // "SPOTTED!" flash when the farmer starts a lunge.
    if (state.spottedAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = state.spottedAlpha;
      ctx.fillStyle = '#e63946';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED! JUMP!', VIEW_W / 2, 180);
      ctx.restore();
    }
  }

  drawTitle(bestScore) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(30, 16, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 96px Georgia, serif';
    ctx.strokeStyle = '#7a1f0d';
    ctx.lineWidth = 10;
    ctx.strokeText('GOBBLE DASH', VIEW_W / 2, 210);
    ctx.fillText('GOBBLE DASH', VIEW_W / 2, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 34px Georgia, serif';
    ctx.fillText('A Turkey\u2019s Great Escape', VIEW_W / 2, 262);
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 306);
    ctx.fillText('Outrun him from the farmyard, through the barn, out of the kitchen —', VIEW_W / 2, 340);
    ctx.fillText('and into the woods. Dodge the oven. Duck the carving knife.', VIEW_W / 2, 372);

    // How to play, in one glance.
    ctx.fillStyle = 'rgba(30, 16, 8, 0.75)';
    ctx.fillRect(VIEW_W / 2 - 330, 410, 660, 96);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText('SPACE / CLICK — jump (twice for a double jump)', VIEW_W / 2, 444);
    ctx.fillText('↓ near a haystack — hide while the farmer searches', VIEW_W / 2, 472);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('🌽 Corn slows the farmer down  ·  P pauses  ·  M mutes', VIEW_W / 2, 496);

    // Start button.
    ctx.fillStyle = '#e63946';
    ctx.fillRect(VIEW_W / 2 - 150, 540, 300, 64);
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.strokeRect(VIEW_W / 2 - 150, 540, 300, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('▶  START THE ESCAPE', VIEW_W / 2, 582);
    if (bestScore > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '20px Georgia, serif';
      ctx.fillText(`Best escape so far: ${bestScore} points`, VIEW_W / 2, 648);
    }
  }

  drawEnd(result) {
    const ctx = this.ctx;
    ctx.fillStyle = result.escaped ? 'rgba(20, 60, 25, 0.55)' : 'rgba(60, 10, 5, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (result.escaped) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 84px Georgia, serif';
      ctx.strokeStyle = '#1e4d2b';
      ctx.lineWidth = 10;
      ctx.strokeText('ESCAPED!', VIEW_W / 2, 220);
      ctx.fillText('ESCAPED!', VIEW_W / 2, 220);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 30px Georgia, serif';
      ctx.fillText('The turkey made it to the woods. No dinner tonight!', VIEW_W / 2, 272);
      ctx.font = '24px Georgia, serif';
      ctx.fillText('The farmer is still searching the kitchen. Gobble gobble.', VIEW_W / 2, 310);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 84px Georgia, serif';
      ctx.strokeStyle = '#4a0d05';
      ctx.lineWidth = 10;
      ctx.strokeText('CAUGHT!', VIEW_W / 2, 220);
      ctx.fillText('CAUGHT!', VIEW_W / 2, 220);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 30px Georgia, serif';
      ctx.fillText('The farmer got his turkey. The oven was already warm…', VIEW_W / 2, 272);
      ctx.font = '24px Georgia, serif';
      ctx.fillText('So close — the woods were just ahead. Run again!', VIEW_W / 2, 310);
    }
    // Final tally.
    ctx.fillStyle = 'rgba(30, 16, 8, 0.75)';
    ctx.fillRect(VIEW_W / 2 - 280, 350, 560, 130);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(`SCORE  ${result.score}`, VIEW_W / 2, 392);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px Georgia, serif';
    ctx.fillText(`Distance  ${result.distanceM} m   ·   Corn  🌽 ${result.corn}`, VIEW_W / 2, 432);
    ctx.fillText(result.escaped ? `Escaped with ${result.lives} ${result.lives === 1 ? 'life' : 'lives'} to spare!` : `Lives left: ${result.lives}`, VIEW_W / 2, 462);
    if (result.newBest) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText('★ NEW BEST ESCAPE! ★', VIEW_W / 2, 512);
    }
    // Restart button.
    ctx.fillStyle = '#e63946';
    ctx.fillRect(VIEW_W / 2 - 150, 540, 300, 64);
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.strokeRect(VIEW_W / 2 - 150, 540, 300, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('↻  RUN AGAIN', VIEW_W / 2, 582);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('or press SPACE', VIEW_W / 2, 640);
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(20, 10, 5, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '24px Georgia, serif';
    ctx.fillText('Press P or click to keep running', VIEW_W / 2, VIEW_H / 2 + 34);
  }

  drawToast(text, alpha) {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW_W / 2, 130);
    ctx.restore();
  }
}
