// config.js — every constant the game is tuned by: field size, run length, stage table,
// speeds, sizes and the autumn palette each stage paints with.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const GROUND_Y = 664; // the dirt path's top edge; feet stand here

export const RUN_METERS = 1500; // the forest gate stands this far from the farmhouse door
export const PIXELS_PER_METER = 46;

export const START_SPEED = 372; // px/s the world scrolls at the first step
export const TOP_SPEED = 660; // px/s late in stage 3
export const GRAVITY = 2400; // px/s^2 pulling a jump back down
export const JUMP_VELOCITY = 1000; // px/s of upward spring in the turkey's legs

export const TURKEY_X = 356; // the turkey's fixed screen x; the world runs past it
export const TURKEY_WIDTH = 104;
export const TURKEY_HEIGHT = 96;
export const TURKEY_DUCK_HEIGHT = 58;

export const FARMER_START_GAP = 330; // px behind the turkey when the chase begins
export const FARMER_MIN_GAP = 118; // closer than this and his net is on the turkey
export const FARMER_CATCH_GAP = 96; // at this gap the net lands: caught
export const FARMER_HIT_SURGE = 104; // px the farmer gains when the turkey stumbles
export const FARMER_CORN_LOSS = 34; // px the farmer falls back per golden corn
export const FEATHERS_START = 3;

// The three stages of the run, in distance order. `sky` is [top, horizon] gradient stops,
// `hill`/`tree` are silhouette colours for the far and mid layers, `ground` the path colour.
export const STAGES = [
  {
    id: 'farm',
    name: 'STAGE 1 · HARVEST FARM',
    until: 500,
    sky: ['#7ec8e3', '#f7c873', '#ffb36b'],
    sun: '#fff3b0',
    hill: '#c97e4e',
    tree: '#8a5a33',
    ground: '#9c6b3f',
    path: '#b98a56',
    grass: '#7fae4c',
  },
  {
    id: 'orchard',
    name: 'STAGE 2 · APPLE ORCHARD',
    until: 1000,
    sky: ['#6fb3d9', '#f2a65e', '#f08a4b'],
    sun: '#ffe9a3',
    hill: '#a85f3c',
    tree: '#6e4525',
    ground: '#8a5a34',
    path: '#a87a48',
    grass: '#6d9a41',
  },
  {
    id: 'forest',
    name: 'STAGE 3 · FOREST EDGE',
    until: 1501,
    sky: ['#5d8fc0', '#e8875a', '#d96f47'],
    sun: '#ffd98f',
    hill: '#7c4a30',
    tree: '#4c3420',
    ground: '#74482a',
    path: '#8f6238',
    grass: '#59823a',
  },
];

// Colours of the falling leaves that drift through every stage.
export const LEAF_COLORS = ['#e8873a', '#d95f43', '#f2b04a', '#b84a2e', '#f28c4b'];
