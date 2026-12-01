// Starlight Salvage — keyboard and mouse input. WASD or arrows thrust the
// skiff, the mouse aims, holding the mouse (or J / Z) fires, Space dashes,
// P or Esc pauses, M mutes, Enter or a click starts and restarts.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    pressed: new Set(),
    // True while any thrust key is held.
    thrustX() {
      let x = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      return x;
    },
    thrustY() {
      let y = 0;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      return y;
    },
    firing() {
      return input.mouseDown || keys.has('KeyJ') || keys.has('KeyZ');
    },
    consume(code) {
      if (input.pressed.has(code)) {
        input.pressed.delete(code);
        return true;
      }
      return false;
    },
    endFrame() {
      input.pressed.clear();
      input.clicked = false;
    },
  };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    input.mouseDown = true;
    input.clicked = true;
  }
  function onMouseUp() {
    input.mouseDown = false;
  }
  function onBlur() {
    keys.clear();
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);
  return input;
}
