// Lullock v2 — the bedtime puzzle that dims you to sleep.
// Hand-in entrypoint: copies the finished game and its screenshots into the
// output directory and writes dossier.json for the make.fun scorer.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Make every file and directory the entry wrote world-readable (files 0644,
 * directories 0755), walking down from `dir`. The output directory itself
 * is never chmodded — it belongs to the grader.
 */
function makeWorldReadable(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      chmodSync(path, 0o755);
      makeWorldReadable(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function main(): void {
  mkdirSync(outDir, { recursive: true });

  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });

  const shotsSrc = join(here, 'screenshots');
  if (existsSync(shotsSrc)) {
    mkdirSync(join(outDir, 'screenshots'), { recursive: true });
    cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });
  }

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`lullock: dossier refused: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  makeWorldReadable(outDir);
}

main();
