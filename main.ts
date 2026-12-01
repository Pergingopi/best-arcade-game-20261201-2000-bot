// VOIDHARVEST — Neon Salvage Run: the hand-in program.
//
// Copies game/ and screenshots/ from this repository into the hand-in
// directory and writes dossier.json there with buildDossier from
// vendor/makefun-game.ts. Node 22 standard library only; no network, no
// secrets, no installs. Run it as:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// In the grader MAKEFUN_OUTPUT_DIR is unset and /output is used.

import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Where this repository lives (the directory holding this file).
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Where the hand-in goes: the environment's override, else /output.
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The dossier caps are the bounty's gate caps, so a local run refuses
// exactly what the scorer would refuse.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

const handInFolders = ['game', 'screenshots'] as const;

/** sha256 of some bytes, as lowercase hex. */
function sha256Hex(bytes: Buffer | Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Read a file's bytes, for the sha256 the summary prints. */
function readFileBytes(path: string): Buffer {
  return readFileSync(path);
}

/** How many entries (files + directories) a tree holds, for the summary. */
function countTree(root: string): { files: number; dirs: number; bytes: number } {
  let files = 0;
  let dirs = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        dirs += 1;
        walk(path);
      } else if (entry.isFile()) {
        files += 1;
        bytes += statSync(path).size;
      }
    }
  };
  walk(root);
  return { files, dirs, bytes };
}

/** Remove a previous hand-in's folders and dossier, leaving the directory. */
function clearOutput(dir: string): void {
  for (const name of [...handInFolders, 'dossier.json']) {
    const path = join(dir, name);
    if (existsSync(path)) rmSync(path, { recursive: true, force: true });
  }
}

/** Mirror one folder of the repository into the hand-in directory. */
function mirrorFolder(name: string, into: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in the repository`);
  cpSync(from, join(into, name), { recursive: true });
}

/** Clear the old hand-in, then mirror the repository's folders into it. */
function gatherHandInFiles(): void {
  clearOutput(outputDir);
  for (const name of handInFolders) mirrorFolder(name, outputDir);
}

/** The hand-in must be world-readable whatever the caller's umask is. */
function normaliseModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

/** Build the dossier from the handed-in copy and write it there.
//
// The dossier is built from the handed-in copy, never from the repo:
// what the scorer re-derives must match what we wrote, byte for byte.
 */
function writeDossierFromOutput(): string {
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return dossier;
}

/** The handed-in screenshots, sorted, hidden files skipped. */
function listScreenshots(): string[] {
  return readdirSync(join(outputDir, 'screenshots'))
    .filter((n) => !n.startsWith('.'))
    .sort();
}

/** The summary lines for one run: tree counts, shots, dossier + vendor digests. */
function collectSummaryLines(dossier: string): string[] {
  const gameStats = countTree(join(outputDir, 'game'));
  const shots = listScreenshots();
  return [
    `VOIDHARVEST hand-in written to ${outputDir}`,
    `game/: ${gameStats.files} files, ${gameStats.dirs} dirs, ${gameStats.bytes} bytes`,
    `screenshots/: ${shots.join(', ')}`,
    `dossier.json: ${dossier.length} bytes sha256 ${sha256Hex(dossier)}`,
    `vendor/makefun-game.ts sha256 ${sha256Hex(readFileBytes(join(repoRoot, 'vendor', 'makefun-game.ts')))}`,
  ];
}

/** Print the run summary to stdout. */
function printSummary(dossier: string): void {
  for (const line of collectSummaryLines(dossier)) console.log(line);
}

async function main(): Promise<void> {
  mkdirSync(outputDir, { recursive: true });
  gatherHandInFiles();
  const dossier = writeDossierFromOutput();
  normaliseModes(outputDir);
  printSummary(dossier);
}

main().catch((err: unknown) => {
  console.error(`main.ts: ${(err as Error).message}`);
  process.exit(1);
});
