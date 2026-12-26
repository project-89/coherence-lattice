#!/usr/bin/env node
/**
 * Graceful submodule data sync wrapper for Netlify / CI / local builds.
 * Runs `ingest_data.mjs --submodules-only` when the required public submodules
 * (`foundation`, `platonic-manifolds`) are present. Optional private standalone
 * sources (`coherence-compression`, `geometry-of-consciousness`) are not
 * required; ingest preserves their committed snapshot records when absent.
 * Otherwise exits 0 cleanly using committed `site/src/data/*.json` snapshots.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const INGEST_SCRIPT = path.join(__dirname, 'ingest_data.mjs');

const requiredSources = [
  ['foundation/generated/registry.yaml', path.join(REPO_ROOT, 'foundation', 'generated', 'registry.yaml')],
  ['platonic-manifolds/papers', path.join(REPO_ROOT, 'platonic-manifolds', 'papers')],
];
const optionalSources = [
  ['coherence-compression/papers', path.join(REPO_ROOT, 'coherence-compression', 'papers')],
  ['geometry-of-consciousness/GEOMETRY_OF_CONSCIOUSNESS.md', path.join(REPO_ROOT, 'geometry-of-consciousness', 'GEOMETRY_OF_CONSCIOUSNESS.md')],
];
const missingRequired = requiredSources.filter(([, file]) => !fs.existsSync(file)).map(([label]) => label);

if (missingRequired.length === 0) {
  console.log('[sync:auto] Public submodules detected (foundation + platonic-manifolds); syncing live data...');
  for (const [label, file] of optionalSources) {
    if (!fs.existsSync(file)) {
      console.log(`[sync:auto] Optional private source absent (${label}); preserving its committed snapshot records.`);
    }
  }
  execFileSync(process.execPath, [INGEST_SCRIPT, '--submodules-only'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
} else {
  console.log(`[sync:auto] Missing required public input(s): ${missingRequired.join(', ')}; using committed site/src/data/*.json snapshots.`);
}
