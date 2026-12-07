// Keyboard + mouse input. The game reads intents, not keys: the world asks
// "is the player moving left?" and this module answers, so the playtest bot
// and the screenshot autopilot can drive the same intents without a keyboard.
export const ACTION_PASS = 'pass';
export const ACTION_SHOOT = 'shoot';
export const ACTION_TACKLE = 'tackle';
export const ACTION_SPRINT = 'sprint';
export const ACTION_PAUSE = 'pause';
export const ACTION_CONFIRM = 'confirm';

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyX: ACTION_PASS,
  KeyC: ACTION_SHOOT,
  KeyV: ACTION_TACKLE,
  ShiftLeft: ACTION_SPRINT, ShiftRight: ACTION_SPRINT,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM,
};

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let attached = false;

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  }
  function onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  return {
    attach(canvas) {
      if (attached) return;
      attached = true;
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
    },
    /** True while the direction/action is held down. */
    held(action) { return held.has(action); },
    /** True once, on the frame the key went down. Consumed by endFrame. */
    pressed(action) { return pressed.has(action); },
    /** Mouse position in canvas CSS pixels, plus the latest click. */
    mouse() { return mouse; },
    /** Drive an intent directly (bot / autopilot). Every call is one fresh
     *  tap: it always lands in `pressed`, even if the action is already
     *  held — otherwise a repeated tap would fire only once. */
    inject(action, down = true) {
      if (down) { pressed.add(action); held.add(action); }
      else held.delete(action);
    },
    injectMove(dx, dy) {
      held.delete('up'); held.delete('down'); held.delete('left'); held.delete('right');
      if (dy < -0.2) held.add('up');
      if (dy > 0.2) held.add('down');
      if (dx < -0.2) held.add('left');
      if (dx > 0.2) held.add('right');
    },
    injectClick(x, y) {
      mouse.clicked = true; mouse.clickX = x; mouse.clickY = y; mouse.x = x; mouse.y = y;
    },
    /** Call once per frame after the world read the input. */
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
