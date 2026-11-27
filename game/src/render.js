// render.js — paints one frame of the run: scenery, the gate and distance markers,
// the obstacles and corn, Farmer Brown, Plucky, bursts and popups, and the HUD the
// judge reads at a glance (distance, score, feathers, and how close the net is).

import {
  GROUND_Y,
  PIXELS_PER_METER,
  RUN_METERS,
  TURKEY_X,
  VIEW_WIDTH,
} from './config.js';
import { drawLeaves, drawScenery } from './scenery.js';
import {
  drawBranch,
  drawCorn,
  drawFarmer,
  drawFeatherIcon,
  drawFence,
  drawGate,
  drawHayBale,
  drawKnife,
  drawOven,
  drawTurkey,
} from './sprites.js';
import { KIND_BALE, KIND_BRANCH, KIND_CORN, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';

const KNIFE_LINE = GROUND_Y - 104;

function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(43,24,12,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
}

/** A wooden distance sign ("500 m") planted at the path's edge. */
function drawMarkerSign(ctx, x, label) {
  ctx.fillStyle = '#7c5230';
  ctx.fillRect(x - 4, GROUND_Y - 64, 8, 64);
  ctx.fillStyle = '#8a5f36';
  ctx.beginPath();
  ctx.roundRect(x - 40, GROUND_Y - 96, 80, 34, 6);
  ctx.fill();
  ctx.strokeStyle = '#5f3c20';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x - 40, GROUND_Y - 96, 80, 34, 6);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, GROUND_Y - 78);
}

