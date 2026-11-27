// world.js — the run itself: Plucky's legs and wings, the scrolling world, the obstacle
// patterns each stage throws at him, collisions, golden corn, and Farmer Brown forever
// closing in behind. Pure simulation: it draws nothing and plays no sound; it reports
// what happened as events the shell turns into noise and pictures.

import {
  FARMER_CATCH_GAP,
  FARMER_CORN_LOSS,
  FARMER_HIT_SURGE,
  FARMER_START_GAP,
  FEATHERS_START,
  GRAVITY,
  GROUND_Y,
  JUMP_VELOCITY,
  PIXELS_PER_METER,
  RUN_METERS,
  START_SPEED,
  TOP_SPEED,
  TURKEY_DUCK_HEIGHT,
  TURKEY_HEIGHT,
  TURKEY_X,
} from './config.js';
import { makeRandom } from './random.js';
import { stageBlend } from './scenery.js';

export const KIND_BALE = 'bale';
export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BRANCH = 'branch';
export const KIND_CORN = 'corn';

export const GROUND_SPECS = {
  [KIND_BALE]: { w: 60, h: 50 },
  [KIND_FENCE]: { w: 84, h: 52 },
  [KIND_OVEN]: { w: 96, h: 88 },
};
const KNIFE_Y = GROUND_Y - 104; // a knife's centre line: standing-head height
const BRANCH_TOP = GROUND_Y - 98;
const BRANCH_BOTTOM = GROUND_Y - 64;

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const state = {
    time: 0,
    scrollPx: 0,
    distance: 0,
    speed: START_SPEED,
    score: 0,
    feathers: FEATHERS_START,
    turkeyY: 0, // height of the turkey's feet above the ground
    turkeyVY: 0,
    ducking: false,
    airborne: false,
    jumpCutDone: false,
    farmerGap: FARMER_START_GAP,
    stumble: 0, // seconds of stumble left after a hit
    invulnerable: 0, // seconds of mercy after a hit
    stageIndex: 0,
    stageBanner: 0, // seconds left showing the stage banner
    stageName: '',
    over: false,
    escaped: false,
    caught: false,
    runPhase: 0,
  };
  let entities = [];
  let popups = [];
  let particles = [];
  let nextSpawnAt = 700; // world px of the next pattern
  let events = [];

  const turkeyBox = () => {
    const height = state.ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT;
    const top = GROUND_Y - state.turkeyY - height;
    return { left: TURKEY_X - 38, right: TURKEY_X + 42, top, bottom: GROUND_Y - state.turkeyY };
  };

  const addPopup = (x, y, text, color = '#ffe9b0') => {
    popups.push({ x, y, text, color, t: 0 });
  };

  const burst = (x, y, colors, count, spread = 190) => {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x,
        y,
        vx: random.range(-spread, spread),
        vy: random.range(-260, -40),
        t: 0,
        life: random.range(0.45, 0.9),
        color: colors[i % colors.length],
        size: random.range(3, 7),
      });
    }
  };

  /** Place one pattern of obstacles and corn starting at world px `at`. */
  const spawnPattern = (at) => {
    const stage = stageBlend(state.distance).index;
    const roll = random.next();
    const put = (kind, dx, extra = {}) => entities.push({ kind, wx: at + dx, passed: false, ...extra });
    const cornRow = (dx, heights) => heights.forEach((h, i) => put(KIND_CORN, dx + i * 52, { lift: h }));

    if (roll < 0.16) {
      put(KIND_BALE, 0);
      if (random.chance(0.5)) cornRow(120, [70, 110, 70]);
      return 240;
    }
    if (roll < 0.3) {
      put(KIND_FENCE, 0);
      return 230;
    }
    if (roll < 0.42 && stage >= 1) {
      put(KIND_KNIFE, 0, { spin: random.range(0, 6) });
      return 210;
    }
    if (roll < 0.52 && stage >= 1) {
      put(KIND_BRANCH, 0);
      if (random.chance(0.45)) cornRow(30, [16, 16, 16]);
      return 260;
    }
    if (roll < 0.63 && stage >= 1) {
      put(KIND_OVEN, 0);
      if (random.chance(0.5)) cornRow(150, [80, 120, 80]);
      return 300;
    }
    if (roll < 0.72 && state.distance > 150) {
      // The double bale is the tightest jump in the game; it stays out of the
      // opening stretch so the first metres teach single jumps first.
      put(KIND_BALE, 0);
      put(KIND_BALE, 104);
      return 380;
    }
    if (roll < 0.81 && stage >= 2) {
      put(KIND_KNIFE, 0, { spin: random.range(0, 6) });
      put(KIND_BALE, 300);
      return 480;
    }
    if (roll < 0.9) {
      cornRow(0, [30, 66, 92, 66, 30]);
      return 300;
    }
    put(stage === 0 ? KIND_FENCE : KIND_OVEN, 0);
    return 280;
  };

  const hitObstacle = (entity) => {
    state.feathers -= 1;
    state.farmerGap -= FARMER_HIT_SURGE;
    state.stumble = 0.55;
    state.invulnerable = 1.15;
    entity.passed = true;
    entity.dead = true;
    burst(TURKEY_X, GROUND_Y - state.turkeyY - 50, ['#f2b04a', '#d95f43', '#f7e3b0'], 10);
    addPopup(TURKEY_X + 10, GROUND_Y - state.turkeyY - 130, 'OUCH!', '#ff9d7a');
    events.push('hit');
    if (state.feathers <= 0 || state.farmerGap <= FARMER_CATCH_GAP) finish(false);
  };

  const finish = (escaped) => {
    if (state.over) return;
    state.over = true;
    state.escaped = escaped;
    state.caught = !escaped;
    if (escaped) state.score += 500;
    events.push(escaped ? 'escaped' : 'caught');
  };

  /**
   * Advance the run by dt seconds. `controls` is { jumpPressed, jumpHeld, duckHeld }.
   * Returns nothing; read `state` and drain events with takeEvents().
   */
  const step = (dt, controls) => {
    if (state.over) return;
    state.time += dt;
    const progress = Math.min(1, state.distance / RUN_METERS);
    const baseSpeed = START_SPEED + (TOP_SPEED - START_SPEED) * progress;
    const speedNow = baseSpeed * (state.stumble > 0 ? 0.45 : 1);
    state.speed = speedNow;
    state.stumble = Math.max(0, state.stumble - dt);
    state.invulnerable = Math.max(0, state.invulnerable - dt);
    state.stageBanner = Math.max(0, state.stageBanner - dt);

    // Legs and wings.
    if (controls.jumpPressed && !state.airborne) {
      state.turkeyVY = -JUMP_VELOCITY;
      state.airborne = true;
      state.jumpCutDone = false;
      events.push('jump');
    }
    if (state.airborne) {
      if (!controls.jumpHeld && !state.jumpCutDone && state.turkeyVY < -340) {
        state.turkeyVY = -340; // a short hop for a short press
        state.jumpCutDone = true;
      }
      const gravity = GRAVITY * (controls.duckHeld ? 1.9 : 1); // duck in the air: fast fall
      state.turkeyVY += gravity * dt;
      state.turkeyY -= state.turkeyVY * dt; // turkeyY is height above the ground
      if (state.turkeyY <= 0) {
        state.turkeyY = 0;
        state.turkeyVY = 0;
        state.airborne = false;
      }
    }
    state.ducking = controls.duckHeld && !state.airborne;
    state.runPhase += dt * (6 + speedNow / 42);

    // The world scrolls; distance is metres of it.
    state.scrollPx += speedNow * dt;
    state.distance = state.scrollPx / PIXELS_PER_METER;

    // Stage changes raise a banner.
    const stageNow = stageBlend(state.distance).index;
    if (stageNow !== state.stageIndex) {
      state.stageIndex = stageNow;
      state.stageName = stageBlend(state.distance).stage.name;
      state.stageBanner = 2.2;
      events.push('stage');
    }

    // Farmer Brown: he drifts toward his stage's hunting gap, and tires of it slowly.
    const huntingGap = [318, 272, 226][stageNow];
    const drift = (huntingGap - state.farmerGap) * 0.25 * dt - 2.2 * dt;
    state.farmerGap = Math.max(70, Math.min(470, state.farmerGap + drift));
    if (state.farmerGap <= FARMER_CATCH_GAP) {
      finish(false);
      return;
    }

    // Spawn patterns ahead of the screen's right edge.
    while (nextSpawnAt < state.scrollPx + 1500) {
      const used = spawnPattern(nextSpawnAt);
      const gap = random.range(320, 520) * (0.8 + (speedNow / TOP_SPEED) * 0.45);
      nextSpawnAt += used + gap;
    }

    // Move, collide and clean up entities.
    const box = turkeyBox();
    for (const entity of entities) {
      if (entity.kind === KIND_KNIFE) entity.wx -= dt * 120; // knives fly toward him too
      const sx = entity.wx - state.scrollPx;
      entity.sx = sx;
      if (entity.dead) continue;
      if (entity.kind === KIND_CORN) {
        const cy = GROUND_Y - 44 - (entity.lift || 0);
        if (Math.abs(sx - TURKEY_X) < 52 && Math.abs(cy - (box.top + box.bottom) / 2) < 74) {
          entity.dead = true;
          state.score += 25;
          state.farmerGap = Math.min(470, state.farmerGap + FARMER_CORN_LOSS);
          burst(sx, cy, ['#ffd94d', '#f7b733', '#fff3b0'], 7, 120);
          addPopup(sx, cy - 44, '+25', '#ffd94d');
          events.push('corn');
        }
        continue;
      }
      const spec = GROUND_SPECS[entity.kind];
      if (spec) {
        const top = GROUND_Y - spec.h;
        const overlapX = sx + spec.w / 2 > box.left + 8 && sx - spec.w / 2 < box.right - 8;
        if (!entity.passed && overlapX && box.bottom > top + 14) {
          if (state.invulnerable <= 0) hitObstacle(entity);
          else entity.passed = true;
        } else if (!entity.passed && sx + spec.w / 2 < box.left) {
          entity.passed = true;
          if (state.airborne) {
            const clearance = top - box.bottom;
            state.score += clearance < 52 ? 10 : 4;
            if (clearance < 52) {
              addPopup(TURKEY_X + 30, box.top - 26, 'CLOSE! +10', '#ffe9b0');
              events.push('near');
            }
          }
        }
        continue;
      }
      // Duck-or-die kinds: knives and low branches cross the turkey's head line.
      const zone = entity.kind === KIND_KNIFE
        ? { top: KNIFE_Y - 13, bottom: KNIFE_Y + 13, half: 30 }
        : { top: BRANCH_TOP, bottom: BRANCH_BOTTOM, half: 84 };
      const overlapX = sx + zone.half > box.left + 6 && sx - zone.half < box.right - 6;
      if (!entity.passed && overlapX && box.top < zone.bottom && box.bottom > zone.top) {
        if (state.invulnerable <= 0) hitObstacle(entity);
        else entity.passed = true;
      } else if (!entity.passed && sx + zone.half < box.left) {
        entity.passed = true;
        if (state.ducking) {
          state.score += 10;
          addPopup(TURKEY_X + 30, box.top - 20, 'UNDER! +10', '#ffe9b0');
          events.push('near');
        }
      }
    }
    entities = entities.filter((e) => !e.dead && e.wx - state.scrollPx > -260);

    // Popups and particles drift and fade.
    for (const popup of popups) {
      popup.t += dt;
      popup.y -= 44 * dt;
    }
    popups = popups.filter((p) => p.t < 0.95);
    for (const p of particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 620 * dt;
    }
    particles = particles.filter((p) => p.t < p.life);

    // The gate.
    if (state.distance >= RUN_METERS) finish(true);
  };

  return {
    state,
    step,
    /** Screen x of an entity's centre. */
    screenX: (entity) => entity.wx - state.scrollPx,
    /** Screen x of the forest gate. */
    gateX: () => RUN_METERS * PIXELS_PER_METER - state.scrollPx,
    entities: () => entities,
    popups: () => popups,
    particles: () => particles,
    takeEvents: () => {
      const out = events;
      events = [];
      return out;
    },
  };
}
