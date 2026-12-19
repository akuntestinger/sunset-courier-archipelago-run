// Sunset Courier — Archipelago Run (Node 22, standard library only): an original
// medical-cargo flight game over a tropical archipelago at golden hour. The game
// itself is the game/ folder beside this file — static files a desktop browser
// loads offline (Canvas 2D art and WebAudio sound, all drawn and synthesised in
// code, no library and no network request). This program hands it in: it copies
// game/ and screenshots/ to /output and writes /output/dossier.json, the summary
// the judge reads, using the vendored make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: four screenshots of at most 256 KiB, game/ within its file
// and byte budgets, and the dossier text capped so the judge view stays small.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Sunset Courier: game, screenshots and dossier written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(`caps in force: index.html <= ${INDEX_HTML_MAX_BYTES} bytes, game paths <= ${GAME_PATH_MAX_BYTES} bytes, screenshots <= ${DOSSIER_MAX_IMAGES} of <= ${DOSSIER_MAX_BYTES} bytes`);
  process.exitCode = 1;
}
