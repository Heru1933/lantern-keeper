// Keyboard and pointer input. One-shot presses (start, pause) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and never counted twice.
// Pointer positions arrive in logical 1280x720 coordinates, already scaled from the canvas.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  const pointer = { x: -1, y: -1, down: false, downX: 0, downY: 0, moved: false };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.moved = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.downX = p.x;
    pointer.downY = p.y;
  });
  canvas.addEventListener('pointerup', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.x = -1;
    pointer.y = -1;
    pointer.moved = true;
  });

  return {
    pointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A fresh press since the last call, as {x, y} in logical pixels, or null. */
    takeClick() {
      if (!pointer.down) return null;
      pointer.down = false;
      return { x: pointer.downX, y: pointer.downY };
    },
    takeMove() {
      if (!pointer.moved) return null;
      pointer.moved = false;
      return { x: pointer.x, y: pointer.y };
    },
  };
}
