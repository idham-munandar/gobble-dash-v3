// input.js — keyboard and mouse state for the run: jump and duck are held/pressed states,
// confirm is the start/restart key, and every key the game uses is swallowed so the page
// never scrolls mid-chase.

const JUMP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = { jump: false, duck: false };
  const pressed = { jump: false, duck: false, confirm: false, pause: false, mute: false };
  let mouseJump = false;
  let mouseConfirm = false;

  const swallow = (event) => {
    if (JUMP_KEYS.has(event.code) || DUCK_KEYS.has(event.code) || PAUSE_KEYS.has(event.code)) event.preventDefault();
  };

  window.addEventListener('keydown', (event) => {
    swallow(event);
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      held.jump = true;
      pressed.jump = true;
    }
    if (DUCK_KEYS.has(event.code)) {
      held.duck = true;
      pressed.duck = true;
    }
    if (CONFIRM_KEYS.has(event.code)) pressed.confirm = true;
    if (PAUSE_KEYS.has(event.code)) pressed.pause = true;
    if (MUTE_KEYS.has(event.code)) pressed.mute = true;
  });

  window.addEventListener('keyup', (event) => {
    if (JUMP_KEYS.has(event.code)) held.jump = false;
    if (DUCK_KEYS.has(event.code)) held.duck = false;
  });

  canvas.addEventListener('pointerdown', () => {
    mouseJump = true;
    mouseConfirm = true;
    pressed.jump = true;
    pressed.confirm = true;
  });
  window.addEventListener('pointerup', () => {
    mouseJump = false;
  });
  window.addEventListener('blur', () => {
    held.jump = false;
    held.duck = false;
    mouseJump = false;
  });

  return {
    /** True while a jump control is held (keyboard or mouse). */
    jumpHeld: () => held.jump || mouseJump,
    /** True while a duck control is held. */
    duckHeld: () => held.duck,
    /** Edge-triggered reads: each returns true once per press, then clears. */
    takeJump: () => {
      const was = pressed.jump;
      pressed.jump = false;
      return was;
    },
    takeConfirm: () => {
      const was = pressed.confirm || mouseConfirm;
      pressed.confirm = false;
      mouseConfirm = false;
      return was;
    },
    takePause: () => {
      const was = pressed.pause;
      pressed.pause = false;
      return was;
    },
    takeMute: () => {
      const was = pressed.mute;
      pressed.mute = false;
      return was;
    },
  };
}
