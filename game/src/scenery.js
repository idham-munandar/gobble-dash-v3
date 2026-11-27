// scenery.js — the layered autumn world the chase runs through: gradient sky and low
// sun, far hills with a barn and silo, a mid layer that changes with the stage (fences,
// apple trees, pines), the dirt path itself, and leaves forever drifting down.
// Everything is placed by a deterministic hash of its index, so a scene is the same
// every time it is drawn from the same scroll offsets.

import { GROUND_Y, LEAF_COLORS, STAGES, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

/** Deterministic 0..1 hash of an integer, for placing scenery. */
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function mixChannel(a, b, t) {
  return Math.round(a + (b - a) * t);
}

/** Blend two #rrggbb colours. */
export function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => mixChannel(v, pb[i], t)).join(',')})`;
}

/** The stage a distance belongs to, and how far the palette has blended to the next. */
export function stageBlend(distance) {
  let index = 0;
  while (index < STAGES.length - 1 && distance >= STAGES[index].until) index += 1;
  const stage = STAGES[index];
  const next = STAGES[Math.min(index + 1, STAGES.length - 1)];
  const start = index === 0 ? 0 : STAGES[index - 1].until;
  const blendStart = stage.until - 90;
  const t = index === STAGES.length - 1 ? 0 : Math.min(1, Math.max(0, (distance - blendStart) / 90));
  return { index, stage, next, t, start };
}

/** The palette at a distance: this stage's colours lerped toward the next stage's. */
export function paletteAt(distance) {
  const { stage, next, t } = stageBlend(distance);
  const out = {};
  for (const key of ['hill', 'tree', 'ground', 'path', 'grass']) out[key] = mixColor(stage[key], next[key], t);
  out.sky = stage.sky.map((stop, i) => mixColor(stop, next.sky[i], t));
  out.sun = mixColor(stage.sun, next.sun, t);
  return out;
}

function drawSky(ctx, palette, scrollFar, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, palette.sky[0]);
  grad.addColorStop(0.62, palette.sky[1]);
  grad.addColorStop(1, palette.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 2);
  // The low sun, with a warm halo, sinking toward the tree line.
  const sunX = VIEW_WIDTH * 0.76;
  const sunY = 300;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,240,180,0.55)');
  halo.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds, placed by the far scroll.
  ctx.fillStyle = 'rgba(255,248,235,0.8)';
  const spacing = 430;
  const base = -((scrollFar * 0.4) % spacing);
  for (let k = -1; k < VIEW_WIDTH / spacing + 1; k += 1) {
    const i = Math.floor(scrollFar * 0.4 / spacing) + k;
    const cx = base + k * spacing + hash(i * 3) * 120;
    const cy = 60 + hash(i * 7) * 110;
    const s = 0.7 + hash(i * 13) * 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 5 * s, 38 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 6 * s, 32 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
}

/** Rolling far hills plus the stage's skyline: barn and silo, tree line, pine ridge. */
function drawFarLayer(ctx, palette, stageId, scroll) {
  ctx.fillStyle = palette.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_WIDTH; x += 40) {
    const worldX = x + scroll;
    const y = GROUND_Y - 120 - Math.sin(worldX * 0.0016) * 46 - Math.sin(worldX * 0.004) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  const spacing = stageId === 'farm' ? 1150 : 300;
  const base = -(scroll % spacing);
  const first = Math.floor(scroll / spacing);
  for (let k = -1; k < VIEW_WIDTH / spacing + 1; k += 1) {
    const i = first + k;
    const x = base + k * spacing + hash(i * 5) * 90;
    const horizon = GROUND_Y - 118 - Math.sin((x + scroll) * 0.0016) * 46;
    if (stageId === 'farm') {
      if (hash(i * 11) < 0.55) drawBarn(ctx, x, horizon + 26);
      else drawSilo(ctx, x, horizon + 26);
    } else if (stageId === 'orchard') {
      drawTreeSilhouette(ctx, x, horizon + 30, 0.8 + hash(i * 17) * 0.5, palette.hill);
    } else {
      drawPineSilhouette(ctx, x, horizon + 30, 0.9 + hash(i * 17) * 0.7, palette.hill);
    }
  }
}

function drawBarn(ctx, x, baseY) {
  ctx.fillStyle = '#8a4438';
  ctx.fillRect(x, baseY - 64, 104, 64);
  ctx.fillStyle = '#74362c';
  ctx.beginPath();
  ctx.moveTo(x - 10, baseY - 62);
  ctx.lineTo(x + 52, baseY - 96);
  ctx.lineTo(x + 114, baseY - 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5f2d24';
  ctx.fillRect(x + 36, baseY - 40, 32, 40);
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 36, baseY - 40, 32, 40);
  ctx.beginPath();
  ctx.moveTo(x + 36, baseY - 40);
  ctx.lineTo(x + 68, baseY);
  ctx.moveTo(x + 68, baseY - 40);
  ctx.lineTo(x + 36, baseY);
  ctx.stroke();
}

function drawSilo(ctx, x, baseY) {
  ctx.fillStyle = '#b9bcc2';
  ctx.fillRect(x, baseY - 108, 34, 108);
  ctx.beginPath();
  ctx.ellipse(x + 17, baseY - 108, 17, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x, baseY - 80, 34, 5);
  ctx.fillRect(x, baseY - 50, 34, 5);
}

function drawTreeSilhouette(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 4 * scale, baseY - 34 * scale, 8 * scale, 34 * scale);
  ctx.beginPath();
  ctx.arc(x, baseY - 52 * scale, 30 * scale, 0, Math.PI * 2);
  ctx.arc(x - 22 * scale, baseY - 38 * scale, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, baseY - 40 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawPineSilhouette(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 3 * scale, baseY - 22 * scale, 6 * scale, 22 * scale);
  for (let tier = 0; tier < 3; tier += 1) {
    const w = (44 - tier * 11) * scale;
    const y = baseY - (20 + tier * 24) * scale;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - 30 * scale);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

/** The mid layer: split-rail fences and haystacks, apple trees, or dark pines. */
function drawMidLayer(ctx, palette, stageId, scroll) {
  const spacing = stageId === 'orchard' ? 340 : stageId === 'forest' ? 250 : 420;
  const base = -(scroll % spacing);
  const first = Math.floor(scroll / spacing);
  for (let k = -1; k < VIEW_WIDTH / spacing + 1; k += 1) {
    const i = first + k;
    const x = base + k * spacing + hash(i * 19) * 70;
    if (stageId === 'farm') {
      if (hash(i * 23) < 0.5) drawHaystack(ctx, x, GROUND_Y - 6);
      else drawFenceRun(ctx, x, GROUND_Y - 4, palette.tree);
    } else if (stageId === 'orchard') {
      drawAppleTree(ctx, x, GROUND_Y - 4, 0.9 + hash(i * 29) * 0.35);
    } else {
      drawPine(ctx, x, GROUND_Y - 4, 0.95 + hash(i * 29) * 0.5, palette.tree);
    }
  }
}

function drawHaystack(ctx, x, baseY) {
  const grad = ctx.createLinearGradient(x, baseY - 92, x, baseY);
  grad.addColorStop(0, '#e8bc52');
  grad.addColorStop(1, '#c08f2e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 46, baseY);
  ctx.quadraticCurveTo(x - 30, baseY - 84, x, baseY - 92);
  ctx.quadraticCurveTo(x + 30, baseY - 84, x + 46, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,105,30,0.6)';
  ctx.lineWidth = 2;
  for (const off of [-26, -10, 8, 24]) {
    ctx.beginPath();
    ctx.moveTo(x + off, baseY - 6);
    ctx.lineTo(x + off * 0.5, baseY - 70);
    ctx.stroke();
  }
}

function drawFenceRun(ctx, x, baseY, color) {
  ctx.fillStyle = color;
  for (const px of [0, 52, 104]) ctx.fillRect(x + px, baseY - 44, 7, 44);
  ctx.fillRect(x - 4, baseY - 40, 122, 7);
  ctx.fillRect(x - 4, baseY - 20, 122, 7);
}

function drawAppleTree(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#6e4525';
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.quadraticCurveTo(-4, -60, -14, -104);
  ctx.lineTo(2, -104);
  ctx.quadraticCurveTo(4, -56, 10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -88);
  ctx.quadraticCurveTo(-30, -110, -48, -106);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(26, -118, 44, -112);
  ctx.stroke();
  const canopy = ctx.createRadialGradient(-6, -140, 12, 0, -132, 78);
  canopy.addColorStop(0, '#86a844');
  canopy.addColorStop(1, '#5d8031');
  ctx.fillStyle = canopy;
  for (const [cx, cy, r] of [[0, -140, 52], [-42, -118, 34], [42, -120, 36], [-8, -108, 36], [18, -156, 34]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d8402f';
  for (const [ax, ay] of [[-30, -128], [12, -146], [36, -110], [-48, -104], [2, -116], [24, -164], [-18, -162]]) {
    ctx.beginPath();
    ctx.arc(ax, ay, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(ax - 2, ay - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8402f';
  }
  ctx.restore();
}

function drawPine(ctx, x, baseY, scale, dark) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-5, -34, 10, 34);
  const tiers = [[86, -26], [66, -66], [46, -104]];
  tiers.forEach(([w, y], i) => {
    ctx.fillStyle = i === 1 ? '#3f6030' : '#35512a';
    ctx.beginPath();
    ctx.moveTo(-w / 2, y);
    ctx.lineTo(0, y - 52);
    ctx.lineTo(w / 2, y);
    ctx.closePath();
    ctx.fill();
  });
  void dark;
  ctx.restore();
}

/** The dirt path, its grass fringe, and the stage's near-ground dressing. */
function drawGround(ctx, palette, stageId, scroll) {
  // Grass band above the path.
  ctx.fillStyle = palette.grass;
  ctx.fillRect(0, GROUND_Y - 14, VIEW_WIDTH, 16);
  // The path itself, with a soft top light and darker wheel ruts.
  const grad = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
  grad.addColorStop(0, palette.path);
  grad.addColorStop(1, palette.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(0, GROUND_Y + 44, VIEW_WIDTH, 9);
  ctx.fillRect(0, GROUND_Y + 92, VIEW_WIDTH, 11);
  // Speckles and pebbles scrolling with the ground.
  ctx.fillStyle = 'rgba(60,35,15,0.35)';
  const spacing = 46;
  const base = -(scroll % spacing);
  const first = Math.floor(scroll / spacing);
  for (let k = 0; k < VIEW_WIDTH / spacing + 1; k += 1) {
    const i = first + k;
    const x = base + k * spacing + hash(i * 31) * 26;
    const y = GROUND_Y + 14 + hash(i * 37) * 108;
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + hash(i * 41) * 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Near dressing along the grass fringe.
  const nearSpacing = 170;
  const nearBase = -(scroll % nearSpacing);
  const nearFirst = Math.floor(scroll / nearSpacing);
  for (let k = -1; k < VIEW_WIDTH / nearSpacing + 1; k += 1) {
    const i = nearFirst + k;
    const x = nearBase + k * nearSpacing + hash(i * 43) * 80;
    const kind = hash(i * 47);
    if (stageId === 'farm') {
      if (kind < 0.45) drawPumpkin(ctx, x, GROUND_Y - 8);
      else drawGrassTuft(ctx, x, GROUND_Y - 10, palette.grass);
    } else if (stageId === 'orchard') {
      if (kind < 0.4) drawFallenApples(ctx, x, GROUND_Y - 6);
      else drawGrassTuft(ctx, x, GROUND_Y - 10, palette.grass);
    } else if (kind < 0.4) {
      drawFern(ctx, x, GROUND_Y - 8);
    } else if (kind < 0.62) {
      drawMushrooms(ctx, x, GROUND_Y - 6);
    } else {
      drawGrassTuft(ctx, x, GROUND_Y - 10, palette.grass);
    }
  }
}

function drawGrassTuft(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const off of [-8, -3, 2, 7]) {
    ctx.beginPath();
    ctx.moveTo(x + off, y + 8);
    ctx.quadraticCurveTo(x + off * 1.4, y - 4, x + off * 1.8, y - 10 - Math.abs(off));
    ctx.stroke();
  }
}

function drawPumpkin(ctx, x, y) {
  ctx.fillStyle = '#e07b24';
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85f16';
  ctx.lineWidth = 2;
  for (const off of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.ellipse(x + off, y - 8, 4, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d8031';
  ctx.fillRect(x - 2, y - 22, 4, 6);
}

function drawFallenApples(ctx, x, y) {
  for (const [ax, ay] of [[0, 0], [13, 2], [6, -5]]) {
    ctx.fillStyle = '#c93a2e';
    ctx.beginPath();
    ctx.arc(x + ax, y + ay - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFern(ctx, x, y) {
  ctx.strokeStyle = '#4c7a3f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const off of [-12, -6, 0, 6, 12]) {
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.quadraticCurveTo(x + off, y - 8, x + off * 1.7, y - 13 - Math.abs(off) * 0.4);
    ctx.stroke();
  }
}

function drawMushrooms(ctx, x, y) {
  for (const [mx, s] of [[0, 1], [12, 0.7]]) {
    ctx.fillStyle = '#e8dcc3';
    ctx.fillRect(x + mx - 2 * s, y - 8 * s, 4 * s, 8 * s);
    ctx.fillStyle = '#b84a2e';
    ctx.beginPath();
    ctx.ellipse(x + mx, y - 8 * s, 8 * s, 5 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

/** Drifting autumn leaves, a stateless function of time so any frame is reproducible. */
export function drawLeaves(ctx, time, count = 26) {
  for (let i = 0; i < count; i += 1) {
    const seedA = hash(i * 53);
    const seedB = hash(i * 59);
    const seedC = hash(i * 97 + 13);
    const fallSpeed = 26 + seedB * 30;
    const drift = 60 + seedA * 80;
    const x = ((seedC * (VIEW_WIDTH + 160) - time * drift) % (VIEW_WIDTH + 160) + VIEW_WIDTH + 160) % (VIEW_WIDTH + 160) - 80;
    const y = ((seedB * (VIEW_HEIGHT + 120) + time * fallSpeed) % (VIEW_HEIGHT + 120)) - 60 + Math.sin(time * 1.7 + i * 1.3) * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (0.6 + seedB) + i * 2.1);
    ctx.fillStyle = LEAF_COLORS[i % LEAF_COLORS.length];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 + seedB * 4, 4.5 + seedA * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole backdrop for a frame: sky, far hills, mid layer, ground. */
export function drawScenery(ctx, frame) {
  const { distance, scrollFar, scrollMid, scrollGround } = frame;
  const palette = paletteAt(distance);
  const { stage } = stageBlend(distance);
  drawSky(ctx, palette, scrollFar, frame.time);
  drawFarLayer(ctx, palette, stage.id, scrollFar);
  drawMidLayer(ctx, palette, stage.id, scrollMid);
  drawGround(ctx, palette, stage.id, scrollGround);
}
