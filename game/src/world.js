// The road ahead: spawning obstacles and corn per stage, moving the world,
// and answering "did Tom hit anything / grab anything?". Cleavers telegraph,
// slam, then stick in the floor as something to jump.
import {
  CANVAS_WIDTH,
  GROUND_Y,
  OBSTACLES,
  PIXELS_PER_METER,
  STAGES,
} from './config.js';
import { pick, range } from './random.js';

const CLEAVER_WARN_SECONDS = 0.75;
const CLEAVER_FALL_SECONDS = 0.12;
const CLEAVER_STUCK_SECONDS = 1.6;
// The cleaver hangs raised (dropY -260) and slams to stuck (dropY 48),
// where its blade tip rests on the floorboards.
const CLEAVER_RAISED_DROP_Y = -260;
const CLEAVER_STUCK_DROP_Y = 48;

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.distanceM = 0;
    this.distancePx = 0;
    this.obstacles = [];
    this.pickups = [];
    this.events = [];
    this.stageIndex = 0;
    this.stageBannerSeconds = 0;
    this.pieSpawned = false;
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get speed() {
    return this.stage.speed;
  }

  stageFor(distanceM) {
    for (let i = STAGES.length - 1; i >= 0; i -= 1) {
      if (distanceM >= STAGES[i].fromM) return i;
    }
    return 0;
  }

  update(dt, turkeyBox) {
    this.events = [];
    const speed = this.speed;
    this.distancePx += speed * dt;
    this.distanceM = this.distancePx / PIXELS_PER_METER;

    const newStage = this.stageFor(this.distanceM);
    if (newStage !== this.stageIndex) {
      this.stageIndex = newStage;
      this.stageBannerSeconds = 2.6;
      this.events.push('stage');
    }
    if (this.stageBannerSeconds > 0) this.stageBannerSeconds -= dt;

    // Move everything left.
    for (const obstacle of this.obstacles) obstacle.x -= speed * dt;
    for (const pickup of this.pickups) pickup.x -= speed * dt;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -80);
    this.pickups = this.pickups.filter((p) => p.x > -60 && !p.taken);

    // Cleaver state machine.
    for (const obstacle of this.obstacles) {
      if (obstacle.kind !== 'cleaver') continue;
      if (obstacle.phase === 'warning') {
        obstacle.timer -= dt;
        if (obstacle.timer <= 0) {
          obstacle.phase = 'falling';
          obstacle.timer = CLEAVER_FALL_SECONDS;
        }
      } else if (obstacle.phase === 'falling') {
        obstacle.timer -= dt;
        obstacle.dropY =
          CLEAVER_RAISED_DROP_Y +
          (1 - Math.max(0, obstacle.timer) / CLEAVER_FALL_SECONDS) *
            (CLEAVER_STUCK_DROP_Y - CLEAVER_RAISED_DROP_Y);
        if (obstacle.timer <= 0) {
          obstacle.phase = 'stuck';
          obstacle.timer = CLEAVER_STUCK_SECONDS;
          obstacle.dropY = CLEAVER_STUCK_DROP_Y;
          // Slam check: Tom on the ground under the blade is hit.
          if (
            turkeyBox &&
            turkeyBox.bottom > GROUND_Y - 46 &&
            turkeyBox.right > obstacle.x - 6 &&
            turkeyBox.left < obstacle.x + obstacle.w + 6
          ) {
            this.events.push('cleaverSlam');
          }
        }
      } else if (obstacle.phase === 'stuck') {
        obstacle.timer -= dt;
      }
    }

    // Spawn ahead: when the rightmost thing on screen has nearly arrived,
    // lay the next pattern after it, so the road is never empty for long.
    const stage = this.stage;
    const lastRight = this.obstacles.length
      ? Math.max(...this.obstacles.map((o) => o.x + o.w))
      : 0;
    const lastPickup = this.pickups.length
      ? Math.max(...this.pickups.map((p) => p.x))
      : 0;
    if (Math.max(lastRight, lastPickup) < CANVAS_WIDTH + 60) {
      const gap = range(this.rng, stage.spawnGapMin, stage.spawnGapMax);
      const x = Math.max(Math.max(lastRight, lastPickup) + gap, CANVAS_WIDTH + 80);
      this.spawnPattern(x);
    }
  }

  spawnPattern(x) {
    const stage = this.stage;
    const roll = this.rng();
    const gap = range(this.rng, stage.spawnGapMin, stage.spawnGapMax);

    if (stage.id === 'kitchen' && roll < 0.3) {
      // Cleaver ambush: a warning, then the blade.
      this.obstacles.push({
        kind: 'cleaver',
        x: x + 60,
        w: OBSTACLES.cleaver.w,
        h: OBSTACLES.cleaver.h,
        phase: 'warning',
        timer: CLEAVER_WARN_SECONDS,
        dropY: CLEAVER_RAISED_DROP_Y,
      });
      return;
    }

    if (roll < 0.16) {
      // A corn arc on its own — a breather and a snack.
      this.spawnCornArc(x, false);
      return;
    }

    if (roll < 0.22 && !this.pieSpawned && this.distanceM > 150) {
      // One pumpkin pie per run, high up: jump for a spare life.
      this.pieSpawned = true;
      this.pickups.push({ kind: 'pie', x: x + 40, y: GROUND_Y - 150, taken: false });
      this.obstacles.push(this.makeObstacle(pick(this.rng, stage.obstacles.filter((k) => k !== 'cleaver' && k !== 'oven')), x + 160));
      return;
    }

    const kind = pick(this.rng, stage.obstacles.filter((k) => k !== 'cleaver'));
    this.obstacles.push(this.makeObstacle(kind, x));
    // Corn over (or just past) the obstacle rewards the jump — but never
    // inside a hanging sheet or shelf, where it would be unreachable.
    if (kind !== 'line' && kind !== 'shelf' && this.rng() < 0.55) this.spawnCornArc(x + 10, this.rng() < 0.12);
    if (this.rng() < 0.18) {
      const kind2 = pick(this.rng, stage.obstacles.filter((k) => k !== 'cleaver' && k !== 'oven'));
      this.obstacles.push(this.makeObstacle(kind2, x + 190));
    }
  }

  makeObstacle(kind, x) {
    const shape = OBSTACLES[kind];
    return {
      kind,
      x,
      w: shape.w,
      h: shape.h,
      hangBottom: shape.hangBottom ?? null,
      phase: 'solid',
      timer: 0,
      dropY: 0,
    };
  }

  spawnCornArc(x, golden) {
    const heights = [GROUND_Y - 96, GROUND_Y - 138, GROUND_Y - 96];
    heights.forEach((y, i) => {
      this.pickups.push({
        kind: golden && i === 1 ? 'golden' : 'corn',
        x: x + i * 44,
        y,
        taken: false,
      });
    });
  }

  // AABB overlap between Tom's box and any solid obstacle. A hanging
  // obstacle's solid part stops hangBottom px above the ground, so a
  // sliding turkey (30px tall) passes underneath it.
  checkObstacleHit(turkeyBox) {
    for (const obstacle of this.obstacles) {
      if (obstacle.kind === 'cleaver' && obstacle.phase !== 'stuck') continue;
      const top = GROUND_Y - obstacle.h;
      const bottom = obstacle.hangBottom !== null && obstacle.hangBottom !== undefined
        ? GROUND_Y - obstacle.hangBottom
        : GROUND_Y;
      if (
        turkeyBox.right > obstacle.x + 6 &&
        turkeyBox.left < obstacle.x + obstacle.w - 6 &&
        turkeyBox.bottom > top + 8 &&
        turkeyBox.top < bottom
      ) {
        return obstacle;
      }
    }
    return null;
  }

  // Pickups Tom runs through.
  collectPickups(turkeyBox) {
    const got = [];
    for (const pickup of this.pickups) {
      if (pickup.taken) continue;
      if (
        Math.abs(pickup.x - (turkeyBox.left + turkeyBox.right) / 2) < 42 &&
        Math.abs(pickup.y - (turkeyBox.top + turkeyBox.bottom) / 2) < 46
      ) {
        pickup.taken = true;
        got.push(pickup);
      }
    }
    return got;
  }

  drainEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }
}
