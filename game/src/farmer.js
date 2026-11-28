// Farmer Bram's chase. One job: the gap between Tom and the farmer.
// Corn pulls the gap open, stumbles slam it shut, a tossed corn makes Bram
// stop to peck — and when the gap hits zero, Tom is dinner.
import {
  CORN_GAP_GAIN_M,
  FARMER_CATCH_GAP_M,
  FARMER_EQUILIBRIUM_M,
  FARMER_WARN_GAP_M,
  START_FARMER_GAP_M,
  STUMBLE_GAP_LOSS_M,
  TOSS_GAP_GAIN_M,
  TOSS_PAUSE_SECONDS,
} from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gapM = START_FARMER_GAP_M;
    this.distractedSeconds = 0;
    this.searching = false;
  }

  get caught() {
    return this.gapM <= FARMER_CATCH_GAP_M;
  }

  get warning() {
    return this.gapM <= FARMER_WARN_GAP_M;
  }

  // The gap drifts back toward equilibrium: run clean and Bram slowly gains,
  // run well and he never quite catches up.
  update(dt, speedPxPerSecond) {
    if (this.distractedSeconds > 0) {
      this.distractedSeconds = Math.max(0, this.distractedSeconds - dt);
      this.gapM = Math.min(34, this.gapM + (dt * speedPxPerSecond) / 12);
      return;
    }
    const drift = (FARMER_EQUILIBRIUM_M - this.gapM) * 0.02 * dt;
    this.gapM += drift;
    // Bram is faster than Tom on the flat: the gap also shrinks a little
    // whenever Tom is not collecting corn.
    this.gapM -= dt * 0.12;
    if (this.gapM < FARMER_CATCH_GAP_M) this.gapM = FARMER_CATCH_GAP_M;
  }

  onCornEaten() {
    this.gapM = Math.min(34, this.gapM + CORN_GAP_GAIN_M);
  }

  onStumble() {
    this.gapM = Math.max(FARMER_CATCH_GAP_M, this.gapM - STUMBLE_GAP_LOSS_M);
  }

  onCornTossed() {
    this.distractedSeconds = TOSS_PAUSE_SECONDS;
    this.gapM = Math.min(34, this.gapM + TOSS_GAP_GAIN_M);
  }

  // Where to draw Bram on screen: off the left edge when the gap is wide,
  // looming right behind Tom when it is not.
  screenX(turkeyX) {
    const px = this.gapM * 12;
    return turkeyX - 70 - px;
  }
}
