// Sunward Allotment — make.fun hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ into /output
// (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with the vendored make.fun library, so the scorer can check the entry and
// the judge can read it. The program runs twice and must write the same
// bytes both times; everything here is deterministic.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's caps, from the bounty's gate: text is the only cap that
// shapes the dossier's bytes; the rest refuse an entry the scorer would
// refuse, so failing here is failing the same way, locally, first.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function isPngOrJpeg(bytes) {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const jpg = [0xff, 0xd8, 0xff];
  return png.every((b, i) => bytes[i] === b) || jpg.every((b, i) => bytes[i] === b);
}

function isShotName(name) {
  return /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name);
}

/** Walk a directory tree and return every entry as { rel, bytes, isDir }. */
function walkTree(root, rel = '') {
  const out = [];
  for (const entry of readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      out.push({ rel: path, bytes: 0, isDir: true });
      out.push(...walkTree(root, path));
    } else if (entry.isFile()) {
      out.push({ rel: path, bytes: entry.size, isDir: false });
    } else {
      out.push({ rel: path, bytes: 0, isDir: false, special: true });
    }
  }
  return out;
}

const fmt = (n) => n.toLocaleString('en-US');

/**
 * Every refusal buildDossier would raise, found by reading the same inputs
 * it reads: the game tree (counts, bytes, path lengths, index.html), the
 * screenshots (count, bytes, magic, names) and the dossier's own caps.
 * buildDossier stops at its first refusal; this lists all of them so one
 * local run shows everything to fix.
 */
function findRefusals(dir) {
  const problems = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing (a game is a directory of static files, its index.html at its root)');
  } else {
    const entries = walkTree(gameDir);
    const files = entries.filter((e) => !e.isDir);
    if (entries.length > CAPS.game_max_files) {
      problems.push(`dossier cap: game/ has ${fmt(entries.length)} files and directories (max ${fmt(CAPS.game_max_files)})`);
    }
    const total = files.reduce((s, f) => s + f.bytes, 0);
    if (total > CAPS.game_max_bytes) {
      problems.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(CAPS.game_max_bytes)})`);
    }
    for (const e of entries) {
      if (e.special) problems.push(`dossier: game/${e.rel} is a symbolic link or special file (game/ holds plain files and directories only)`);
      if (Buffer.byteLength(e.rel) > CAPS.game_path_max_bytes) {
        problems.push(`dossier cap: game/${e.rel} is a path of ${fmt(Buffer.byteLength(e.rel))} bytes (max ${fmt(CAPS.game_path_max_bytes)})`);
      }
    }
    const index = files.find((f) => f.rel === 'index.html');
    if (!index) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > CAPS.screenshots.max) {
      problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(CAPS.screenshots.max)}): ${shots.join(', ')}`);
    }
    for (const name of shots) {
      if (!isShotName(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = readFileSync(join(shotsDir, name));
      if (bytes.length > CAPS.screenshots.max_bytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes.length)} bytes (max ${fmt(CAPS.screenshots.max_bytes)})`);
      }
      if (!isPngOrJpeg(bytes)) problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (DOSSIER_MAX_IMAGES < CAPS.screenshots.max) problems.push('dossier: internal cap mismatch (screenshots.max)');
  if (DOSSIER_MAX_BYTES < 0) problems.push('dossier: internal cap mismatch');
  void GAME_PATH_MAX_BYTES;
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${fmt(dossier.length)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = findRefusals(outDir);
  if (problems.length === 0) {
    fail(`no dossier.json written: ${err.message}`);
  } else {
    fail(
      `no dossier.json written: buildDossier refuses this entry (${problems.length} reason${problems.length === 1 ? '' : 's'}):\n` +
      problems.map((p) => `  ${p}`).join('\n') +
      `\n(buildDossier stopped at the first it met: ${err.message})`,
    );
  }
}
