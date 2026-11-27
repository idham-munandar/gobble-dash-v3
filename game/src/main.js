// main.js — the shell around the run: it owns the canvas, the screen state machine
// (title, play, paused, over), the fixed-step loop, and turns world events into sound.
// With ?shot=<scene> it stages one deterministic frame instead of playing; with
// ?test=win|lose an autopilot plays a whole run for the playtest hooks.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawRun } from './render.js';
import { drawEndScreen, drawPaused, drawTitleScreen } from './screens.js';
import { makeAutopilot, stageShot } from './shots.js';
import { createWorld } from './world.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const input = createInput(canvas);
const audio = createAudio();

let best = 0;
try {
  best = Number(window.localStorage.getItem('gobbleDashBest') || 0) || 0;
} catch {
  best = 0;
}
const saveBest = (score) => {
  if (score <= best) return;
  best = score;
  try {
    window.localStorage.setItem('gobbleDashBest', String(best));
  } catch {
    /* private mode: the best score lives for the session only */
  }
};

// --- Screenshot mode: one staged, deterministic scene, rendered as-is. ---
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName) || stageShot('title');
  const renderShot = () => {
    drawRun(ctx, staged.world, { hud: staged.screen !== 'title' });
    if (staged.screen === 'title') drawTitleScreen(ctx, { time: 2.4, best });
    if (staged.screen === 'over') drawEndScreen(ctx, staged.world, best);
  };
  renderShot();
  window.__shotReady = true;
} else {
  runGame();
}

function runGame() {
  let screen = 'title';
  let world = createWorld((Math.random() * 1e9) >>> 0);
  let attract = createWorld(7);
  const attractPilot = makeAutopilot();
  let accumulator = 0;
  let lastTime = performance.now();
  let jumpQueued = false;

  const testMode = params.get('test');
  const pilot = testMode ? makeAutopilot() : null;
  if (testMode) {
    // Playtest hook: fast-forward a whole run synchronously — the autopilot plays
    // ?test=win, an idle turkey plays ?test=lose — then hold on the end screen with
    // the final state in #state for the test to read.
    world = createWorld(7);
    const idle = { jumpPressed: false, jumpHeld: false, duckHeld: false };
    let guard = 0;
    while (!world.state.over && guard < 60 * 400) {
      world.step(STEP, testMode === 'win' ? pilot(world) : idle);
      world.takeEvents();
      guard += 1;
    }
    screen = 'over';
    saveBest(world.state.score);
  }

  const startRun = () => {
    world = createWorld((Math.random() * 1e9) >>> 0);
    screen = 'play';
    audio.unlock();
    audio.startMusic();
  };

  const handleEvents = () => {
    for (const event of world.takeEvents()) {
      if (event === 'jump') audio.jump();
      else if (event === 'corn') audio.corn();
      else if (event === 'near') audio.nearMiss();
      else if (event === 'hit') audio.hit();
      else if (event === 'stage') audio.stage();
      else if (event === 'caught') {
        audio.caught();
        audio.stopMusic();
      } else if (event === 'escaped') {
        audio.escaped();
        audio.stopMusic();
      }
    }
  };

  const controls = () => {
    if (testMode === 'win') return pilot(world);
    if (testMode === 'lose') return { jumpPressed: false, jumpHeld: false, duckHeld: false };
    const jumpPressed = jumpQueued;
    jumpQueued = false;
    return { jumpPressed, jumpHeld: input.jumpHeld(), duckHeld: input.duckHeld() };
  };

  const frame = (now) => {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += dt;

    if (input.takeMute()) audio.toggleMute();
    if (input.takeJump() && screen === 'play' && !testMode) jumpQueued = true;

    if (screen === 'title') {
      while (accumulator >= STEP) {
        attract.step(STEP, attractPilot(attract));
        attract.takeEvents();
        if (attract.state.over) attract = createWorld(7);
        accumulator -= STEP;
      }
      if (input.takeConfirm()) startRun();
    } else if (screen === 'play') {
      if (input.takePause() && !testMode) {
        screen = 'paused';
        audio.stopMusic();
      }
      while (accumulator >= STEP && screen === 'play') {
        world.step(STEP, controls());
        handleEvents();
        accumulator -= STEP;
        if (world.state.over) {
          screen = 'over';
          saveBest(world.state.score);
          if (testMode) writeDebug();
        }
      }
    } else if (screen === 'paused') {
      if (input.takePause() || input.takeConfirm()) {
        screen = 'play';
        audio.startMusic();
      }
      accumulator = 0;
    } else if (screen === 'over') {
      if (input.takeConfirm() && !testMode) startRun();
      accumulator = 0;
    }

    // Paint.
    if (screen === 'title') {
      drawRun(ctx, attract, { hud: false });
      drawTitleScreen(ctx, { time: now / 1000, best });
    } else {
      drawRun(ctx, world);
      if (screen === 'paused') drawPaused(ctx);
      if (screen === 'over') drawEndScreen(ctx, world, best);
    }
    if (params.get('debug')) writeDebug();
    requestAnimationFrame(frame);
  };

  const writeDebug = () => {
    const el = document.getElementById('state');
    if (!el) return;
    el.textContent = JSON.stringify({
      screen,
      distance: Math.floor(world.state.distance),
      score: world.state.score,
      feathers: world.state.feathers,
      over: world.state.over,
      escaped: world.state.escaped,
      caught: world.state.caught,
    });
  };

  requestAnimationFrame(frame);
}
