// Gobble Dash — keyboard and mouse input.
// One job: turn keys and clicks into game intents, and remember what was
// just pressed so the game loop can react on the exact frame it happened.

export class Input {
  constructor(canvas) {
    this.jumpPressed = false; // edge: true for one frame after a press
    this.jumpHeld = false;
    this.downHeld = false; // duck / hide
    this.anyPressed = false; // any key or click, for menus
    this.clickX = 0;
    this.clickY = 0;
    this.clicked = false; // edge: true for one frame after a click
    this._keys = new Set();

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this._keys.add(event.code);
      this.anyPressed = true;
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.jumpPressed = true;
        this.jumpHeld = true;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.downHeld = true;
    });
    window.addEventListener('keyup', (event) => {
      this._keys.delete(event.code);
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.jumpHeld = false;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.downHeld = false;
    });

    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.clicked = true;
      this.anyPressed = true;
      this.jumpPressed = true;
      this.jumpHeld = true;
    });
    canvas.addEventListener('pointerup', () => {
      this.jumpHeld = false;
    });
  }

  // Call once per frame, after the game has read the edges.
  endFrame() {
    this.jumpPressed = false;
    this.anyPressed = false;
    this.clicked = false;
  }

  isDown(code) {
    return this._keys.has(code);
  }
}
