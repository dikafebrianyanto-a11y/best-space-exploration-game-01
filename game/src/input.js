// Senja Antariksa — mouse and keyboard input.
// The game is mouse-first; keys are shortcuts for the same actions.
'use strict';

/** Pointer state in canvas CSS pixels, converted to VIEW space by main.js. */
const pointer = { x: 0, y: 0, down: false, clicked: false };

/** Keys currently held, by KeyboardEvent.key. */
const keysHeld = {};

/** Queue of keys pressed since the last frame (for one-shot actions). */
const keysPressed = [];

/** Attach listeners to the canvas and the window. Pointer coordinates are
 * stored in device pixels (canvas.width space) so they match the view
 * transform main.js applies; main.js converts them to VIEW space. */
function attachInput(canvas, onClick) {
  const scaleEvent = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const k = canvas.width / Math.max(1, rect.width);
    return { x: (ev.clientX - rect.left) * k, y: (ev.clientY - rect.top) * k };
  };
  canvas.addEventListener('pointermove', (ev) => {
    const p = scaleEvent(ev);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = scaleEvent(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  canvas.addEventListener('click', (ev) => {
    const p = scaleEvent(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.clicked = true;
    if (onClick) onClick(pointer.x, pointer.y);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    keysHeld[ev.key] = true;
    keysPressed.push(ev.key);
  });
  window.addEventListener('keyup', (ev) => {
    delete keysHeld[ev.key];
  });
}

/** Drain the pressed-keys queue and return it. */
function drainKeys() {
  const out = keysPressed.splice(0, keysPressed.length);
  return out;
}

/** Is point (x, y) inside rect {x, y, w, h}? */
function insideRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Is point (x, y) inside the circle at (cx, cy) with radius r? */
function insideCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}
