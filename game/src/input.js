// EMBERFALL input: keyboard movement, mouse aim, firing, and one-key actions.
// One job: turn raw DOM events into a clean per-frame input snapshot.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    firing: false,
    pressedKeys: new Set(),
  };

  function updateMoveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    state.moveX = x;
    state.moveY = y;
  }

  function trackAim(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    state.aimX = (clientX - rect.left) * scaleX;
    state.aimY = (clientY - rect.top) * scaleY;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) state.pressedKeys.add(event.code);
    keys.add(event.code);
    updateMoveVector();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    updateMoveVector();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    state.firing = false;
    updateMoveVector();
  });

  canvas.addEventListener('mousemove', (event) => trackAim(event.clientX, event.clientY));

  canvas.addEventListener('mousedown', (event) => {
    trackAim(event.clientX, event.clientY);
    state.firing = true;
    state.pressedKeys.add('MouseClick');
  });

  window.addEventListener('mouseup', () => {
    state.firing = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Aim starts at the lighthouse so the first shot has a sane direction.
  state.aimX = canvas.width / 2;
  state.aimY = 0;

  return state;
}

// Consume a one-shot key press (R restart, M mute, click to start).
export function consumePress(input, code) {
  if (input.pressedKeys.has(code)) {
    input.pressedKeys.delete(code);
    return true;
  }
  return false;
}

export function clearPresses(input) {
  input.pressedKeys.clear();
}
