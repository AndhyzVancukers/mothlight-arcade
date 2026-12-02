// Mothlight's hand-in program (Node 22, standard library only): it copies
// this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the
// kit's starter does. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the scorer would refuse anyway (more than 4 shots or
// one over 256 KiB; game/ over 993 files, 48 MiB, or a path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Mothlight handed in: ${out}/game, ${out}/screenshots, ${out}/dossier.json`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap the entry breaks, one line each ----

function countTree(root: string): { entries: number; bytes: number; longPaths: string[]; missingIndex: boolean } {
  let entries = 0;
  let bytes = 0;
  const longPaths: string[] = [];
  let missingIndex = true;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > 1000) longPaths.push(path);
      entries++;
      const st = lstatSync(join(root, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html') missingIndex = false;
      }
    }
  }
  return { entries, bytes, longPaths, missingIndex };
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  try {
    const game = countTree(join(dir, 'game'));
    if (game.entries > (caps.game_max_files ?? 993)) {
      lines.push(`  dossier cap: game/ has ${game.entries} files and directories (max ${caps.game_max_files})`);
    }
    if (game.bytes > (caps.game_max_bytes ?? 50331648)) {
      lines.push(`  dossier cap: game/'s files come to ${game.bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (game.missingIndex) lines.push('  dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    for (const p of game.longPaths.slice(0, 5)) lines.push(`  dossier cap: game/${p} is a path over 1000 bytes`);
  } catch {
    lines.push('  dossier: game/ cannot be read');
  }
  try {
    const shots = readdirSync(join(dir, 'screenshots'), { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('  dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) lines.push(`  dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = lstatSync(join(dir, 'screenshots', name)).size;
      if (bytes > 262144) lines.push(`  dossier cap: screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  } catch {
    lines.push('  dossier: screenshots/ cannot be read');
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length === 1 ? '1 reason' : `${lines.length} reasons`}):`,
    ...lines,
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
