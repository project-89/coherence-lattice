#!/usr/bin/env node
/**
 * Graceful submodule data sync wrapper for Netlify / CI / local builds.
 * Runs `ingest_data.mjs --submodules-only` when the full set of paper sources
 * is present; otherwise exits 0 cleanly using committed `site/src/data/*.json` snapshots.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const REGISTRY_PATH = path.join(REPO_ROOT, 'foundation', 'generated', 'registry.yaml');
const INGEST_SCRIPT = path.join(__dirname, 'ingest_data.mjs');

const sources = [REGISTRY_PATH, ...['platonic-manifolds/papers', 'coherence-compression/papers',
  'geometry-of-consciousness/GEOMETRY_OF_CONSCIOUSNESS.md'].map(rel => path.join(REPO_ROOT, rel))];

if (sources.every(file => fs.existsSync(file))) {
  console.log('[sync:auto] Submodules detected (foundation/generated/registry.yaml); syncing live data...');
  execFileSync(process.execPath, [INGEST_SCRIPT, '--submodules-only'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
} else {
  console.log('[sync:auto] Incomplete or missing submodule checkout; using committed site/src/data/*.json snapshots.');
}
