// screens.js — the still scenes around the run: the title screen with its menu, the
// pause veil, and the two end screens (caught for dinner, or escaped through the gate).
// The run stays visible behind each of them, dimmed, so a screenshot of any screen
// still shows the game itself.

import { RUN_METERS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(30,16,8,${alpha})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function bigTitle(ctx, text, y, size, color = '#ffe9b0') {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(43,24,12,0.85)';
  ctx.fillText(text, VIEW_WIDTH / 2 + 4, y + 5);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_WIDTH / 2, y);
}

function line(ctx, text, y, size = 21, color = '#fff6da', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${bold ? 'Georgia, serif' : 'Verdana, sans-serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_WIDTH / 2, y);
}

function menuPanel(ctx, y, h) {
  ctx.fillStyle = 'rgba(43,24,12,0.78)';
  ctx.beginPath();
  ctx.roundRect(340, y, 600, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(340, y, 600, h, 18);
  ctx.stroke();
}

/** The title screen: name, promise, controls, and the chase already warming up behind. */
export function drawTitleScreen(ctx, frame) {
  const { time, best } = frame;
  veil(ctx, 0.18);
  bigTitle(ctx, 'GOBBLE DASH', 148, 96);
  line(ctx, '· G O L D E N   H O U R   G E T A W A Y ·', 208, 24, '#ffd94d', true);
  line(ctx, 'Farmer Brown has the oven lit and your name on the menu.', 262, 22);
  line(ctx, `The Forest Gate stands ${RUN_METERS} m away. Run, Plucky, run!`, 292, 22);

  menuPanel(ctx, 330, 196);
  line(ctx, '▶  PRESS ENTER OR CLICK TO RUN', 366, 26, '#ffd94d', true);
  line(ctx, 'SPACE / ↑ / W — jump        ↓ / S — duck (fast-fall in the air)', 412, 19);
  line(ctx, 'Dodge the ovens, bales and flying knives · duck the low branches', 442, 19);
  line(ctx, 'Golden corn buys you breathing room · P pause · M sound', 472, 19);
  line(ctx, best > 0 ? `Best escape so far: ${best} points` : 'Three feathers. One turkey. No second helpings.', 500, 19, '#f2b04a');
}

/** The pause veil. */
export function drawPaused(ctx) {
  veil(ctx, 0.45);
  bigTitle(ctx, 'PAUSED', 330, 64);
  line(ctx, 'P or ENTER — back to the run', 396, 22);
}

/**
 * An end screen over the finished run. `escaped` picks the headline and the joke;
 * the stats line reports the run honestly either way.
 */
export function drawEndScreen(ctx, world, best) {
  const { state } = world;
  veil(ctx, 0.42);
  if (state.escaped) {
    bigTitle(ctx, 'ESCAPED!', 176, 92, '#b8f0a0');
    line(ctx, 'Plucky slipped through the Forest Gate as the sun went down —', 240, 23);
    line(ctx, 'and Thanksgiving went on without him. Mostly. There was pie.', 270, 23);
  } else {
    bigTitle(ctx, 'CAUGHT!', 176, 92, '#ff9d7a');
    line(ctx, `Farmer Brown's net found him at ${Math.floor(state.distance)} m.`, 240, 23);
    line(ctx, 'Dinner is served. (The pie, at least, was excellent.)', 270, 23);
  }
  menuPanel(ctx, 316, 168);
  line(ctx, `DISTANCE  ${Math.floor(state.distance)} m   ·   SCORE  ${state.score}`, 356, 25, '#ffffff', true);
  line(ctx, `FEATHERS LEFT  ${state.feathers} / 3   ·   BEST  ${Math.max(best, state.score)}`, 396, 21, '#ffd94d');
  line(ctx, '▶  PRESS ENTER OR CLICK TO RUN AGAIN', 448, 24, '#ffd94d', true);
}
