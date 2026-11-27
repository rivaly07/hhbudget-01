// A working best-site-01 entry (Node 22, standard library only): the site is this directory's app/ folder, plain
// static files a browser opens at app/index.html (ES modules, CSS, no build step), its content held in its own files:
// nothing it runs, styles or shows loads over the network. The program hands it in: it copies app/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the summary the judge reads (your screenshots, the
// first load's files and bytes, and your source), with the vendored make.fun library. Leave vendor/makefun-frontend.ts
// as it is: the scorer requires dossier.json to be byte for byte what its own copy writes.
//
// A starting point, not a winner: a plain recipe collection, a list of recipes and a page for each. Build the site the
// brief asks for in app/ (its content, ease of use, a phone layout, its look), put 3 or 4 PNG or JPEG screenshots of
// it running in screenshots/ (the first by name is the cover; one may be a 390 x 844 phone view; shots.json says which
// views this starter's were taken of), and run it.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// ── Hearth & Ledger's own additions ────────────────────────────────────────────────────────────────
// A dry run has to leave the real output directory alone, so it is decided here, before the copy
// target is read: pointing MAKEFUN_OUTPUT_DIR at a throwaway directory under /tmp makes the run below
// byte-for-byte the graded run, and every number it reports is the number the graded run produces.
import { mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';

const dryRun = process.argv.slice(2).includes('--dry-run');
if (dryRun) process.env.MAKEFUN_OUTPUT_DIR = mkdtempSync(join(tmpdir(), 'makefun-dry-run-'));

const here = fileURLToPath(new URL('.', import.meta.url));

// A tree without app/index.html is not an entry. Fail loudly, on one line, before anything is copied,
// instead of leaving a half-written output directory behind for the scorer to grade.
if (!existsSync(join(here, 'app', 'index.html'))) {
  console.error(`main.ts: ${join(here, 'app', 'index.html')} is missing — this tree is not a site entry, nothing was copied`);
  process.exit(1);
}

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// ── Payload report ─────────────────────────────────────────────────────────────────────────────────
// What the scorer will actually read: how much of app/ and screenshots/ went in, and how big the
// dossier came out. A dry run and a real run print the same numbers, which is how the two are compared.
type Payload = { files: number; bytes: number };

function measureTree(dir: string): Payload {
  const payload: Payload = { files: 0, bytes: 0 };
  const walk = (path: string): void => {
    for (const item of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.isFile()) {
        payload.files += 1;
        payload.bytes += statSync(full).size;
      }
    }
  };
  if (existsSync(dir)) walk(dir);
  return payload;
}

const size = (bytes: number): string => `${bytes.toLocaleString('en-US')} B (${(bytes / 1024).toFixed(1)} KiB)`;
const app = measureTree(join(out, 'app'));
const shots = measureTree(join(out, 'screenshots'));
const dossierBytes = statSync(join(out, 'dossier.json')).size;

console.log(`${dryRun ? 'dry run, copied' : 'copied'} to ${out}`);
console.log(`  app/         ${String(app.files).padStart(3)} files  ${size(app.bytes)}`);
console.log(`  screenshots/ ${String(shots.files).padStart(3)} files  ${size(shots.bytes)}`);
console.log(`  dossier.json       ${size(dossierBytes)}`);
if (dryRun) console.log(`  dry run left the real output directory untouched; the copy is in ${out}`);