/** The HUD: progress to the gate, big distance and score, feather lives, stage name. */
export function drawHUD(ctx, world) {
  const { state } = world;
  // Progress to the gate, top-left.
  panel(ctx, 18, 16, 452, 62);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TO THE FOREST GATE', 34, 36);
  const barX = 34;
  const barY = 52;
  const barW = 420;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#f2b04a';
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(12, barW * Math.min(1, state.distance / RUN_METERS)), 12, 6);
  ctx.fill();
  // The gate flag at the bar's end and a turkey dot riding the fill.
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(barX + barW - 3, barY - 12, 3, 12);
  ctx.fillStyle = '#d95f43';
  ctx.beginPath();
  ctx.moveTo(barX + barW, barY - 12);
  ctx.lineTo(barX + barW + 13, barY - 8);
  ctx.lineTo(barX + barW, barY - 4);
  ctx.closePath();
  ctx.fill();
  const dotX = barX + barW * Math.min(1, state.distance / RUN_METERS);
  ctx.fillStyle = '#fff6da';
  ctx.beginPath();
  ctx.arc(dotX, barY + 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c4f26';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Distance and score, top-centre.
  panel(ctx, 512, 16, 256, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(state.distance)} m`, 640, 46);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 640, 76);

  // Feather lives, top-right.
  panel(ctx, 1096, 16, 166, 62);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FEATHERS', 1110, 36);
  for (let i = 0; i < 3; i += 1) {
    drawFeatherIcon(ctx, 1130 + i * 44, 60, i < state.feathers, 0.95);
  }

  // Stage banner, centre screen, while it lasts.
  if (state.stageBanner > 0) {
    const alpha = Math.min(1, state.stageBanner / 0.5);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(43,24,12,0.72)';
    ctx.beginPath();
    ctx.roundRect(390, 128, 500, 64, 14);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.stageName, 640, 161);
    ctx.globalAlpha = 1;
  }

  // The net is close: a red pulse at the screen's left edge.
  if (state.farmerGap < 205 && !state.over) {
    const pulse = 0.35 + 0.3 * Math.sin(state.time * 9);
    const grad = ctx.createLinearGradient(0, 0, 190, 0);
    grad.addColorStop(0, `rgba(200,40,20,${pulse})`);
    grad.addColorStop(1, 'rgba(200,40,20,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 190, 800);
  }
}

/** Paint the whole run for this instant. Pass { hud: false } under the title screen. */
export function drawRun(ctx, world, options = {}) {
  const { state } = world;
  drawScenery(ctx, {
    distance: state.distance,
    time: state.time,
    scrollFar: state.scrollPx * 0.18,
    scrollMid: state.scrollPx * 0.45,
    scrollGround: state.scrollPx,
  });

  // The gate, once it is near.
  const gateX = world.gateX();
  if (gateX > -260 && gateX < VIEW_WIDTH + 260) drawGate(ctx, gateX + 120, GROUND_Y);

  // Distance markers at 500 m and 1,000 m.
  for (const meters of [500, 1000]) {
    const mx = meters * PIXELS_PER_METER - state.scrollPx;
    if (mx > -80 && mx < VIEW_WIDTH + 80) drawMarkerSign(ctx, mx, `${meters} m`);
  }

  // Entities, back to front by kind so knives and corn sit over the ground props.
  const entities = world.entities();
  for (const entity of entities) {
    const sx = world.screenX(entity);
    if (sx < -180 || sx > VIEW_WIDTH + 180) continue;
    if (entity.kind === KIND_BALE) drawHayBale(ctx, sx, GROUND_Y);
    else if (entity.kind === KIND_FENCE) drawFence(ctx, sx, GROUND_Y);
    else if (entity.kind === KIND_OVEN) drawOven(ctx, sx, GROUND_Y, state.time);
  }
  for (const entity of entities) {
    const sx = world.screenX(entity);
    if (sx < -180 || sx > VIEW_WIDTH + 180) continue;
    if (entity.kind === KIND_BRANCH) {
      ctx.fillStyle = '#6e4525';
      ctx.fillRect(sx + 82, GROUND_Y - 250, 17, 250); // the trunk it hangs from
      drawBranch(ctx, sx, GROUND_Y - 84);
    } else if (entity.kind === KIND_KNIFE) {
      drawKnife(ctx, sx, KNIFE_LINE, state.time * 9 + (entity.spin || 0));
    } else if (entity.kind === KIND_CORN) {
      drawCorn(ctx, sx, GROUND_Y - 44 - (entity.lift || 0), state.time);
    }
  }

  // Farmer Brown, forever behind.
  const farmerX = TURKEY_X - state.farmerGap;
  const reach = Math.max(0, Math.min(1, (215 - state.farmerGap) / 110));
  drawFarmer(ctx, farmerX, GROUND_Y, { phase: state.runPhase * 1.12, reach, caughtPose: state.caught });

  // Plucky himself, blinking out briefly after a hit.
  const blinkOff = state.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0 && !state.over;
  if (!blinkOff) {
    drawTurkey(ctx, TURKEY_X, GROUND_Y - state.turkeyY, {
      phase: state.runPhase,
      duck: state.ducking,
      airborne: state.airborne,
      scared: state.farmerGap < 205 || state.caught,
      flop: state.caught,
    });
  }
  if (state.caught) {
    // The net, dropped over him.
    ctx.strokeStyle = 'rgba(240,244,230,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(TURKEY_X, GROUND_Y - 44, 74, 52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,244,230,0.45)';
    for (const off of [-40, 0, 40]) {
      ctx.beginPath();
      ctx.moveTo(TURKEY_X + off - 16, GROUND_Y - 92);
      ctx.lineTo(TURKEY_X + off + 16, GROUND_Y + 2);
      ctx.stroke();
    }
  }

  // Feather and corn bursts.
  for (const p of world.particles()) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.t * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Score popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const popup of world.popups()) {
    ctx.globalAlpha = Math.max(0, 1 - popup.t / 0.95);
    ctx.font = 'bold 21px Verdana, sans-serif';
    ctx.fillStyle = popup.color;
    ctx.strokeStyle = 'rgba(43,24,12,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;

  drawLeaves(ctx, state.time);
  if (options.hud !== false) drawHUD(ctx, world);
}
