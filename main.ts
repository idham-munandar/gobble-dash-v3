// Gobble Dash — Golden Hour Getaway: the hand-in program for turkey-run-game-01.
//
// The game itself is the game/ folder beside this file: plain static files
// (game/index.html and its ES modules) that a desktop browser plays offline, with no
// library and no network request. This program hands it in: it first verifies the
// package the way the scorer will — 3 or 4 screenshots, none over 256 KiB, an
// index.html in place, the game within its file budget — then copies game/ and
// screenshots/ to the output directory and writes dossier.json there with the
// vendored make.fun library, so what the judge reads is built from exactly the
// files that were checked.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SHOT_MAX_BYTES = 262144;
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 50331648;

/** Count files and bytes under a directory, recursively. */
function measure(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = measure(path);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

/** Refuse a hand-in the scorer would refuse, naming the problem plainly. */
function verifyPackage() {
  const problems = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  const game = measure(gameDir);
  if (game.files > GAME_MAX_FILES) problems.push(`game/ holds ${game.files} files, over the ${GAME_MAX_FILES} cap`);
  if (game.bytes > GAME_MAX_BYTES) problems.push(`game/ is ${game.bytes} bytes, over the ${GAME_MAX_BYTES} cap`);

  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name) && !name.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images, needs 3 or 4`);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > SHOT_MAX_BYTES) problems.push(`screenshots/${name} is ${size} bytes, over the ${SHOT_MAX_BYTES} cap`);
  }
  if (problems.length > 0) throw new Error(`Gobble Dash hand-in refused:\n- ${problems.join('\n- ')}`);
  return { gameFiles: game.files, gameBytes: game.bytes, screenshots: shots.length };
}

const summary = verifyPackage();

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_MAX_BYTES },
  game_max_files: GAME_MAX_FILES,
  game_max_bytes: GAME_MAX_BYTES,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(
  `Gobble Dash handed in: ${summary.gameFiles} game files (${summary.gameBytes} bytes), ` +
    `${summary.screenshots} screenshots, dossier ${Buffer.byteLength(dossier)} bytes.`,
);
