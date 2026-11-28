// Every picture in the game is drawn here, in canvas paths — no image files,
// no copied art. Tom the turkey, Farmer Bram, the farm, the barn, the kitchen
// and everything Tom trips over.
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// Tom the turkey, facing right. pose: 'run' | 'jump' | 'slide' | 'scared' | 'caught' | 'idle'.
// phase drives the leg and wing cycle; flip mirrors him for the end screens.
export function drawTurkey(ctx, x, y, pose, phase, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const runBob = pose === 'run' ? Math.sin(phase * 2) * 2 : 0;
  const legSwing = pose === 'run' ? Math.sin(phase * 2) * 10 : 0;
  const wingFlap = pose === 'jump' ? -0.9 : pose === 'run' ? Math.sin(phase * 2) * 0.35 : 0;

  if (pose === 'slide') {
    // Low and long: body stretched forward, tail up.
    ctx.translate(6, 26);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#8d5a2b';
    ellipse(ctx, 0, 0, 34, 15);
    ctx.fillStyle = '#a06a35';
    ellipse(ctx, -4, -4, 22, 11);
    ctx.fillStyle = '#6b3f1d';
    ellipse(ctx, 30, -6, 10, 5);
    // Head pokes out front, low.
    ctx.fillStyle = '#c98d4b';
    ellipse(ctx, 34, -8, 9, 8);
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(41, -10);
    ctx.lineTo(52, -6);
    ctx.lineTo(41, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d43d2a';
    ellipse(ctx, 36, 1, 3, 5);
    ctx.fillStyle = '#1c1410';
    ellipse(ctx, 36, -11, 2, 2);
    ctx.restore();
    return;
  }

  // Tail feathers: a fanned comic tail.
  ctx.save();
  ctx.translate(-26, -6 + runBob);
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.42 - 0.5);
    ctx.fillStyle = i % 2 === 0 ? '#b5651d' : '#8d4a1f';
    ellipse(ctx, -14, 0, 20, 8);
    ctx.fillStyle = '#e8862e';
    ellipse(ctx, -20, 0, 7, 4);
    ctx.restore();
  }
  ctx.restore();

  // Legs.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (pose === 'jump') {
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(-2, 32);
    ctx.moveTo(6, 22);
    ctx.lineTo(10, 32);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(-6 + legSwing, 32);
    ctx.moveTo(6, 22);
    ctx.lineTo(6 - legSwing, 32);
    ctx.stroke();
  }
  // Feet.
  ctx.fillStyle = '#e8862e';
  ellipse(ctx, -6 + (pose === 'run' ? legSwing : 0), 33, 7, 3);
  ellipse(ctx, 6 - (pose === 'run' ? legSwing : 0), 33, 7, 3);

  // Body.
  ctx.fillStyle = '#8d5a2b';
  ellipse(ctx, 0, 2 + runBob, 26, 26);
  ctx.fillStyle = '#a06a35';
  ellipse(ctx, 2, 8 + runBob, 18, 16);

  // Wing, flapping.
  ctx.save();
  ctx.translate(-4, -2 + runBob);
  ctx.rotate(wingFlap);
  ctx.fillStyle = '#6b3f1d';
  ellipse(ctx, -6, 4, 16, 9);
  ctx.fillStyle = '#7d4c22';
  ellipse(ctx, -8, 2, 10, 6);
  ctx.restore();

  // Neck and head.
  const scared = pose === 'scared' || pose === 'caught';
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath();
  ctx.moveTo(14, -14 + runBob);
  ctx.quadraticCurveTo(24, -30 + runBob, 18, -38 + runBob);
  ctx.lineTo(10, -38 + runBob);
  ctx.quadraticCurveTo(6, -26 + runBob, 6, -14 + runBob);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 15, -40 + runBob, 11, 10);
  // Beak.
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.moveTo(24, -42 + runBob);
  ctx.lineTo(36, -38 + runBob);
  ctx.lineTo(24, -35 + runBob);
  ctx.closePath();
  ctx.fill();
  // Wattle and snood.
  ctx.fillStyle = '#d43d2a';
  ellipse(ctx, 22, -31 + runBob, 3.5, 6);
  ellipse(ctx, 19, -48 + runBob, 2.5, 5);
  // Eye: wide with fear when scared.
  ctx.fillStyle = '#fff';
  ellipse(ctx, 18, -43 + runBob, scared ? 4.5 : 3.5, scared ? 4.5 : 3.5);
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, 19, -43 + runBob, 2, 2);
  ctx.restore();
}

