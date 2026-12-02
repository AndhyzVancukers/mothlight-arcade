// input.js — keyboard and mouse, read once per frame. Movement answers in
// the same frame the key is down: the game loop reads this state directly,
// it never waits for a key event to travel anywhere.

const MOVE_KEYS = {
  KeyW: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export class InputTracker {
  constructor(canvas) {
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.dashQueued = false;
    this.restartQueued = false;
    this.anyKeyQueued = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (MOVE_KEYS[event.code] || event.code === 'KeyR' || event.code === 'Space') {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.pressed.add(event.code);
        this.anyKeyQueued = true;
        if (event.code === 'KeyR') this.restartQueued = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this.pressed.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.pressed.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.dashQueued = true;
      this.anyKeyQueued = true;
    });
  }

  // The movement direction right now, normalised, from whatever keys are held.
  moveDirection() {
    let x = 0;
    let y = 0;
    for (const code of this.pressed) {
      const dir = MOVE_KEYS[code];
      if (dir) {
        x += dir.x;
        y += dir.y;
      }
    }
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  // True once after R is pressed, even on a tap shorter than one frame;
  // the game consumes it to restart instantly.
  consumeRestart() {
    if (this.restartQueued) {
      this.restartQueued = false;
      return true;
    }
    return false;
  }

  // True once after a click; the game consumes it to dash toward the cursor.
  consumeDash() {
    if (this.dashQueued) {
      this.dashQueued = false;
      return true;
    }
    return false;
  }

  // True once after any key or click; the title screen consumes it to start.
  consumeAnyKey() {
    if (this.anyKeyQueued) {
      this.anyKeyQueued = false;
      return true;
    }
    return false;
  }
}
