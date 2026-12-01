/* input.js: keyboard + mouse state, in canvas coordinates. Keys are read
   by code name (KeyW, ArrowUp, Space...), so layouts do not matter.
   `pressed` is an edge trigger cleared once per frame by the main loop. */

class VhInput {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.pressed = {};
    this.mouseX = VH_CONFIG.width / 2;
    this.mouseY = VH_CONFIG.height / 2 - 120;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.mouseSeen = false;

    window.addEventListener('keydown', (event) => {
      const gameKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (gameKeys.indexOf(event.code) !== -1) event.preventDefault();
      if (!event.repeat) {
        this.keys[event.code] = true;
        this.pressed[event.code] = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys[event.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.mouseDown = false;
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (VH_CONFIG.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (VH_CONFIG.height / rect.height);
      this.mouseSeen = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (VH_CONFIG.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (VH_CONFIG.height / rect.height);
      this.mouseDown = true;
      this.mouseClicked = true;
      this.mouseSeen = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  down(code) {
    return !!this.keys[code];
  }

  wasPressed(code) {
    return !!this.pressed[code];
  }

  get thrustX() {
    let x = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    return x;
  }

  get thrustY() {
    let y = 0;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    return y;
  }

  get firing() {
    return this.down('Space') || this.mouseDown;
  }

  endFrame() {
    this.pressed = {};
    this.mouseClicked = false;
  }
}