// Farmer Bram, chasing from the left. phase drives his run cycle.
export function drawFarmer(ctx, x, y, phase, reaching = false) {
  ctx.save();
  ctx.translate(x, y);
  const legSwing = Math.sin(phase * 2) * 12;
  const bob = Math.abs(Math.sin(phase * 2)) * -3;

  // Legs and boots.
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 26);
  ctx.lineTo(-4 + legSwing, 48);
  ctx.moveTo(6, 26);
  ctx.lineTo(6 - legSwing, 48);
  ctx.stroke();
  ctx.fillStyle = '#4a3226';
  ellipse(ctx, -4 + legSwing, 50, 10, 5);
  ellipse(ctx, 6 - legSwing, 50, 10, 5);

  // Body: red plaid shirt, blue overalls.
  ctx.translate(0, bob);
  ctx.fillStyle = '#b8322a';
  roundRect(ctx, -16, -12, 34, 42, 8);
  ctx.strokeStyle = '#7d1f18';
  ctx.lineWidth = 2;
  for (let i = -8; i <= 28; i += 10) {
    ctx.beginPath();
    ctx.moveTo(-16, i);
    ctx.lineTo(18, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, -12);
    ctx.lineTo(i, 30);
    ctx.stroke();
  }
  ctx.fillStyle = '#2e4a6b';
  roundRect(ctx, -12, 8, 26, 22, 4);
  ctx.fillStyle = '#d8b13a';
  ellipse(ctx, -5, 14, 2.5, 2.5);
  ellipse(ctx, 7, 14, 2.5, 2.5);

  // Arms: reaching forward when close, pumping otherwise.
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 6;
  const armSwing = reaching ? 0 : Math.sin(phase * 2) * 8;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(reaching ? 34 : 24, reaching ? -14 : -4 + armSwing);
  ctx.moveTo(12, 4);
  ctx.lineTo(reaching ? 34 : 24, reaching ? -2 : 8 - armSwing);
  ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, reaching ? 36 : 25, reaching ? -14 : -4 + armSwing, 4, 4);
  ellipse(ctx, reaching ? 36 : 25, reaching ? -2 : 8 - armSwing, 4, 4);

  // Head: beard, nose, angry eyes, straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 2, -24, 13, 13);
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.ellipse(2, -16, 11, 8, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 14, -24, 4, 3);
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, 6, -28, 2.4, 2.4);
  ellipse(ctx, 12, -28, 2.4, 2.4);
  // Angry brows.
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(3, -32);
  ctx.lineTo(9, -30);
  ctx.moveTo(15, -30);
  ctx.lineTo(10, -32);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#d8b13a';
  ellipse(ctx, 0, -34, 20, 5);
  ctx.beginPath();
  ctx.ellipse(0, -38, 11, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#a67c2e';
  ctx.fillRect(-11, -36, 22, 3);
  ctx.restore();
}

