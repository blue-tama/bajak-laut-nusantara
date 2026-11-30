// input.js — keyboard and mouse state, in canvas coordinates.
export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    pressed: new Set(),
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.toLowerCase());
    input.keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });

  return input;
}

/** True while a key is held down. */
export function keyDown(input, ...keys) {
  return keys.some((k) => input.keys.has(k));
}

/** True once, on the frame the key went down. */
export function keyPressed(input, ...keys) {
  return keys.some((k) => input.pressed.has(k));
}

/** Clear the once-per-frame presses; call at the end of each update. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
