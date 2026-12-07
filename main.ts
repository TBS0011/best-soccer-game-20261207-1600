// Harbor Cup hand-in program (Node 22, standard library only).
// Copies the offline game and its real browser screenshots into the output
// directory, then writes dossier.json with the kit's unchanged library.
// It never reaches the network and never touches any credential.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy a plain-file tree. Entries are sorted so the two grader runs see the
// same order; symlinks are refused rather than followed.
function copyDir(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of names) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else if (entry.isFile()) copyFileSync(src, dst);
    else throw new Error(`refusing non-file entry: ${src}`);
  }
}

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  copyDir(join(repoRoot, 'game'), join(outDir, 'game'));
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    copyDir(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  }

  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`Harbor Cup: game/, screenshots/ and dossier.json are in ${outDir}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Harbor Cup: no dossier written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
