// STARFORGE — keyboard and mouse input. The ship answers the same frame:
// arrow keys / WASD steer, Space or mouse hold fires, P pauses, M mutes,
// Enter starts or restarts. Mouse position is tracked in arena coordinates
// so the ship can chase the pointer.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 480, y: 520, down: false, inside: false };
    this.pressed = new Set(); // edge-triggered keys, consumed each frame
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => this.updateMouse(e));
    canvas.addEventListener('mousedown', (e) => {
      this.updateMouse(e);
      this.mouse.down = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('mouseenter', () => { this.mouse.inside = true; });
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Touch: drag to steer, touch to fire — same frame as mouse and keys.
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.updateTouch(e);
      this.mouse.down = true;
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.updateTouch(e);
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.mouse.down = false; });
  }

  updateTouch(e) {
    const t = e.touches[0];
    if (!t) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (t.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouse.y = (t.clientY - rect.top) * (this.canvas.height / rect.height);
    this.mouse.inside = true;
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
    this.mouse.inside = true;
  }

  held(key) { return this.keys.has(key); }

  // True once for the frame the key went down; the game loop clears it.
  wasPressed(key) { return this.pressed.has(key); }
  consume() { this.pressed.clear(); }

  get firing() {
    return this.keys.has(' ') || this.mouse.down;
  }

  get moveX() {
    let x = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    return x;
  }

  get moveY() {
    let y = 0;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    return y;
  }

  get usingMouse() {
    return this.mouse.inside && this.moveX === 0 && this.moveY === 0;
  }
}
