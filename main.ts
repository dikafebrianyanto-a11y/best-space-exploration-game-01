// Senja Antariksa — the entrypoint: hand the game in.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts, exactly as the bounty requires.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the writable directory.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/** Where the hand-in goes: the grader's /output, or MAKEFUN_OUTPUT_DIR. */
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** The repository root: the directory holding this file. */
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

/** The caps the bounty gives buildDossier (see the kit's RULES.txt). */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Replace one directory inside the output with a fresh copy from the repo.
 * Only the subdirectory itself is removed, never the output directory.
 */
function refreshDir(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) {
    throw new Error('missing in repository: ' + name + '/');
  }
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(OUTPUT_DIR, { recursive: true });
refreshDir('game');
refreshDir('screenshots');

const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
console.log('Senja Antariksa handed in: game/ + screenshots/ + dossier.json (' + dossier.length + ' bytes)');
