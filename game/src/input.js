// Keyboard + pointer steering. Held keys become a -1..1 input vector;
// one-shot keys (pause, help, drop…) go through the callback.
export function createInput(onAction) {
  const keys = new Set();
  const state = { pitch: 0, roll: 0, throttle: 0, drop: false };
  let drag = null;

  const ACTIONS = {
    p: 'pause', escape: 'pause', h: 'help', m: 'mute', r: 'retry',
    enter: 'confirm', ' ': 'drop', b: 'drop',
    1: 'mission0', 2: 'mission1', 3: 'mission2',
  };
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat && ACTIONS[k]) onAction(ACTIONS[k]);
    keys.add(k);
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  function bindPointer(el) {
    el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', e => {
      if (!drag) return;
      state.roll = Math.max(-1, Math.min(1, (e.clientX - drag.x) / 130));
      state.pitch = Math.max(-1, Math.min(1, (drag.y - e.clientY) / 130));
    });
    addEventListener('pointerup', () => { drag = null; });
    el.addEventListener('wheel', e => {
      e.preventDefault();
      onAction(e.deltaY < 0 ? 'throttleUp' : 'throttleDown');
    }, { passive: false });
  }

  function poll() {
    const has = (...ks) => ks.some(k => keys.has(k));
    if (!drag) {
      state.roll = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0);
      state.pitch = (has('arrowup') ? 1 : 0) - (has('arrowdown') ? 1 : 0);
    }
    state.throttle =
      (has('w', 'shift') ? 1 : 0) - (has('s', 'control') ? 1 : 0);
    state.drop = false; // drop is one-shot via onAction
    return state;
  }
  return { poll, bindPointer, keys };
}
