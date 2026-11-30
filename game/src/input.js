// Cinderwild: keyboard and mouse input. The game reads this one object, so a
// staged screenshot can drive the same world with scripted input instead.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mouseClicked: false,
    mouseWorldX: 0,
    mouseWorldY: 0,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      input.mouseClicked = true;
    }
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  return input;
}

/** True while the key is held, for movement. */
export function keyDown(input, ...keys) {
  return keys.some((key) => input.keys.has(key));
}

/** True once, on the frame the key went down. Consumed by endFrame. */
export function keyPressed(input, ...keys) {
  return keys.some((key) => input.pressed.has(key));
}

/** Clear the once-per-frame edges after the world has read them. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}
