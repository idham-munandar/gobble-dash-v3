// sprites.js — every character and prop, drawn with canvas paths in one warm autumn
// style: Plucky the turkey, Farmer Brown with his net, and the things between them and
// the forest gate. Each draw function takes the ground point it stands on.

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/**
 * Plucky the turkey, mid-run. `pose` carries the run phase (legs and wing), whether he
 * ducks or flies, and whether his eye is wide with the farmer close behind him.
 * Drawn facing right, feet at (x, feetY), about 104 px wide and 96 px tall standing.
 */
export function drawTurkey(ctx, x, feetY, pose) {
  const { phase = 0, duck = false, airborne = false, scared = false, flop = false } = pose;
  const squash = duck ? 0.62 : 1;
  const bob = airborne || duck ? 0 : Math.sin(phase * 2) * 3;
  ctx.save();
  ctx.translate(x, feetY + bob);
  ctx.scale(1, squash);

  // Legs: two orange striders alternating with the run phase (tucked when airborne).
  ctx.strokeStyle = '#e07b24';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const legSwing = airborne ? 0.5 : Math.sin(phase) * 16;
  for (const [offset, swing] of [[-14, legSwing], [12, -legSwing]]) {
    const kneeY = -26;
    const footX = offset + (airborne ? 10 : swing);
    const footY = airborne ? -8 : 0;
    ctx.beginPath();
    ctx.moveTo(offset, -34);
    ctx.lineTo(offset + swing * 0.3, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.beginPath(); // three-toed foot
    ctx.moveTo(footX - 7, footY);
    ctx.lineTo(footX + 9, footY);
    ctx.stroke();
  }

  // Tail fan: five broad feathers fanned behind, rust and gold with cream tips.
  const fan = [-0.95, -0.5, -0.08, 0.34, 0.72];
  const fanColors = ['#b84a2e', '#d95f43', '#e8873a', '#d95f43', '#b84a2e'];
  fan.forEach((angle, i) => {
    ctx.save();
    ctx.translate(-34, -62);
    ctx.rotate(angle - 0.5 + Math.sin(phase * 0.5 + i) * 0.03);
    const grad = ctx.createLinearGradient(0, 0, 0, -64);
    grad.addColorStop(0, fanColors[i]);
    grad.addColorStop(0.78, fanColors[i]);
    grad.addColorStop(0.8, '#f7e3b0');
    grad.addColorStop(1, '#f7e3b0');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -34, 13, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Plump body, warm brown with a lighter breast.
  const bodyGrad = ctx.createLinearGradient(0, -100, 0, -20);
  bodyGrad.addColorStop(0, '#a06a38');
  bodyGrad.addColorStop(1, '#7c4f26');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(-4, -58, 46, 34, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, 16, -52, 30, 24, '#c08b4e');

  // Wing, flapping while he runs, tucked in a glide while he flies.
  ctx.save();
  ctx.translate(-8, -62);
  ctx.rotate(airborne ? -0.5 : Math.sin(phase) * 0.35 - 0.1);
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.ellipse(-6, 8, 26, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(-10, 10, 16, 8, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, stretched forward in the run.
  ctx.strokeStyle = '#c08b4e';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(28, -66);
  ctx.quadraticCurveTo(44, -78, 48, -88);
  ctx.stroke();
  ellipse(ctx, 52, -90, 17, 15, '#d29a55');
  // Snood and wattle, bright red.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(56, -76, 6, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(64, -84, 4, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Beak, open in a gobble when scared.
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(64, -94);
  ctx.lineTo(82, -89);
  ctx.lineTo(64, -85);
  ctx.closePath();
  ctx.fill();
  if (scared || flop) {
    ctx.beginPath();
    ctx.moveTo(63, -84);
    ctx.lineTo(76, -80);
    ctx.lineTo(62, -78);
    ctx.closePath();
    ctx.fill();
  }
  // The eye: determined, or wide white when the net is close.
  if (scared || flop) {
    ellipse(ctx, 54, -93, 7.5, 7.5, '#ffffff');
    ellipse(ctx, 56, -93, 3.4, 3.4, '#2b1a10');
  } else {
    ellipse(ctx, 55, -93, 5, 5.6, '#2b1a10');
    ellipse(ctx, 56.8, -95, 1.8, 1.8, '#ffffff');
    ctx.strokeStyle = '#7c4f26'; // the determined brow
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(47, -101);
    ctx.lineTo(61, -98);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Farmer Brown, mid-chase: straw hat, red plaid shirt, blue overalls, and a long-handled
 * catching net he reaches toward the turkey as `reach` goes 0..1. Feet at (x, feetY),
 * about 92 px wide and 168 px tall.
 */
export function drawFarmer(ctx, x, feetY, pose) {
  const { phase = 0, reach = 0, caughtPose = false } = pose;
  const bob = caughtPose ? 0 : Math.abs(Math.sin(phase)) * -4;
  ctx.save();
  ctx.translate(x, feetY + bob);

  // Legs in overalls, boots pounding.
  const stride = caughtPose ? 6 : Math.sin(phase) * 20;
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  for (const [hip, swing] of [[-10, stride], [12, -stride]]) {
    ctx.beginPath();
    ctx.moveTo(hip, -78);
    ctx.lineTo(hip + swing * 0.4, -40);
    ctx.lineTo(hip + swing, -4);
    ctx.stroke();
    ellipse(ctx, hip + swing + 5, -3, 11, 5, '#4a3220'); // boot
  }

  // Torso: red plaid shirt under overall bib.
  roundedRect(ctx, -26, -138, 56, 66, 12, '#b23a30');
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  for (const lx of [-14, 2, 18]) {
    ctx.beginPath();
    ctx.moveTo(lx, -136);
    ctx.lineTo(lx, -76);
    ctx.stroke();
  }
  roundedRect(ctx, -20, -116, 44, 46, 6, '#35548c');
  roundedRect(ctx, -14, -104, 32, 22, 4, '#2e4a7a');
  ellipse(ctx, -8, -98, 3, 3, '#f2c14a'); // overall buttons
  ellipse(ctx, 14, -98, 3, 3, '#f2c14a');

  // Back arm pumping; front arm reaching with the net as `reach` grows.
  ctx.strokeStyle = '#b23a30';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-20, -126);
  ctx.lineTo(-38, -100 + Math.sin(phase) * 10);
  ctx.lineTo(-30, -78);
  ctx.stroke();
  const handX = 34 + reach * 30;
  const handY = -118 + reach * 8;
  ctx.beginPath();
  ctx.moveTo(24, -126);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  // The net: a long handle, a hoop, and a pale mesh bag.
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(handX + 44, handY - 14);
  ctx.stroke();
  ctx.save();
  ctx.translate(handX + 62, handY - 18);
  ctx.rotate(0.25);
  ctx.fillStyle = 'rgba(240,244,230,0.45)';
  ctx.beginPath();
  ctx.ellipse(6, 6, 24, 30, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e4520';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 27, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(110,69,32,0.5)';
  ctx.lineWidth = 1.5;
  for (const off of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(off - 8, -22);
    ctx.lineTo(off + 10, 26);
    ctx.stroke();
  }
  ctx.restore();

  // Head: sun-browned face, big grin or gritted teeth, straw hat.
  ellipse(ctx, 2, -152, 17, 18, '#e8a878');
  ellipse(ctx, 18, -148, 5, 4, '#e8a878'); // nose
  if (caughtPose) {
    ctx.strokeStyle = '#5a3018';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -144, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#5a3018';
    ctx.fillRect(4, -143, 13, 3.4); // gritted teeth
  }
  ellipse(ctx, 8, -156, 3.2, 3.8, '#2b1a10'); // eye
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(2, -166, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -172, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a83e';
  ctx.fillRect(-14, -170, 32, 4);
  ctx.restore();
}

/** A round hay bale with spiral wrapping; jump it. Stands on (x, groundY), 68×58. */
export function drawHayBale(ctx, x, groundY) {
  const grad = ctx.createRadialGradient(x - 8, groundY - 36, 8, x, groundY - 28, 36);
  grad.addColorStop(0, '#f2cd6e');
  grad.addColorStop(1, '#d29a35');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, groundY - 28, 34, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b57f24';
  ctx.lineWidth = 3;
  for (const r of [20, 12, 5]) {
    ctx.beginPath();
    ctx.ellipse(x, groundY - 28, r + 6, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8bc52';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const sx = x - 30 + i * 10;
    ctx.beginPath();
    ctx.moveTo(sx, groundY - 52 + (i % 3) * 4);
    ctx.lineTo(sx + 5, groundY - 58 + (i % 3) * 4);
    ctx.stroke();
  }
}

/** A split-rail fence section; jump it. Stands on (x, groundY), 84×52. */
export function drawFence(ctx, x, groundY) {
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - 40, groundY - 50, 9, 50);
  ctx.fillRect(x + 31, groundY - 50, 9, 50);
  ctx.fillStyle = '#a06a3c';
  ctx.fillRect(x - 44, groundY - 46, 88, 10);
  ctx.fillRect(x - 44, groundY - 26, 88, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x - 44, groundY - 38, 88, 3);
  ctx.fillRect(x - 44, groundY - 18, 88, 3);
}

/**
 * The flaming oven, escaped from the farmhouse kitchen and still lit: black iron body,
 * a glowing door, chimney puffs and licking flames. Jump it — it is 96×88 at (x, groundY).
 */
export function drawOven(ctx, x, groundY, time) {
  // Heat glow on the ground around it.
  const glow = ctx.createRadialGradient(x, groundY - 10, 6, x, groundY - 10, 84);
  glow.addColorStop(0, 'rgba(255,120,40,0.35)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 84, groundY - 60, 168, 62);
  // Chimney and smoke.
  ctx.fillStyle = '#3a3a40';
  ctx.fillRect(x + 22, groundY - 108, 16, 26);
  for (let i = 0; i < 3; i += 1) {
    const rise = ((time * 26 + i * 22) % 60) / 60;
    ctx.fillStyle = `rgba(90,90,100,${0.4 * (1 - rise)})`;
    ctx.beginPath();
    ctx.ellipse(x + 30 + rise * 14, groundY - 112 - rise * 38, 8 + rise * 9, 6 + rise * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Iron body.
  const body = ctx.createLinearGradient(x, groundY - 88, x, groundY);
  body.addColorStop(0, '#4a4a52');
  body.addColorStop(1, '#2c2c32');
  roundedRect(ctx, x - 48, groundY - 86, 96, 86, 10, '#2c2c32');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x - 48, groundY - 86, 96, 86, 10);
  ctx.fill();
  ctx.fillStyle = '#1d1d21';
  ctx.fillRect(x - 48, groundY - 14, 96, 6);
  // The door, glowing with the fire inside.
  const doorGrad = ctx.createRadialGradient(x, groundY - 42, 4, x, groundY - 42, 30);
  doorGrad.addColorStop(0, '#ffd23e');
  doorGrad.addColorStop(0.6, '#ff7a26');
  doorGrad.addColorStop(1, '#c33d12');
  ctx.fillStyle = doorGrad;
  ctx.beginPath();
  ctx.roundRect(x - 26, groundY - 66, 52, 44, 8);
  ctx.fill();
  ctx.strokeStyle = '#141416';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x - 26, groundY - 66, 52, 44, 8);
  ctx.stroke();
  ctx.fillStyle = '#141416';
  for (const gx of [-14, 0, 14]) ctx.fillRect(x + gx - 2, groundY - 64, 4, 40);
  ellipse(ctx, x + 32, groundY - 44, 4, 4, '#c9c9d1'); // door knob
  // Flames licking out of the top seam and the door's base.
  const flick = Math.sin(time * 17) * 3;
  ctx.fillStyle = '#ff8a2a';
  for (const [fx, fh] of [[-30, 16], [-8, 22 + flick], [14, 15], [30, 19 - flick]]) {
    ctx.beginPath();
    ctx.moveTo(x + fx - 7, groundY - 84);
    ctx.quadraticCurveTo(x + fx, groundY - 84 - fh, x + fx + 7, groundY - 84);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffc93e';
  for (const [fx, fh] of [[-8, 12 + flick], [16, 10]]) {
    ctx.beginPath();
    ctx.moveTo(x + fx - 4, groundY - 84);
    ctx.quadraticCurveTo(x + fx, groundY - 84 - fh, x + fx + 4, groundY - 84);
    ctx.closePath();
    ctx.fill();
  }
  // Little iron feet.
  ctx.fillStyle = '#1d1d21';
  ctx.fillRect(x - 40, groundY - 4, 12, 5);
  ctx.fillRect(x + 28, groundY - 4, 12, 5);
}

/** A carving knife spinning through the air at (x, y); duck! About 64×18. */
export function drawKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Blade: broad carving blade with a bright edge.
  const blade = ctx.createLinearGradient(0, -9, 0, 9);
  blade.addColorStop(0, '#eef1f4');
  blade.addColorStop(0.55, '#c7ccd4');
  blade.addColorStop(1, '#9aa1ab');
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(-34, -8);
  ctx.lineTo(14, -9);
  ctx.quadraticCurveTo(30, -6, 32, 2);
  ctx.quadraticCurveTo(20, 8, 4, 8);
  ctx.lineTo(-34, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(-30, -5, 52, 3);
  // Dark wooden handle with two rivets.
  roundedRect(ctx, -56, -6, 24, 12, 5, '#5a3420');
  ellipse(ctx, -48, 0, 2.4, 2.4, '#d9d9d9');
  ellipse(ctx, -39, 0, 2.4, 2.4, '#d9d9d9');
  ctx.restore();
}

/** A low orchard branch reaching over the path at head height; duck! Spans from x. */
export function drawBranch(ctx, x, y) {
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 90, y - 26);
  ctx.quadraticCurveTo(x - 20, y + 4, x + 78, y - 8);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 2);
  ctx.quadraticCurveTo(x + 40, y + 14, x + 66, y + 12);
  ctx.stroke();
  // Apples hanging off it.
  for (const [ax, ay] of [[-38, 8], [8, 16], [52, 10]]) {
    ctx.strokeStyle = '#6e4525';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + ax, ay + y - 8);
    ctx.lineTo(x + ax, ay + y);
    ctx.stroke();
    ellipse(ctx, x + ax, y + ay + 9, 9, 10, '#c93a2e');
    ellipse(ctx, x + ax - 3, y + ay + 5, 3, 4, 'rgba(255,255,255,0.5)');
  }
  // A few leaves.
  ctx.fillStyle = '#7a9a3d';
  for (const [lx, ly] of [[-60, -14], [-6, -12], [40, -16], [70, 0]]) {
    ctx.beginPath();
    ctx.ellipse(x + lx, y + ly, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A golden corn cob, husk peeled back, gently bobbing at (x, y) with a sparkle. */
export function drawCorn(ctx, x, y, time) {
  const bobY = y + Math.sin(time * 3 + x * 0.05) * 5;
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(-0.5);
  // Kernels.
  const grad = ctx.createLinearGradient(-11, 0, 11, 0);
  grad.addColorStop(0, '#f7b733');
  grad.addColorStop(0.5, '#ffd94d');
  grad.addColorStop(1, '#f09c1f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(176,110,20,0.55)';
  ctx.lineWidth = 1.4;
  for (const kx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(kx, -21);
    ctx.lineTo(kx, 21);
    ctx.stroke();
  }
  for (let ky = -14; ky <= 14; ky += 7) {
    ctx.beginPath();
    ctx.moveTo(-10, ky);
    ctx.lineTo(10, ky);
    ctx.stroke();
  }
  // Husk leaves at the base.
  ctx.fillStyle = '#7fae4c';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.quadraticCurveTo(-20, 26, -12, 34);
  ctx.quadraticCurveTo(-2, 26, 0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.quadraticCurveTo(20, 26, 12, 34);
  ctx.quadraticCurveTo(2, 26, 0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Sparkle.
  const tw = 0.5 + 0.5 * Math.sin(time * 5 + x);
  ctx.strokeStyle = `rgba(255,240,180,${0.5 + 0.5 * tw})`;
  ctx.lineWidth = 2;
  const sx = x + 16;
  const sy = bobY - 22;
  ctx.beginPath();
  ctx.moveTo(sx - 6 * tw, sy);
  ctx.lineTo(sx + 6 * tw, sy);
  ctx.moveTo(sx, sy - 6 * tw);
  ctx.lineTo(sx, sy + 6 * tw);
  ctx.stroke();
}

/**
 * The Forest Gate: two mossy posts, a vine-wound arch and a carved sign. Passing it
 * means freedom. Stands on (x, groundY), about 210 px wide and 250 px tall.
 */
export function drawGate(ctx, x, groundY) {
  // Posts.
  for (const px of [x - 96, x + 84]) {
    const post = ctx.createLinearGradient(px, 0, px + 14, 0);
    post.addColorStop(0, '#7c5230');
    post.addColorStop(1, '#5f3c20');
    ctx.fillStyle = post;
    ctx.fillRect(px, groundY - 218, 15, 218);
    ctx.fillStyle = '#4c7a3f';
    ctx.fillRect(px - 2, groundY - 218, 19, 12);
    ctx.fillRect(px - 2, groundY - 130, 19, 9);
  }
  // Arch beam.
  ctx.fillStyle = '#6e4a2a';
  ctx.beginPath();
  ctx.roundRect(x - 112, groundY - 238, 226, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x - 112, groundY - 222, 226, 4);
  // Vines and leaves over the beam.
  ctx.strokeStyle = '#4c7a3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 108, groundY - 226);
  ctx.quadraticCurveTo(x - 40, groundY - 244, x + 30, groundY - 228);
  ctx.quadraticCurveTo(x + 70, groundY - 220, x + 108, groundY - 230);
  ctx.stroke();
  ctx.fillStyle = '#5d8f47';
  for (const [vx, vy] of [[-80, -238], [-30, -240], [24, -238], [76, -234], [104, -224]]) {
    ctx.beginPath();
    ctx.ellipse(x + vx, groundY + vy, 10, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The carved sign.
  ctx.fillStyle = '#8a5f36';
  ctx.beginPath();
  ctx.roundRect(x - 74, groundY - 210, 148, 40, 7);
  ctx.fill();
  ctx.strokeStyle = '#5f3c20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 74, groundY - 210, 148, 40, 7);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FREEDOM FOREST', x, groundY - 189);
  // Sunbeams waiting beyond the gate.
  const beam = ctx.createLinearGradient(x, groundY - 210, x, groundY);
  beam.addColorStop(0, 'rgba(255,230,150,0.20)');
  beam.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(x - 78, groundY - 208, 158, 208);
}

/** One HUD feather: full and golden while the life lasts, pale outline once lost. */
export function drawFeatherIcon(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  if (filled) {
    const grad = ctx.createLinearGradient(0, -18, 0, 18);
    grad.addColorStop(0, '#f2b04a');
    grad.addColorStop(1, '#d95f43');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#8a3b22' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(0, 21);
  ctx.stroke();
  ctx.restore();
}
