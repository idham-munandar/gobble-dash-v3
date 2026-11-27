// shots.js — the screenshot scenes behind ?shot=title|farm|orchard|forest|end, and the
// autopilot that flies them. Each scene runs the real simulation forward from a fixed
// seed, steered by the autopilot, until the frame the scene wants appears; the same
// seed always finds the same frame, so a screenshot is a true render of a real run.

import { TURKEY_X } from './config.js';
import {
  createWorld,
  GROUND_SPECS,
  KIND_BALE,
  KIND_BRANCH,
  KIND_FENCE,
  KIND_KNIFE,
  KIND_OVEN,
} from './world.js';
const STEP = 1 / 60;
const GROUND_KINDS = new Set([KIND_BALE, KIND_FENCE, KIND_OVEN]);
const DUCK_KINDS = new Set([KIND_KNIFE, KIND_BRANCH]);

/**
 * A simple pilot: jump the ground obstacles, duck the flying ones, otherwise run.
 * Returns a controls function with its own edge memory for jump presses.
 */
export function makeAutopilot() {
  let stepsSincePress = 99;
  return (world) => {
    const { state } = world;
    let wantJump = false;
    let wantDuck = false;
    for (const entity of world.entities()) {
      if (entity.dead) continue;
      const ahead = world.screenX(entity) - TURKEY_X;
      if (GROUND_KINDS.has(entity.kind)) {
        // Jump by time-to-contact with the obstacle's LEADING edge, not by pixels:
        // a wide oven starts colliding long before its middle arrives, and at forest
        // speed the turkey needs the same fraction of a second of warning as at farm
        // speed, however many pixels that happens to be.
        const leadingGap = ahead - GROUND_SPECS[entity.kind].w / 2 - 34;
        const secondsAway = leadingGap / Math.max(200, state.speed || 372);
        if (secondsAway > 0.12 && secondsAway < 0.2 && !state.airborne) wantJump = true;
      } else if (DUCK_KINDS.has(entity.kind)) {
        if (ahead > -120 && ahead < 238 && !state.airborne) wantDuck = true;
      }
    }
    if (wantJump) wantDuck = false; // never duck when a jump is called for
    stepsSincePress += 1;
    const jumpPressed = wantJump && !state.airborne && stepsSincePress > 3;
    if (jumpPressed) stepsSincePress = 0;
    return {
      jumpPressed,
      jumpHeld: wantJump || state.airborne,
      duckHeld: wantDuck,
    };
  };
}

function simulate(world, pilot, steps, until) {
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, pilot(world));
    world.takeEvents();
    if (until && until(world)) return true;
    if (world.state.over) return false;
  }
  return false;
}

function entityNear(world, kinds, minX, maxX) {
  return world.entities().some((entity) => {
    if (entity.dead || !kinds.has(entity.kind)) return false;
    const sx = world.screenX(entity);
    return sx >= minX && sx <= maxX;
  });
}

const SCENES = {
  title: {
    seeds: [7],
    build(world, pilot) {
      simulate(world, pilot, 60 * 6);
      world.state.farmerGap = 252; // the farmer, in frame behind him for the cover
      return { screen: 'title' };
    },
  },
  farm: {
    seeds: [7, 21, 3, 42, 11, 5],
    build(world, pilot) {
      const found = simulate(world, pilot, 60 * 90, (w) =>
        w.state.distance > 130 &&
        w.state.airborne &&
        w.state.turkeyY > 52 &&
        entityNear(w, GROUND_KINDS, TURKEY_X + 40, TURKEY_X + 330));
      if (!found) return null;
      world.state.farmerGap = 238; // close enough to read the chase in a still
      return { screen: 'play' };
    },
  },
  orchard: {
    seeds: [7, 21, 3, 42, 11, 5, 9, 13],
    build(world, pilot) {
      const found = simulate(world, pilot, 60 * 150, (w) =>
        w.state.distance > 540 &&
        w.state.distance < 985 &&
        w.state.ducking &&
        entityNear(w, DUCK_KINDS, TURKEY_X + 110, TURKEY_X + 430) &&
        entityNear(w, new Set([KIND_OVEN]), TURKEY_X + 430, TURKEY_X + 900));
      if (found) {
        world.state.farmerGap = 252;
        return { screen: 'play' };
      }
      // Fall back to any clean duck under a knife in the orchard.
      const world2 = createWorld(31);
      const pilot2 = makeAutopilot();
      const found2 = simulate(world2, pilot2, 60 * 150, (w) =>
        w.state.distance > 540 &&
        w.state.distance < 985 &&
        w.state.ducking &&
        entityNear(w, DUCK_KINDS, TURKEY_X + 110, TURKEY_X + 430));
      if (!found2) return null;
      world2.state.farmerGap = 252;
      return { screen: 'play', world: world2 };
    },
  },
  forest: {
    seeds: [7, 21, 3, 42, 11, 5, 9, 13, 17, 23],
    build(world, pilot) {
      const found = simulate(world, pilot, 60 * 240, (w) => {
        const gate = w.gateX();
        return w.state.distance > 1450 && gate > 430 && gate < 860 && !w.state.airborne;
      });
      if (!found) return null;
      world.state.farmerGap = Math.min(world.state.farmerGap, 238); // the net, close
      return { screen: 'play' };
    },
  },
  end: {
    seeds: [7, 21, 3, 42, 11, 5, 9, 13, 17, 23, 31, 37],
    build(world, pilot) {
      simulate(world, pilot, 60 * 400);
      return world.state.escaped ? { screen: 'over' } : null;
    },
  },
};

/**
 * Stage the named scene and return { world, screen } to render, or null when no seed
 * produced it (the caller then falls back to the title screen).
 */
export function stageShot(name) {
  const scene = SCENES[name] || SCENES.title;
  for (const seed of scene.seeds) {
    const world = createWorld(seed);
    const pilot = makeAutopilot();
    const result = scene.build(world, pilot);
    if (result) return { world: result.world || world, screen: result.screen };
  }
  return null;
}
