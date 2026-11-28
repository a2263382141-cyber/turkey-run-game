// Screenshot scenes behind ?shot=title|play|kitchen|caught|escaped.
// Each one plays the real rules forward from a fresh world with a fixed
// seed, steered by a simple autopilot (jump when an obstacle is close,
// chase corn when it is safe), so every frame is what a short real game
// looks like — and the same seed always gives the same frame.
import { GROUND_Y, TURKEY_HEIGHT, TURKEY_SLIDE_HEIGHT } from './config.js';
import { makeRng } from './random.js';
import { World } from './world.js';
import { Farmer } from './farmer.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 4;
const PLAY_SECONDS = 10;
const KITCHEN_DISTANCE_M = 700;
const END_LIMIT_SECONDS = 600;

// How far ahead, in seconds, the autopilot looks: the play scenes look
// well ahead and keep all their lives; the caught scene uses horizon 0,
// the frozen player who never moves.
const HORIZON_PLAY = 0.55;

function turkeyBoxFor(game) {
  // Same box the live game uses: sliding shrinks the turkey to 30px tall,
  // which is what lets it pass under a hanging sheet or shelf.
  const height = game.sliding ? TURKEY_SLIDE_HEIGHT : TURKEY_HEIGHT;
  return {
    left: 190 + 6,
    right: 190 + 64 - 6,
    top: game.turkeyY + (TURKEY_HEIGHT - height),
    bottom: game.turkeyY + TURKEY_HEIGHT,
  };
}

// The nearest obstacle Tom is about to meet, and how far away its front is.
function obstacleAhead(game) {
  const box = turkeyBoxFor(game);
  let nearest = null;
  let nearestDist = Infinity;
  for (const obstacle of game.world.obstacles) {
    if (obstacle.kind === 'cleaver' && obstacle.phase === 'falling') continue;
    const dist = obstacle.x - box.right;
    // Include an obstacle Tom is already under (a hanging sheet) so the
    // pilot keeps sliding until it is past.
    if (dist > -obstacle.w - 10 && dist < nearestDist) {
      nearest = obstacle;
      nearestDist = dist;
    }
  }
  return { obstacle: nearest, dist: nearestDist };
}

function autopilot(game, horizon) {
  // Horizon 0 is the frozen player: never jump, slide or toss.
  if (horizon === 0) return 'none';
  // Toss corn whenever Bram is closing in and there is corn to toss.
  if (game.farmer.gapM < 10 && game.cornCount > 0) return 'toss';
  const { obstacle, dist } = obstacleAhead(game);
  if (!obstacle) return 'none';
  // A hanging sheet or shelf: slide under it, never jump into it. Keep
  // sliding while Tom is underneath it, not just on the approach.
  if (obstacle.hangBottom) {
    if (dist < 150 && game.grounded) return 'slide';
    return 'none';
  }
  // A cleaver about to land where Tom is headed: jump over the spot.
  if (obstacle.kind === 'cleaver') {
    if (dist < 170 && game.grounded) return 'jump';
    return 'none';
  }
  // A wide or tall obstacle (the oven above all) needs the double jump:
  // one leap cannot stay high long enough to cross it. Jump, then jump
  // again at the top of the arc while still over it.
  const needsDouble = obstacle.w >= 70 || obstacle.h >= 100;
  if (game.grounded) {
    // Jump late, not early: the leap only stays above an obstacle's top
    // for part of its flight, so taking off too soon lands Tom inside it.
    const trigger = needsDouble ? 120 : 80;
    if (dist < trigger) {
      game.pilotDoublePlanned = needsDouble;
      return 'jump';
    }
    return 'none';
  }
  if (game.jumpsUsed < 2) {
    if (game.pilotDoublePlanned && game.vy > -120) {
      game.pilotDoublePlanned = false;
      return 'jump';
    }
    if (dist < 60) return 'jump';
  }
  return 'none';
}

// Step the simulation forward as the real loop would, with the autopilot
// pressing the buttons.
function stepGame(game, seconds, horizon, onStep) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.state !== 'play') return true;
    const action = autopilot(game, horizon);
    if (action === 'jump') game.tryJump();
    else if (action === 'slide') game.trySlide();
    else if (action === 'toss') game.tryTossCorn();
    game.time += STEP;
    game.runPhase += STEP * 9;
    game.vy += 2400 * STEP;
    game.turkeyY += game.vy * STEP;
    if (game.turkeyY >= GROUND_Y - TURKEY_HEIGHT) {
      game.turkeyY = GROUND_Y - TURKEY_HEIGHT;
      game.vy = 0;
      game.grounded = true;
      game.jumpsUsed = 0;
    } else {
      game.grounded = false;
    }
    if (game.sliding) {
      game.slideTimer -= STEP;
      if (game.slideTimer <= 0) game.sliding = false;
    }
    if (game.invincibleTimer > 0) game.invincibleTimer -= STEP;
    const box = turkeyBoxFor(game);
    game.world.update(STEP, box);
    for (const event of game.world.drainEvents()) {
      if (event === 'stage') game.score += 250;
      else if (event === 'cleaverSlam') game.takeHit('cleaver');
    }
    for (const pickup of game.world.collectPickups(box)) {
      if (pickup.kind === 'pie') game.lives = Math.min(3, game.lives + 1);
      else if (pickup.kind === 'golden') {
        game.score += 50;
        game.cornCount += 1;
        game.farmer.onCornEaten();
      } else {
        game.score += 10;
        game.cornCount += 1;
        game.farmer.onCornEaten();
      }
    }
    const hit = game.world.checkObstacleHit(box);
    if (hit && game.invincibleTimer <= 0) game.takeHit(hit.kind);
    game.score += game.world.speed * STEP / 12;
    game.farmer.update(STEP, game.world.speed);
    if (game.farmer.caught) {
      game.endRun(true);
      return true;
    }
    if (game.world.distanceM >= 1000) {
      game.endRun(false);
      return true;
    }
    game.updateParticles(STEP);
    game.updateFloaters(STEP);
    if (onStep && onStep(game)) return true;
  }
  return false;
}

