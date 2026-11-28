// Tom's Great Escape — the game itself: states, physics, the HUD, the
// end screens, particles and screen shake. The world, the farmer, the art
// and the sound each live in their own file; this one conducts them.
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DOUBLE_JUMP_VELOCITY,
  ESCAPE_DISTANCE_M,
  GRAVITY,
  GROUND_Y,
  INVINCIBLE_SECONDS,
  JUMP_VELOCITY,
  SCORE_CORN,
  SCORE_GOLDEN_CORN,
  SCORE_PER_METER,
  SCORE_STAGE_BONUS,
  SLIDE_SECONDS,
  START_LIVES,
  TURKEY_HEIGHT,
  TURKEY_SLIDE_HEIGHT,
  TURKEY_WIDTH,
  TURKEY_X,
} from './config.js';
import { drawBackground, drawCleaverWarning, drawCorn, drawFarmer, drawObstacle, drawPie, drawTurkey } from './art.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { makeRng } from './random.js';

const BEST_KEY = 'toms-great-escape-best';

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.rng = makeRng((Date.now() % 2147483647) || 1);
    this.world = new World(this.rng);
    this.farmer = new Farmer();
    this.state = 'title';
    this.time = 0;
    this.runPhase = 0;
    this.score = 0;
    this.cornCount = 0;
    this.lives = START_LIVES;
    this.best = this.loadBest();
    this.turkeyY = GROUND_Y - TURKEY_HEIGHT;
    this.vy = 0;
    this.grounded = true;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.invincibleTimer = 0;
    this.shakeSeconds = 0;
    this.particles = [];
    this.floaters = [];
    this.thrownCorn = [];
    this.titleDistancePx = 0;
    this.lastTimestamp = 0;
    this.alarmCooldown = 0;
    this.muteButton = { x: CANVAS_WIDTH - 44, y: 12, w: 32, h: 32 };
    this.pauseButton = { x: CANVAS_WIDTH - 84, y: 12, w: 32, h: 32 };
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    if (Math.floor(this.score) <= this.best) return;
    this.best = Math.floor(this.score);
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // Private mode or a host that blocks storage: best lives in memory.
    }
  }

  get turkeyBox() {
    const height = this.sliding ? TURKEY_SLIDE_HEIGHT : TURKEY_HEIGHT;
    return {
      left: TURKEY_X + 6,
      right: TURKEY_X + TURKEY_WIDTH - 6,
      top: this.turkeyY + (TURKEY_HEIGHT - height),
      bottom: this.turkeyY + TURKEY_HEIGHT,
    };
  }

  resetRun() {
    this.rng = makeRng((Date.now() % 2147483647) || 1);
    this.world = new World(this.rng);
    this.farmer.reset();
    this.score = 0;
    this.cornCount = 0;
    this.lives = START_LIVES;
    this.turkeyY = GROUND_Y - TURKEY_HEIGHT;
    this.vy = 0;
    this.grounded = true;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.invincibleTimer = 0;
    this.shakeSeconds = 0;
    this.particles = [];
    this.floaters = [];
    this.thrownCorn = [];
    this.input.clearAll();
  }

  startRun() {
    this.resetRun();
    this.state = 'play';
    this.sound.unlock();
    this.sound.gobble();
    this.sound.startMusic();
  }

  endRun(caught) {
    this.state = caught ? 'caught' : 'escaped';
    this.saveBest();
    this.sound.stopMusic();
    if (caught) this.sound.caught();
    else this.sound.victory();
  }

  start() {
    const loop = (timestamp) => {
      const dt = Math.min(0.033, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000 || 0.016));
      this.lastTimestamp = timestamp;
      this.time += dt;
      this.update(dt);
      this.render();
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
  }

  // -- input ---------------------------------------------------------------

  handleClick(click) {
    if (!click) return false;
    if (this.pointIn(click, this.muteButton)) {
      const muted = this.sound.toggleMute();
      this.floaters.push({ x: click.x, y: click.y + 24, text: muted ? 'MUTED' : 'SOUND ON', seconds: 1 });
      return true;
    }
    if (this.state === 'play' && this.pointIn(click, this.pauseButton)) {
      this.state = 'paused';
      return true;
    }
    return false;
  }

  pointIn(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  // -- update ---------------------------------------------------------------

  update(dt) {
    // Global keys.
    if (this.input.consumeMute()) {
      const muted = this.sound.toggleMute();
      this.floaters.push({ x: CANVAS_WIDTH / 2, y: 120, text: muted ? 'MUTED' : 'SOUND ON', seconds: 1 });
    }
    const click = this.input.consumeClick();
    if (click) this.handleClick(click);

    if (this.state === 'title') {
      this.titleDistancePx += 60 * dt;
      this.runPhase += dt * 8;
      if (this.input.consumeAny() || this.input.consumeRestart()) this.startRun();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.consumePause() || this.input.consumeRestart()) this.state = 'play';
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.consumeRestart() || this.input.consumeAny()) this.startRun();
      this.updateParticles(dt);
      return;
    }
    if (this.state !== 'play') return;

    if (this.input.consumePause()) {
      this.state = 'paused';
      return;
    }
    if (this.input.consumeJump()) this.tryJump();
    if (this.input.consumeSlide()) this.trySlide();
    if (this.input.consumeToss()) this.tryTossCorn();

    // Physics.
    this.runPhase += dt * 9;
    this.vy += GRAVITY * dt;
    this.turkeyY += this.vy * dt;
    if (this.turkeyY >= GROUND_Y - TURKEY_HEIGHT) {
      if (!this.grounded && this.vy > 300) this.spawnDust();
      this.turkeyY = GROUND_Y - TURKEY_HEIGHT;
      this.vy = 0;
      this.grounded = true;
      this.jumpsUsed = 0;
    } else {
      this.grounded = false;
    }
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
    if (this.shakeSeconds > 0) this.shakeSeconds -= dt;
    if (this.alarmCooldown > 0) this.alarmCooldown -= dt;

    const box = this.turkeyBox;
    this.world.update(dt, box);
    for (const event of this.world.drainEvents()) {
      if (event === 'stage') {
        this.score += SCORE_STAGE_BONUS;
        this.sound.stageClear();
        this.floaters.push({ x: CANVAS_WIDTH / 2, y: 150, text: `STAGE BONUS +${SCORE_STAGE_BONUS}`, seconds: 1.6 });
      } else if (event === 'cleaverSlam') {
        this.takeHit('cleaver');
      }
    }

    // Pickups.
    for (const pickup of this.world.collectPickups(box)) {
      if (pickup.kind === 'pie') {
        this.lives = Math.min(3, this.lives + 1);
        this.sound.golden();
        this.floaters.push({ x: pickup.x, y: pickup.y - 20, text: '+1 LIFE!', seconds: 1.4 });
      } else if (pickup.kind === 'golden') {
        this.score += SCORE_GOLDEN_CORN;
        this.cornCount += 1;
        this.farmer.onCornEaten();
        this.sound.golden();
        this.floaters.push({ x: pickup.x, y: pickup.y - 20, text: `+${SCORE_GOLDEN_CORN}`, seconds: 1 });
        this.spawnSparkle(pickup.x, pickup.y);
      } else {
        this.score += SCORE_CORN;
        this.cornCount += 1;
        this.farmer.onCornEaten();
        this.sound.pickup();
        this.floaters.push({ x: pickup.x, y: pickup.y - 20, text: `+${SCORE_CORN}`, seconds: 0.9 });
        this.spawnSparkle(pickup.x, pickup.y);
      }
    }

    // Obstacle hits.
    const hit = this.world.checkObstacleHit(box);
    if (hit && this.invincibleTimer <= 0) this.takeHit(hit.kind);

    // Distance score and the farmer.
    this.score += this.world.speed * dt * SCORE_PER_METER / 12;
    this.farmer.update(dt, this.world.speed);
    if (this.farmer.warning && this.alarmCooldown <= 0) {
      this.sound.alarm();
      this.alarmCooldown = 1.1;
    }
    if (this.farmer.caught) {
      this.endRun(true);
      return;
    }
    if (this.world.distanceM >= ESCAPE_DISTANCE_M) {
      this.endRun(false);
      return;
    }

    this.updateParticles(dt);
    this.updateFloaters(dt);
    this.updateThrownCorn(dt);
  }

  tryJump() {
    if (this.grounded) {
      this.vy = JUMP_VELOCITY;
      this.grounded = false;
      this.jumpsUsed = 1;
      this.sliding = false;
      this.sound.jump();
      this.spawnDust();
    } else if (this.jumpsUsed < 2) {
      this.vy = DOUBLE_JUMP_VELOCITY;
      this.jumpsUsed = 2;
      this.sound.doubleJump();
      this.spawnFeathers(TURKEY_X + 30, this.turkeyY + 40, 4);
    }
  }

  trySlide() {
    if (!this.grounded) return;
    this.sliding = true;
    this.slideTimer = SLIDE_SECONDS;
    this.sound.slide();
  }

  tryTossCorn() {
    if (this.cornCount <= 0) {
      this.floaters.push({ x: TURKEY_X + 30, y: this.turkeyY - 10, text: 'NO CORN! GRAB SOME FIRST', seconds: 1 });
      return;
    }
    this.cornCount -= 1;
    this.farmer.onCornTossed();
    this.sound.toss();
    this.thrownCorn.push({ x: TURKEY_X - 10, y: this.turkeyY + 10, vx: -260, vy: -160, seconds: 0.9 });
    window.setTimeout(() => this.sound.peck(), 450);
  }

  takeHit(kind) {
    if (this.invincibleTimer > 0) return;
    this.lives -= 1;
    this.invincibleTimer = INVINCIBLE_SECONDS;
    this.shakeSeconds = 0.35;
    this.farmer.onStumble();
    this.sound.hit();
    this.spawnFeathers(TURKEY_X + 30, this.turkeyY + 20, 12);
    this.floaters.push({ x: TURKEY_X + 30, y: this.turkeyY - 24, text: kind === 'cleaver' ? 'THE CLEAVER!' : 'OUCH!', seconds: 1.2 });
    if (this.lives <= 0) this.endRun(true);
  }

  spawnDust() {
    for (let i = 0; i < 5; i += 1) {
      this.particles.push({
        x: TURKEY_X + 10 + Math.random() * 40,
        y: GROUND_Y - 2,
        vx: -40 - Math.random() * 60,
        vy: -20 - Math.random() * 40,
        size: 3 + Math.random() * 4,
        color: '#c9bda6',
        seconds: 0.5,
      });
    }
  }

  spawnSparkle(x, y) {
    for (let i = 0; i < 6; i += 1) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 120,
        vy: (Math.random() - 0.5) * 120,
        size: 2 + Math.random() * 3,
        color: '#ffd94a',
        seconds: 0.45,
      });
    }
  }

  spawnFeathers(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 160,
        vy: -40 - Math.random() * 120,
        size: 3 + Math.random() * 4,
        color: ['#8d5a2b', '#b5651d', '#e8862e'][i % 3],
        seconds: 0.8,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.seconds -= dt;
    }
    this.particles = this.particles.filter((p) => p.seconds > 0);
  }

  updateFloaters(dt) {
    for (const f of this.floaters) {
      f.y -= 28 * dt;
      f.seconds -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.seconds > 0);
  }

  updateThrownCorn(dt) {
    for (const c of this.thrownCorn) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 700 * dt;
      c.seconds -= dt;
    }
    this.thrownCorn = this.thrownCorn.filter((c) => c.seconds > 0);
  }

  // -- render ---------------------------------------------------------------

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shakeSeconds > 0) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8);
    }
    const stage = this.world.stage;
    const distancePx = this.state === 'title' ? this.titleDistancePx : this.world.distancePx;
    drawBackground(ctx, stage, distancePx, this.time);

    if (this.state === 'title') {
      this.renderTitleWorld(ctx);
      this.renderTitle(ctx);
      ctx.restore();
      return;
    }

    this.renderWorld(ctx);
    this.renderTurkey(ctx);
    this.renderFarmer(ctx);
    this.renderParticles(ctx);
    this.renderFloaters(ctx);
    this.renderHud(ctx);

    if (this.state === 'paused') this.renderPaused(ctx);
    if (this.state === 'caught') this.renderCaught(ctx);
    if (this.state === 'escaped') this.renderEscaped(ctx);
    ctx.restore();
  }

  renderTitleWorld(ctx) {
    // Tom runs in place on the farmyard while the title sits over him,
    // Bram chasing in from the left.
    drawFarmer(ctx, 30, GROUND_Y - 58, this.runPhase);
    drawTurkey(ctx, 880, GROUND_Y - TURKEY_HEIGHT, 'run', this.runPhase);
  }

  renderWorld(ctx) {
    for (const obstacle of this.world.obstacles) {
      if (obstacle.kind === 'cleaver' && obstacle.phase === 'warning') {
        // The blade hangs raised above its warning marker, about to drop.
        drawCleaverWarning(ctx, obstacle.x + obstacle.w / 2, GROUND_Y, this.time);
        drawObstacle(ctx, 'cleaver', obstacle.x, GROUND_Y, obstacle.w, obstacle.h, {
          time: this.time,
          dropY: obstacle.dropY,
          stuck: false,
        });
        continue;
      }
      drawObstacle(ctx, obstacle.kind, obstacle.x, GROUND_Y, obstacle.w, obstacle.h, {
        time: this.time,
        dropY: obstacle.dropY,
        stuck: obstacle.phase === 'stuck',
      });
    }
    for (const pickup of this.world.pickups) {
      if (pickup.taken) continue;
      if (pickup.kind === 'pie') drawPie(ctx, pickup.x, pickup.y, this.time);
      else drawCorn(ctx, pickup.x, pickup.y, pickup.kind === 'golden', this.time);
    }
    for (const corn of this.thrownCorn) drawCorn(ctx, corn.x, corn.y, false, this.time);
  }

  renderTurkey(ctx) {
    if (this.invincibleTimer > 0 && Math.floor(this.time * 12) % 2 === 0) return;
    const pose = this.sliding ? 'slide' : !this.grounded ? 'jump' : this.farmer.warning ? 'scared' : 'run';
    drawTurkey(ctx, TURKEY_X, this.turkeyY, pose, this.runPhase);
  }

  renderFarmer(ctx) {
    // The end screens draw their own farmer; the chase farmer only runs
    // while the run is live.
    if (this.state === 'caught' || this.state === 'escaped') return;
    const x = this.farmer.screenX(TURKEY_X);
    if (x < -60) return;
    drawFarmer(ctx, x, GROUND_Y - 58, this.runPhase, this.farmer.warning);
    if (this.farmer.warning) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      const bubbleX = Math.max(56, Math.min(CANVAS_WIDTH - 56, x + 30));
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.roundRect(bubbleX - 34, GROUND_Y - 150, 68, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#b8322a';
      ctx.fillText('HEY! GET BACK HERE!', bubbleX, GROUND_Y - 132);
    }
  }

  renderParticles(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.seconds / 0.8);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  renderFloaters(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.seconds));
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#7d4c22';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  renderHud(ctx) {
    const stage = this.world.stage;
    // Top bar.
    ctx.fillStyle = 'rgba(28, 20, 16, 0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SCORE ${Math.floor(this.score)}`, 16, 28);
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`CORN x${this.cornCount}  (X to toss)`, 16, 52);

    // Stage + distance progress, centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${stage.name}  ·  ${Math.floor(this.world.distanceM)}m / ${ESCAPE_DISTANCE_M}m`, CANVAS_WIDTH / 2, 24);
    const barX = CANVAS_WIDTH / 2 - 130;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(barX, 34, 260, 10);
    ctx.fillStyle = '#7da13c';
    ctx.fillRect(barX, 34, 260 * Math.min(1, this.world.distanceM / ESCAPE_DISTANCE_M), 10);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('TOM', barX - 8, 44);
    ctx.fillText('OVEN', barX + 268, 44);

    // Lives, right (before the buttons): drawn hearts, full or empty.
    for (let i = 0; i < 3; i += 1) {
      const hx = CANVAS_WIDTH - 200 + i * 30;
      this.drawHeart(ctx, hx + 10, 22, i < this.lives);
    }
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`BEST ${Math.max(this.best, Math.floor(this.score))}`, CANVAS_WIDTH - 200, 52);

    // Buttons.
    this.renderIconButton(ctx, this.pauseButton, 'II');
    this.renderIconButton(ctx, this.muteButton, this.sound.muted ? '✕' : '♪');

    // Farmer chase bar along the bottom.
    const chaseY = CANVAS_HEIGHT - 26;
    ctx.fillStyle = 'rgba(28, 20, 16, 0.55)';
    ctx.fillRect(0, chaseY - 8, CANVAS_WIDTH, 34);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FARMER', 14, chaseY + 12);
    const trackX = 90;
    const trackW = CANVAS_WIDTH - 180;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(trackX, chaseY + 2, trackW, 8);
    const gapFrac = Math.min(1, this.farmer.gapM / 34);
    ctx.fillStyle = this.farmer.warning ? '#d8281e' : '#ffd94a';
    ctx.fillRect(trackX, chaseY + 2, trackW * gapFrac, 8);
    // Farmer marker (left, straw hat) chases the turkey marker (right).
    ctx.fillStyle = '#d8b13a';
    ctx.beginPath();
    ctx.ellipse(trackX - 14, chaseY + 2, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(trackX - 14, chaseY - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    const tomX = trackX + trackW * gapFrac;
    ctx.fillStyle = '#8d5a2b';
    ctx.beginPath();
    ctx.arc(tomX, chaseY + 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(tomX + 7, chaseY - 1);
    ctx.lineTo(tomX + 14, chaseY + 2);
    ctx.lineTo(tomX + 7, chaseY + 5);
    ctx.closePath();
    ctx.fill();
    if (this.farmer.warning && this.state === 'play') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5a4a';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      const blink = Math.floor(this.time * 4) % 2 === 0;
      if (blink) ctx.fillText('SPOTTED! RUN!', CANVAS_WIDTH / 2, chaseY - 22);
    }

    // Stage banner (not over an end screen).
    if (this.world.stageBannerSeconds > 0 && this.state === 'play') {
      ctx.globalAlpha = Math.min(1, this.world.stageBannerSeconds);
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#7d4c22';
      ctx.lineWidth = 7;
      ctx.strokeText(stage.name, CANVAS_WIDTH / 2, 150);
      ctx.fillText(stage.name, CANVAS_WIDTH / 2, 150);
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(stage.banner, CANVAS_WIDTH / 2, 182);
      ctx.globalAlpha = 1;
    }
  }

  drawHeart(ctx, x, y, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-12, -2, -8, -12, 0, -5);
    ctx.bezierCurveTo(8, -12, 12, -2, 0, 8);
    ctx.closePath();
    if (full) {
      ctx.fillStyle = '#e83a2e';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  renderIconButton(ctx, rect, label) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
  }

  dim(ctx, alpha) {
    ctx.fillStyle = `rgba(20, 12, 8, ${alpha})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  panel(ctx, y, height) {
    ctx.fillStyle = 'rgba(28, 20, 16, 0.78)';
    ctx.beginPath();
    ctx.roundRect(130, y, CANVAS_WIDTH - 260, height, 18);
    ctx.fill();
    ctx.strokeStyle = '#d8a91c';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  renderTitle(ctx) {
    this.dim(ctx, 0.45);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
    ctx.strokeStyle = '#7d1f18';
    ctx.lineWidth = 8;
    ctx.strokeText("TOM'S GREAT ESCAPE", CANVAS_WIDTH / 2, 120);
    ctx.fillText("TOM'S GREAT ESCAPE", CANVAS_WIDTH / 2, 120);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('— A Thanksgiving Breakout —', CANVAS_WIDTH / 2, 158);

    this.panel(ctx, 190, 190);
    ctx.fillStyle = '#fff';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Thanksgiving is coming. Farmer Bram has the oven on', CANVAS_WIDTH / 2, 228);
    ctx.fillText('and the cleaver sharpened. Run 1,000 metres through', CANVAS_WIDTH / 2, 254);
    ctx.fillText('the farmyard, the barn and the kitchen — to the woods!', CANVAS_WIDTH / 2, 280);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('SPACE / CLICK — jump (twice for a double jump)   ↓ — slide', CANVAS_WIDTH / 2, 316);
    ctx.fillText('X — toss corn to make the farmer stop and peck', CANVAS_WIDTH / 2, 342);
    if (this.best > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE: ${this.best}`, CANVAS_WIDTH / 2, 368);
    }

    const pulse = 0.7 + Math.sin(this.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', CANVAS_WIDTH / 2, 440);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('P pause · M mute · An original game — all art and sound drawn and synthesised in code', CANVAS_WIDTH / 2, 500);
  }

  renderStats(ctx, y) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SCORE ${Math.floor(this.score)}    DISTANCE ${Math.floor(this.world.distanceM)}m    CORN ${this.cornCount}`, CANVAS_WIDTH / 2, y);
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`Best score: ${Math.max(Math.floor(this.best), Math.floor(this.score))}  ·  Reached: ${this.world.stage.name}`, CANVAS_WIDTH / 2, y + 28);
  }

  renderCaught(ctx) {
    this.dim(ctx, 0.6);
    // Bram has Tom: draw them centre-stage.
    drawFarmer(ctx, CANVAS_WIDTH / 2 - 120, 300, 0, true);
    drawTurkey(ctx, CANVAS_WIDTH / 2 - 30, 300, 'caught', 0, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a4a';
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.strokeStyle = '#5d0f0a';
    ctx.lineWidth = 8;
    ctx.strokeText('CAUGHT!', CANVAS_WIDTH / 2, 110);
    ctx.fillText('CAUGHT!', CANVAS_WIDTH / 2, 110);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Farmer Bram got Tom… Thanksgiving dinner is served.', CANVAS_WIDTH / 2, 150);
    this.panel(ctx, 350, 96);
    this.renderStats(ctx, 392);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    const pulse = 0.7 + Math.sin(this.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', CANVAS_WIDTH / 2, 500);
    ctx.globalAlpha = 1;
  }

  renderEscaped(ctx) {
    this.dim(ctx, 0.45);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ddb4a';
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.strokeStyle = '#1f4d0f';
    ctx.lineWidth = 8;
    ctx.strokeText('ESCAPED!', CANVAS_WIDTH / 2, 110);
    ctx.fillText('ESCAPED!', CANVAS_WIDTH / 2, 110);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Tom made it to the woods — no Thanksgiving dinner today!', CANVAS_WIDTH / 2, 150);
    drawTurkey(ctx, CANVAS_WIDTH / 2, 300, 'idle', this.time);
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Gobble gobble!', CANVAS_WIDTH / 2, 330);
    this.panel(ctx, 350, 96);
    this.renderStats(ctx, 392);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    const pulse = 0.7 + Math.sin(this.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', CANVAS_WIDTH / 2, 500);
    ctx.globalAlpha = 1;
  }

  renderPaused(ctx) {
    this.dim(ctx, 0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, 240);
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep running — the farmer waits for no turkey.', CANVAS_WIDTH / 2, 282);
  }
}
