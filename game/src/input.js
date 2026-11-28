// Keyboard and mouse input. One job: turn presses and clicks into game intents
// (jump, double-jump, slide, toss corn, pause, mute, restart) with no repeats.
export class Input {
  constructor(canvas) {
    this.jumpQueued = false;
    this.slideQueued = false;
    this.tossQueued = false;
    this.anyQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.clickX = 0;
    this.clickY = 0;
    this.clickQueued = false;
    this.keys = new Set();

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.jumpQueued = true;
        this.anyQueued = true;
        event.preventDefault();
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        this.slideQueued = true;
        this.anyQueued = true;
        event.preventDefault();
      } else if (event.code === 'KeyX') {
        this.tossQueued = true;
        this.anyQueued = true;
      } else if (event.code === 'KeyP' || event.code === 'Escape') {
        this.pauseQueued = true;
      } else if (event.code === 'KeyM') {
        this.muteQueued = true;
      } else if (event.code === 'KeyR' || event.code === 'Enter') {
        this.restartQueued = true;
        this.anyQueued = true;
      }
    });

    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.clickQueued = true;
      this.jumpQueued = true;
      this.anyQueued = true;
    });
  }

  consumeJump() {
    const value = this.jumpQueued;
    this.jumpQueued = false;
    return value;
  }

  consumeSlide() {
    const value = this.slideQueued;
    this.slideQueued = false;
    return value;
  }

  consumeToss() {
    const value = this.tossQueued;
    this.tossQueued = false;
    return value;
  }

  consumeAny() {
    const value = this.anyQueued;
    this.anyQueued = false;
    return value;
  }

  consumePause() {
    const value = this.pauseQueued;
    this.pauseQueued = false;
    return value;
  }

  consumeMute() {
    const value = this.muteQueued;
    this.muteQueued = false;
    return value;
  }

  consumeRestart() {
    const value = this.restartQueued;
    this.restartQueued = false;
    return value;
  }

  consumeClick() {
    if (!this.clickQueued) return null;
    this.clickQueued = false;
    return { x: this.clickX, y: this.clickY };
  }

  clearAll() {
    this.jumpQueued = false;
    this.slideQueued = false;
    this.tossQueued = false;
    this.anyQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.clickQueued = false;
  }
}
