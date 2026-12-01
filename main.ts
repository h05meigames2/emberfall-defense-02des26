// EMBERFALL entrypoint: hand the game in to make.fun.
// Copies game/ and screenshots/ from this repository into /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts. Node 22, stdlib only.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function copyTreeIntoOutput(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source) || !statSync(source).isDirectory()) {
    throw new Error(`EMBERFALL main.ts: missing directory ${name}/ in the repository`);
  }
  const target = join(outputDir, name);
  cpSync(source, target, { recursive: true, dereference: true });
}

function listFilesRecursively(dir: string, base: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(dir, entry.name);
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listFilesRecursively(full, rel));
    else if (entry.isFile()) found.push(rel);
  }
  return found;
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  // Never remove/recreate/chmod the output dir itself (grader mounts it
  // read-only-owned); clear only the entries inside it.
  for (const entry of readdirSync(outputDir)) {
    rmSync(join(outputDir, entry), { recursive: true, force: true });
  }

  copyTreeIntoOutput('game');
  copyTreeIntoOutput('screenshots');

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  const gameFiles = listFilesRecursively(join(outputDir, 'game'), 'game');
  const shotFiles = listFilesRecursively(join(outputDir, 'screenshots'), 'screenshots');
  console.log(`EMBERFALL: wrote ${outputDir}`);
  console.log(`  game files: ${gameFiles.length} (${gameFiles.join(', ')})`);
  console.log(`  screenshots: ${shotFiles.length} (${shotFiles.join(', ')})`);
  console.log(`  dossier.json: ${dossier.length} bytes`);
}

main();