// Corn on the cob, golden when golden=true.
export function drawCorn(ctx, x, y, golden, time) {
  ctx.save();
  ctx.translate(x, y);
  const sparkle = golden ? Math.sin(time * 6 + x) * 0.5 + 0.5 : 0;
  ctx.rotate(-0.35);
  ctx.fillStyle = golden ? '#ffd94a' : '#f2c230';
  roundRect(ctx, -7, -14, 14, 26, 7);
  ctx.fillStyle = golden ? '#e8a91c' : '#d8a91c';
  for (let row = -10; row <= 8; row += 6) {
    for (let col = -4; col <= 4; col += 4) {
      ellipse(ctx, col, row, 1.8, 2.4);
    }
  }
  ctx.fillStyle = '#5d8a2e';
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.quadraticCurveTo(-14, 18, -6, 20);
  ctx.lineTo(-2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(7, 8);
  ctx.quadraticCurveTo(14, 18, 6, 20);
  ctx.lineTo(2, 10);
  ctx.closePath();
  ctx.fill();
  if (golden) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + sparkle * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(2, -14);
    ctx.lineTo(8, -14);
    ctx.lineTo(3, -10);
    ctx.lineTo(5, -4);
    ctx.lineTo(0, -8);
    ctx.lineTo(-5, -4);
    ctx.lineTo(-3, -10);
    ctx.lineTo(-8, -14);
    ctx.lineTo(-2, -14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A slice of pumpkin pie: +1 life.
export function drawPie(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3) * 3);
  ctx.fillStyle = '#d8a05a';
  ctx.beginPath();
  ctx.moveTo(-16, 6);
  ctx.lineTo(16, 6);
  ctx.lineTo(10, -8);
  ctx.lineTo(-12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c96a1e';
  ctx.beginPath();
  ctx.moveTo(-13, 4);
  ctx.lineTo(13, 4);
  ctx.lineTo(9, -6);
  ctx.lineTo(-10, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ellipse(ctx, 2, -9, 6, 4);
  ctx.restore();
}

// Obstacles. y is the ground line; the obstacle sits on it (except cleaver, which falls).
export function drawObstacle(ctx, kind, x, y, w, h, state = {}) {
  ctx.save();
  if (kind === 'fence') {
    ctx.fillStyle = '#e8e0d0';
    ctx.fillRect(x, y - h, 6, h);
    ctx.fillRect(x + w - 6, y - h, 6, h);
    ctx.fillRect(x, y - h + 8, w, 7);
    ctx.fillRect(x, y - h + 30, w, 7);
    ctx.fillStyle = '#c9bda6';
    ctx.fillRect(x, y - h, 6, 4);
    ctx.fillRect(x + w - 6, y - h, 6, 4);
  } else if (kind === 'haybale') {
    ctx.fillStyle = '#d8a91c';
    roundRect(ctx, x, y - h, w, h, 12);
    ctx.strokeStyle = '#a67c2e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const sx = x + 8 + i * 10;
      ctx.beginPath();
      ctx.moveTo(sx, y - h + 6);
      ctx.quadraticCurveTo(sx + 4, y - h / 2, sx - 2, y - 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - h + 12);
    ctx.lineTo(x + w - 4, y - h + 12);
    ctx.moveTo(x + 4, y - 12);
    ctx.lineTo(x + w - 4, y - 12);
    ctx.stroke();
  } else if (kind === 'pumpkin') {
    ctx.fillStyle = '#e8722a';
    ellipse(ctx, x + w / 2, y - h / 2, w / 2, h / 2);
    ctx.fillStyle = '#d85e14';
    ellipse(ctx, x + w / 2 - 14, y - h / 2, 8, h / 2 - 2);
    ellipse(ctx, x + w / 2 + 14, y - h / 2, 8, h / 2 - 2);
    ctx.fillStyle = '#5d8a2e';
    ctx.fillRect(x + w / 2 - 3, y - h - 4, 6, 8);
    // Grinning face: comic timing.
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 14, y - h / 2 - 6);
    ctx.lineTo(x + w / 2 - 6, y - h / 2 - 6);
    ctx.lineTo(x + w / 2 - 10, y - h / 2 + 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + 6, y - h / 2 - 6);
    ctx.lineTo(x + w / 2 + 14, y - h / 2 - 6);
    ctx.lineTo(x + w / 2 + 10, y - h / 2 + 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 12, y - h / 2 + 8);
    ctx.quadraticCurveTo(x + w / 2, y - h / 2 + 18, x + w / 2 + 12, y - h / 2 + 8);
    ctx.quadraticCurveTo(x + w / 2, y - h / 2 + 12, x + w / 2 - 12, y - h / 2 + 8);
    ctx.fill();
  } else if (kind === 'puddle') {
    ctx.fillStyle = '#7a9cc6';
    ellipse(ctx, x + w / 2, y - 4, w / 2, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, x + w / 2 - 18, y - 6, 16, 2.5);
    ellipse(ctx, x + w / 2 + 20, y - 3, 12, 2);
  } else if (kind === 'crate') {
    ctx.fillStyle = '#a67c2e';
    ctx.fillRect(x, y - h, w, h);
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y - h + 2, w - 4, h - 4);
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w, y);
    ctx.moveTo(x + w, y - h);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (kind === 'pitchfork') {
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y - h + 18);
    ctx.stroke();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + i * 9, y - h + 18);
      ctx.lineTo(x + w / 2 + i * 9, y - h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 11, y - h + 18);
    ctx.lineTo(x + w / 2 + 11, y - h + 18);
    ctx.stroke();
  } else if (kind === 'oven') {
    // The big one: a roaring oven with a glowing door. Jump it or be dinner.
    ctx.fillStyle = '#3a3a3a';
    roundRect(ctx, x, y - h, w, h, 10);
    ctx.fillStyle = '#222';
    roundRect(ctx, x + 8, y - h + 34, w - 16, h - 46, 6);
    const flicker = 0.75 + Math.sin((state.time || 0) * 9) * 0.25;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 30, ${0.85})`;
    roundRect(ctx, x + 14, y - h + 42, w - 28, h - 58, 4);
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(x + 14, y - h + 42, w - 28, 4);
    ctx.fillStyle = '#c9c9c9';
    for (let i = 0; i < 3; i += 1) {
      ellipse(ctx, x + 22 + i * 18, y - h + 18, 6, 6);
    }
    ctx.fillStyle = '#e8e0d0';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + w - 24, y - h + 22);
    ctx.fillStyle = '#555';
    ctx.fillRect(x + 8, y - h - 8, w - 16, 8);
  } else if (kind === 'cleaver') {
    // A carving cleaver: slams down, then sticks in the floorboards.
    const dropY = state.dropY ?? 0;
    ctx.save();
    ctx.translate(x + w / 2, y - h + dropY);
    ctx.rotate(state.stuck ? 0.12 : 0);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-4, -h * 0.4, 8, h * 0.42);
    ctx.fillStyle = '#d8d8d8';
    ctx.beginPath();
    ctx.moveTo(-13, -h * 0.02);
    ctx.lineTo(13, -h * 0.02);
    ctx.lineTo(10, h * 0.5);
    ctx.lineTo(-10, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9a9a9';
    ctx.beginPath();
    ctx.moveTo(-13, -h * 0.02);
    ctx.lineTo(13, -h * 0.02);
    ctx.lineTo(12, h * 0.12);
    ctx.lineTo(-12, h * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#555';
    ellipse(ctx, 0, h * 0.3, 3, 3);
    ctx.restore();
  } else if (kind === 'rollingpin') {
    ctx.fillStyle = '#c9a86a';
    roundRect(ctx, x, y - h, w, h, 12);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(x - 8, y - h + 6, 10, h - 12);
    ctx.fillRect(x + w - 2, y - h + 6, 10, h - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 8, y - h + 3, w - 16, 4);
  } else if (kind === 'hotpan') {
    ctx.fillStyle = '#2b2b2b';
    ellipse(ctx, x + w / 2, y - 6, w / 2, 9);
    ctx.fillStyle = '#e8862e';
    ellipse(ctx, x + w / 2, y - 8, w / 2 - 8, 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    const t = state.time || 0;
    for (let i = 0; i < 3; i += 1) {
      const sx = x + 14 + i * 30;
      const wob = Math.sin(t * 5 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(sx + wob, y - 14);
      ctx.quadraticCurveTo(sx + wob + 6, y - 26, sx + wob, y - 36);
      ctx.stroke();
    }
  } else if (kind === 'line') {
    // A washing line with a sheet: it hangs down to 34px above the ground.
    // A standing turkey runs into the sheet; a sliding turkey ducks under it.
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + 4, y - h);
    ctx.moveTo(x + w - 4, y);
    ctx.lineTo(x + w - 4, y - h);
    ctx.stroke();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w, y - h);
    ctx.stroke();
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(x + 18, y - h + 2, w - 36, h - 36);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x + 18, y - h + 2, 10, h - 36);
    ctx.fillStyle = '#d8a91c';
    ctx.beginPath();
    ctx.arc(x + w / 2, y - h + 22, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shelf') {
    // A low kitchen shelf, pots dangling: slide under it, don't stand in it.
    ctx.fillStyle = '#5d4030';
    ctx.fillRect(x, y - h, w, 10);
    ctx.fillStyle = '#7a5a40';
    ctx.fillRect(x, y - h, w, 4);
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const px = x + 24 + i * 36;
      ctx.beginPath();
      ctx.moveTo(px, y - h + 10);
      ctx.lineTo(px, y - h + 26);
      ctx.stroke();
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.ellipse(px, y - h + 38, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#555';
      ctx.fillRect(px - 13, y - h + 30, 26, 3);
    }
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x + 8, y - h - 16, 30, 12);
    ctx.fillRect(x + w - 38, y - h - 16, 30, 12);
  }
  ctx.restore();
}

// Warning marker on the floor where a cleaver is about to land.
export function drawCleaverWarning(ctx, x, y, time) {
  const alpha = 0.35 + Math.sin(time * 14) * 0.25;
  ctx.fillStyle = `rgba(216, 40, 30, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x, y - 58);
  ctx.lineTo(x + 12, y - 30);
  ctx.lineTo(x - 12, y - 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(216, 40, 30, ${alpha * 0.7})`;
  ellipse(ctx, x, y - 4, 20, 5);
}

// Parallax scenery behind the run, per stage.
export function drawBackground(ctx, stage, distancePx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (stage.id === 'farmyard') {
    // Sun and drifting clouds.
    ctx.fillStyle = '#fff3c9';
    ellipse(ctx, 800, 80, 42, 42);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const cloudX = (time * 12) % 1100;
    ellipse(ctx, 200 - cloudX, 70, 60, 18);
    ellipse(ctx, 620 - cloudX, 110, 70, 20);
    ellipse(ctx, 980 - cloudX, 60, 55, 16);
    // Rolling hills.
    ctx.fillStyle = '#6b8f2f';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.quadraticCurveTo(240, 320, 480, 375);
    ctx.quadraticCurveTo(720, 420, CANVAS_WIDTH, 360);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // The red barn in the distance.
    const barnX = 620 - (distancePx * 0.25) % 1400;
    ctx.fillStyle = '#a83226';
    ctx.fillRect(barnX, 300, 130, 80);
    ctx.fillStyle = '#7d1f18';
    ctx.beginPath();
    ctx.moveTo(barnX - 8, 302);
    ctx.lineTo(barnX + 65, 258);
    ctx.lineTo(barnX + 138, 302);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.fillRect(barnX + 52, 330, 26, 50);
    // Autumn trees.
    for (let i = 0; i < 4; i += 1) {
      const tx = ((i * 280 + 120 - distancePx * 0.4) % 1100 + 1100) % 1100 - 60;
      ctx.fillStyle = '#6b4a1f';
      ctx.fillRect(tx - 4, 330, 8, 50);
      ctx.fillStyle = ['#c96a1e', '#d8a91c', '#a83226'][i % 3];
      ellipse(ctx, tx, 310, 34, 26);
      ellipse(ctx, tx - 20, 326, 22, 16);
      ellipse(ctx, tx + 20, 326, 22, 16);
    }
    // Falling leaves.
    ctx.fillStyle = 'rgba(216, 120, 30, 0.8)';
    for (let i = 0; i < 8; i += 1) {
      const lx = ((i * 137 + time * 30) % 1000);
      const ly = ((i * 89 + time * 55) % 380) + 20;
      ellipse(ctx, lx + Math.sin(time * 2 + i) * 10, ly, 4, 2.5);
    }
  } else if (stage.id === 'barn') {
    // Wooden barn walls and hanging lanterns.
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);
    ctx.strokeStyle = '#332216';
    ctx.lineWidth = 3;
    for (let x = 0; x < CANVAS_WIDTH; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GROUND_Y);
      ctx.stroke();
    }
    ctx.fillStyle = '#332216';
    ctx.fillRect(0, 150, CANVAS_WIDTH, 10);
    ctx.fillRect(0, 300, CANVAS_WIDTH, 10);
    // Lanterns.
    for (let i = 0; i < 3; i += 1) {
      const lx = 180 + i * 300;
      const flicker = 0.8 + Math.sin(time * 7 + i * 2) * 0.2;
      ctx.fillStyle = `rgba(255, 190, 80, ${0.25 * flicker})`;
      ellipse(ctx, lx, 210, 70, 60);
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(lx - 14, 168, 28, 34);
      ctx.fillStyle = `rgba(255, 210, 100, ${flicker})`;
      ctx.fillRect(lx - 9, 174, 18, 22);
    }
    // Hay piles.
    ctx.fillStyle = '#c9a13a';
    ellipse(ctx, 120, GROUND_Y - 8, 90, 34);
    ellipse(ctx, 860, GROUND_Y - 8, 110, 40);
    // Window light shafts.
    ctx.fillStyle = 'rgba(255, 220, 140, 0.12)';
    ctx.beginPath();
    ctx.moveTo(420, 0);
    ctx.lineTo(520, 0);
    ctx.lineTo(640, GROUND_Y);
    ctx.lineTo(480, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  } else {
    // The kitchen: checkered tiles, hanging pots, a window, a big stove glow.
    ctx.fillStyle = '#7a5a40';
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#8a6a4c' : '#6b4a30';
        ctx.fillRect(col * 64, row * 56, 62, 54);
      }
    }
    // Window with night sky.
    ctx.fillStyle = '#2b3a55';
    roundRect(ctx, 700, 60, 150, 120, 8);
    ctx.fillStyle = '#f7e8c9';
    ellipse(ctx, 790, 100, 16, 16);
    ctx.fillStyle = '#fff';
    ellipse(ctx, 730, 80, 2, 2);
    ellipse(ctx, 770, 140, 2, 2);
    ellipse(ctx, 820, 150, 2, 2);
    ctx.strokeStyle = '#4a3226';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(775, 60);
    ctx.lineTo(775, 180);
    ctx.moveTo(700, 120);
    ctx.lineTo(850, 120);
    ctx.stroke();
    // Hanging pots and pans.
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const px = 120 + i * 110;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 46);
      ctx.stroke();
      ctx.fillStyle = '#3a3a3a';
      ellipse(ctx, px, 66, 26, 12);
    }
    // Counter along the bottom.
    ctx.fillStyle = '#5d4030';
    ctx.fillRect(0, GROUND_Y - 26, CANVAS_WIDTH, 26);
    ctx.fillStyle = '#7a5a40';
    ctx.fillRect(0, GROUND_Y - 26, CANVAS_WIDTH, 6);
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 10);
  // Scrubbing ground texture that scrolls with the run.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  const offset = distancePx % 48;
  for (let x = -offset; x < CANVAS_WIDTH; x += 48) {
    ctx.fillRect(x, GROUND_Y + 22, 20, 4);
    ctx.fillRect(x + 26, GROUND_Y + 52, 14, 4);
  }
}
