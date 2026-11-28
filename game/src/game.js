// Gobble Dash — the game itself: states, the loop, collisions and scoring.
// One job: run a complete escape from title screen to end screen.
//
// States: title → playing ⇄ paused → caught | escaped → (restart) playing.
// `?shot=start|play|escape|caught` stages a fixed scene for screenshots:
// the same code draws it, so a screenshot is always a real render.

import {
  ESCAPE_DISTANCE_M,
  GROUND_Y,
  PX_PER_M,
  RUN_SPEED_MAX,
  RUN_SPEED_START,
  STAGES,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer, FarmerMode } from './farmer.js';
import { World, Kind } from './world.js';
import { Renderer } from './render.js';

const STAGE_SUBTITLES = {
  farmyard: 'Dodge the fences — the farmer is already after you',
  barn: 'Knives in the dark — hide in the hay when he searches',
  kitchen: 'The oven is hot and the knives are flying — run!',
};

export class GobbleDash {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.sounds = new SoundBank();
    this.input = new Input(canvas);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(20261128);
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.distanceM = 0;
    this.score = 0;
    this.corn = 0;
    this.speed = RUN_SPEED_START;
    this.time = 0;
    this.bannerAlpha = 0;
    this.bannerText = '';
    this.bannerSub = '';
    this.spottedAlpha = 0;
    this.toast = '';
    this.toastAlpha = 0;
    this.bestScore = 0;
    this.shot = new URLSearchParams(window.location.search).get('shot');
    try {
      this.bestScore = Number(window.localStorage.getItem('gobble-dash-best') || 0) || 0;
    } catch {
      this.bestScore = 0;
    }
    this._last = performance.now();
    this._boundLoop = this.loop.bind(this);
    this.stageIndex = 0;
    if (this.shot) this.stageShot(this.shot);
  }

  // Fixed scenes for screenshots: build a live run state, then freeze it.
  stageShot(shot) {
    if (shot === 'start') {
      this.state = 'title';
      return;
    }
    if (shot === 'play') {
      this.state = 'playing';
      this.distanceM = 1180; // deep in the barn stage
      this.score = 2840;
      this.corn = 7;
      this.speed = 470;
      this.stageIndex = 1;
      this.turkey.y = GROUND_Y - 150; // mid-jump over a crate
      this.turkey.onGround = false;
      this.turkey.vy = -320;
      this.farmer.gap = 150;
      this.farmer.mode = FarmerMode.CORNER;
      this.farmer.modeTimer = 0.5;
      this.world.items = [
        { kind: 'crate', x: 560, y: GROUND_Y - 56, w: 56, h: 56, passed: false, bob: 0 },
        { kind: 'corn', x: 700, y: GROUND_Y - 130, w: 30, h: 44, passed: false, bob: 2 },
        { kind: 'corn', x: 760, y: GROUND_Y - 130, w: 30, h: 44, passed: false, bob: 4 },
        { kind: 'hay', x: 900, y: GROUND_Y - 70, w: 92, h: 70, passed: false, bob: 1 },
        { kind: 'knife', x: 1020, y: GROUND_Y - 160, w: 64, h: 20, passed: false, bob: 3 },
        { kind: 'bale', x: 1150, y: GROUND_Y - 62, w: 62, h: 62, passed: false, bob: 0 },
      ];
      this.world.nextSpawnX = 1400;
      this.bannerAlpha = 0;
      this.spottedAlpha = 0.9;
      return;
    }
    if (shot === 'escape') {
      this.state = 'escaped';
      this.distanceM = ESCAPE_DISTANCE_M;
      this.score = 12480;
      this.corn = 23;
      this.result = { escaped: true, score: 12480, distanceM: ESCAPE_DISTANCE_M, corn: 23, lives: 2, newBest: true };
      return;
    }
    if (shot === 'caught') {
      this.state = 'caught';
      this.distanceM = 1730;
      this.score = 5210;
      this.corn = 11;
      this.turkey.lives = 0;
      this.farmer.gap = 0;
      this.result = { escaped: false, score: 5210, distanceM: 1730, corn: 11, lives: 0, newBest: false };
    }
  }

  start() {
    this.turkey.reset();
    this.farmer.reset();
    this.world = new World((Date.now() % 100000) + 7);
    this.distanceM = 0;
    this.score = 0;
    this.corn = 0;
    this.speed = RUN_SPEED_START;
    this.stageIndex = 0;
    this.state = 'playing';
    this.showBanner(STAGES[0]);
    this.sounds.unlock();
    this.sounds.startMusic();
    this.sounds.gobble();
  }

  showBanner(stage) {
    this.bannerText = stage.name;
    this.bannerSub = STAGE_SUBTITLES[stage.id] || '';
    this.bannerAlpha = 1;
  }

  showToast(text) {
    this.toast = text;
    this.toastAlpha = 1;
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    this.sounds.stopMusic();
    if (escaped) this.sounds.escaped();
    else this.sounds.caught();
    const newBest = this.score > this.bestScore;
    if (newBest) {
      this.bestScore = this.score;
      try {
        window.localStorage.setItem('gobble-dash-best', String(this.score));
      } catch {
        // Storage may be unavailable; the best score is a nicety, not the game.
      }
    }
    this.result = {
      escaped,
      score: this.score,
      distanceM: Math.floor(this.distanceM),
      corn: this.corn,
      lives: this.turkey.lives,
      newBest,
    };
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sounds.stopMusic();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.sounds.startMusic();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.bannerAlpha > 0) this.bannerAlpha = Math.max(0, this.bannerAlpha - dt * 0.45);
    if (this.toastAlpha > 0) this.toastAlpha = Math.max(0, this.toastAlpha - dt * 0.6);
    if (this.spottedAlpha > 0) this.spottedAlpha = Math.max(0, this.spottedAlpha - dt * 1.4);
    if (this.state !== 'playing') return;

    // Speed grows with distance, capped — the kitchen is genuinely faster.
    const stage = this.world.stageAt(this.distanceM);
    const targetSpeed = Math.min(stage.speed + this.distanceM * 0.02, RUN_SPEED_MAX);
    this.speed += (targetSpeed - this.speed) * dt * 0.5;
    const effectiveSpeed = this.turkey.stumbleTimer > 0 ? this.speed * 0.45 : this.speed;

    // Distance and score tick up with every metre run.
    const metres = (effectiveSpeed * dt) / PX_PER_M;
    this.distanceM += metres;
    this.score += Math.round(metres * 10);
    this.renderer.scrollX += effectiveSpeed * dt;

    // Stage changes get a banner and a jingle.
    const nextStageIndex = this.world.stageIndexAt(this.distanceM);
    if (nextStageIndex > this.stageIndex && nextStageIndex >= 0) {
      this.stageIndex = nextStageIndex;
      this.showBanner(STAGES[nextStageIndex]);
      this.sounds.stageClear();
      this.score += 500;
      this.showToast('+500  NEW STAGE!');
    }

    // Escape: the woods begin at 2400 m.
    if (this.distanceM >= ESCAPE_DISTANCE_M) {
      this.score += 2000;
      this.endRun(true);
      return;
    }

    // Keep the road ahead stocked and scroll it.
    this.world.populate(this.distanceM, 1500);
    this.world.scroll(effectiveSpeed * dt);

    // Hiding: hold ↓ beside a haystack and the farmer walks past.
    const hay = this.world.haystackNear(this.turkey.x);
    const hidingAllowed = Boolean(hay) && this.turkey.onGround;
    if (this.input.downHeld && hidingAllowed && !this.turkey.hiding) {
      if (this.turkey.startHide()) {
        this.farmer.gap = Math.min(this.farmer.gap + 40, 430);
        this.showToast('HIDDEN! He is searching…');
      }
    }
    this.turkey.update(dt, effectiveSpeed, hidingAllowed);

    // The farmer chases, searches and corners.
    const wasCorner = this.farmer.mode === FarmerMode.CORNER;
    this.farmer.update(dt, this.turkey, effectiveSpeed, Boolean(hay), this.sounds);
    if (this.farmer.mode === FarmerMode.CORNER && !wasCorner) this.spottedAlpha = 1;
    if (this.farmer.caught || this.turkey.dead) {
      this.endRun(false);
      return;
    }

    // Collisions: hazards hurt, corn feeds the score and slows the farmer.
    for (const item of this.world.items) {
      if (item.passed) continue;
      if (item.x + item.w < this.turkey.x - 60) {
        item.passed = true;
        continue;
      }
      if (!World.overlaps(this.turkey, item)) continue;
      if (item.kind === Kind.CORN) {
        item.passed = true;
        this.corn += 1;
        this.score += 50;
        this.farmer.eatCorn();
        this.sounds.pickup();
        continue;
      }
      if (item.kind === Kind.HAY) continue; // hay is shelter, never a hit
      if (this.turkey.hiding) continue; // hidden turkeys cannot be hit
      if (item.kind === Kind.KNIFE) this.sounds.knifeWhoosh();
      const hit = this.turkey.takeHit(this.sounds);
      if (hit) {
        this.farmer.stumble();
        item.passed = true;
        this.showToast(item.kind === Kind.OVEN ? 'TOO HOT! The oven singed you!' : 'OUCH! Watch the knives!');
        if (this.turkey.dead) {
          this.endRun(false);
          return;
        }
      }
    }
  }

  handleMenuInput() {
    const { input } = this;
    if (input.isDown('KeyM') && !this._mPressed) {
      this._mPressed = true;
      this.sounds.toggleMute();
    }
    if (!input.isDown('KeyM')) this._mPressed = false;
    if (input.isDown('KeyP') && !this._pPressed) {
      this._pPressed = true;
      if (this.state === 'playing' || this.state === 'paused') this.togglePause();
    }
    if (!input.isDown('KeyP')) this._pPressed = false;

    if (this.state === 'title') {
      const startClicked =
        input.clicked && input.clickX > VIEW_W / 2 - 150 && input.clickX < VIEW_W / 2 + 150 &&
        input.clickY > 540 && input.clickY < 604;
      if (input.jumpPressed || startClicked) this.start();
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      const againClicked =
        input.clicked && input.clickX > VIEW_W / 2 - 150 && input.clickX < VIEW_W / 2 + 150 &&
        input.clickY > 540 && input.clickY < 604;
      if (input.jumpPressed || againClicked) this.start();
      return;
    }
    if (this.state === 'paused' && input.clicked) this.togglePause();
  }

  draw() {
    const ctx = this.renderer.ctx;
    this.renderer.clear();
    const stage = this.world.stageAt(this.distanceM);
    this.renderer.drawBackground(stage, this.distanceM, this.time);
    if (this.state === 'title') {
      // A turkey waits by the fence on the title screen.
      this.world.draw(ctx, 0, this.time);
      this.turkey.draw(ctx);
      this.renderer.drawTitle(this.bestScore);
      return;
    }
    this.world.draw(ctx, this.distanceM, this.time);
    if (this.state !== 'caught' || this.farmer.gap > 0) this.farmer.draw(ctx);
    if (this.state === 'caught' && this.farmer.gap <= 0) {
      // The farmer has the turkey: he holds it up by the feet, upside down.
      this.farmer.draw(ctx);
      ctx.save();
      ctx.translate(this.farmer.x + 46, GROUND_Y - 196);
      ctx.rotate(Math.PI * 0.92);
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a066';
      ctx.beginPath();
      ctx.ellipse(10, 6, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c1440e';
      ctx.beginPath();
      ctx.ellipse(-16, -14, 8, 20, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-22, -8, 8, 20, -0.9, 0, Math.PI * 2);
      ctx.fill();
      this.turkey.drawHead(ctx, 22, -16, 1);
      ctx.restore();
    } else {
      this.turkey.draw(ctx);
    }
    if (this.state === 'playing' || this.state === 'paused') {
      this.renderer.drawHud({
        score: this.score,
        corn: this.corn,
        distanceM: Math.floor(this.distanceM),
        stageName: stage.name,
        lives: this.turkey.lives,
        farmerDanger: this.farmer.danger,
        muted: this.sounds.muted,
        bannerAlpha: this.bannerAlpha,
        stageSubtitle: this.bannerSub,
        spottedAlpha: this.spottedAlpha,
      });
      this.renderer.drawToast(this.toast, this.toastAlpha);
    }
    if (this.state === 'paused') this.renderer.drawPaused();
    if (this.state === 'caught' || this.state === 'escaped') {
      this.renderer.drawEnd(this.result);
    }
  }

  loop(now) {
    const dt = Math.min((now - this._last) / 1000, 0.05);
    this._last = now;
    if (this.shot) {
      // A staged screenshot scene: render this exact frame, frozen, so the
      // screenshot always shows the scene as composed. The live game (no
      // ?shot=) always runs the update below.
      this.draw();
      requestAnimationFrame(this._boundLoop);
      return;
    }
    this.handleMenuInput();
    if (this.state === 'playing' && this.input.jumpPressed) this.turkey.jump(this.sounds);
    this.update(dt);
    this.draw();
    this.input.endFrame();
    requestAnimationFrame(this._boundLoop);
  }

  run() {
    // Expose a tiny handle for automated play-testing.
    window.__gobble = {
      game: this,
      state: () => this.state,
      score: () => this.score,
      distance: () => Math.floor(this.distanceM),
      lives: () => this.turkey.lives,
      farmerGap: () => Math.round(this.farmer.gap),
      farmerMode: () => this.farmer.mode,
      nextHazard: () => {
        const ahead = this.world.items
          .filter((item) => item.x + item.w > this.turkey.x - 40 && item.kind !== 'corn' && item.kind !== 'hay')
          .sort((a, b) => a.x - b.x)[0];
        return ahead ? { kind: ahead.kind, dx: Math.round(ahead.x - this.turkey.x) } : null;
      },
      hideSpot: () => Boolean(this.world.haystackNear(this.turkey.x)),
    };
    requestAnimationFrame(this._boundLoop);
  }
}

export { VIEW_W, VIEW_H };