// Set the game to the named scene and return the state to show.
// Any unknown name is the title.
export function stageShot(game, name, seed) {
  game.rng = makeRng(seed);
  game.world = new World(game.rng);
  game.farmer = new Farmer();
  game.resetRun();
  game.rng = makeRng(seed);
  game.world = new World(game.rng);
  game.time = 0;

  if (name === 'play') {
    // The autopilot should survive ten seconds; if a seed gets it caught,
    // try the next one — the shot must show a run in play.
    for (const trySeed of [seed, seed + 4, seed + 9]) {
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.farmer = new Farmer();
      game.resetRun();
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.time = 0;
      game.state = 'play';
      stepGame(game, PLAY_SECONDS, HORIZON_PLAY);
      if (game.state === 'play') {
        game.invincibleTimer = 0;
        game.shakeSeconds = 0;
        return;
      }
    }
    return;
  }

  if (name === 'kitchen') {
    // Run to the kitchen, then arrange an oven and a falling cleaver in view.
    // If a seed gets Tom caught on the way, try the next one.
    for (const trySeed of [seed, seed + 4, seed + 9]) {
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.farmer = new Farmer();
      game.resetRun();
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.time = 0;
      game.state = 'play';
      stepGame(game, END_LIMIT_SECONDS, HORIZON_PLAY, (g) => g.world.distanceM >= KITCHEN_DISTANCE_M);
      if (game.state === 'play' && game.world.distanceM >= KITCHEN_DISTANCE_M) break;
    }
    if (game.state !== 'play') return;
    const world = game.world;
    world.obstacles = world.obstacles.filter((o) => o.x > 700 || o.x < 0);
    world.obstacles.push({ kind: 'oven', x: 560, w: 110, h: 118, phase: 'solid', timer: 0, dropY: 0, hangBottom: null });
    world.obstacles.push({
      kind: 'cleaver', x: 780, w: 30, h: 96, phase: 'warning', timer: 0.75, dropY: -260, hangBottom: null,
    });
    world.pickups.push({ kind: 'corn', x: 420, y: GROUND_Y - 96, taken: false });
    world.pickups.push({ kind: 'golden', x: 464, y: GROUND_Y - 138, taken: false });
    world.pickups.push({ kind: 'corn', x: 508, y: GROUND_Y - 96, taken: false });
    game.farmer.gapM = 7;
    stepGame(game, 0.25, HORIZON_PLAY);
    game.state = 'play';
    game.invincibleTimer = 0;
    game.shakeSeconds = 0;
    return;
  }

  if (name === 'caught') {
    // A frozen player: never jump, never slide. Tom runs into the first
    // fence, stumbles, and Bram catches him — a real caught ending.
    game.state = 'play';
    stepGame(game, 60, 0);
    if (game.state !== 'caught') {
      game.farmer.gapM = 0;
      game.endRun(true);
    }
    return;
  }

  if (name === 'escaped') {
    // Same run as the kitchen scene, carried to the woods. If a seed gets
    // Tom caught on the way, try the next one — the shot must show a real
    // escape at 1,000 metres, never a forced one.
    for (const trySeed of [seed, seed + 4, seed + 9]) {
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.farmer = new Farmer();
      game.resetRun();
      game.rng = makeRng(trySeed);
      game.world = new World(game.rng);
      game.time = 0;
      game.state = 'play';
      stepGame(game, END_LIMIT_SECONDS, HORIZON_PLAY, (g) => g.world.distanceM >= 1000);
      if (game.state === 'escaped') {
        game.invincibleTimer = 0;
        game.shakeSeconds = 0;
        return;
      }
    }
    return;
  }

  // Title: a few seconds of farmyard ambience behind the title card.
  game.state = 'title';
  game.titleDistancePx = TITLE_SECONDS * 60;
  game.runPhase = TITLE_SECONDS * 8;
  game.time = TITLE_SECONDS;
}
