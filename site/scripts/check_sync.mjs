#!/usr/bin/env node
/**
 * Submodule & portal data drift detector for Coherence Lattice.
 *
 * Compares committed JSON snapshot SHAs in:
 *   - site/src/data/lean_foundation.json
 *   - site/src/data/ecosystem_sync.json
 *   - site/src/data/papers_discovered.json
 * against both:
 *   1. Live checked-out submodule HEADs (when present locally)
 *   2. Mother-repo pinned gitlinks (`git ls-tree HEAD <submodule>`)
 *
 * Exits 0 by default (warning-only for CI/local visibility).
 * Pass `--strict` to exit 1 whenever any tracked snapshot is out of sync.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITE_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(SITE_DIR, '..');
const DATA_DIR = path.join(SITE_DIR, 'src', 'data');

const strict = process.argv.includes('--strict');

function shortSha(sha) {
  if (!sha || sha === 'unknown') return '-';
  return String(sha).trim().slice(0, 9);
}

function shaMatches(a, b) {
  if (!a || !b || a === 'unknown' || b === 'unknown') return false;
  const sa = String(a).trim().toLowerCase();
  const sb = String(b).trim().toLowerCase();
  const n = Math.min(sa.length, sb.length, 9);
  return n >= 7 && sa.slice(0, n) === sb.slice(0, n);
}

function gitOutput(args, cwd = REPO_ROOT) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function getPinnedGitlinks() {
  const out = gitOutput(['ls-tree', 'HEAD']);
  const pins = new Map();
  if (!out) return pins;
  for (const line of out.split('\n')) {
    const m = line.match(/^160000\s+commit\s+([0-9a-f]{40})\t(.+)$/);
    if (m) {
      pins.set(m[2].trim(), m[1].trim());
    }
  }
  return pins;
}

function getLiveSubmoduleHead(subPath) {
  const absDir = path.join(REPO_ROOT, subPath);
  if (!fs.existsSync(path.join(absDir, '.git'))) return null;
  return gitOutput(['rev-parse', 'HEAD'], absDir);
}

function pad(str, width) {
  const s = String(str ?? '');
  return s.length >= width ? s : s + ' '.repeat(width - s.length);
}

const leanPath = path.join(DATA_DIR, 'lean_foundation.json');
const ecoPath = path.join(DATA_DIR, 'ecosystem_sync.json');
const papersPath = path.join(DATA_DIR, 'papers_discovered.json');

if (!fs.existsSync(leanPath) || !fs.existsSync(ecoPath) || !fs.existsSync(papersPath)) {
  console.error('[check:sync] Missing site/src/data snapshot (lean_foundation.json, ecosystem_sync.json, or papers_discovered.json) — run `make site-all`.');
  process.exit(strict ? 1 : 0);
}

const lean = JSON.parse(fs.readFileSync(leanPath, 'utf8'));
const eco = JSON.parse(fs.readFileSync(ecoPath, 'utf8'));
const papers = JSON.parse(fs.readFileSync(papersPath, 'utf8'));
const pins = getPinnedGitlinks();
if (strict && !pins.size) throw new Error('Cannot verify pins without mother-repository gitlinks');

const ecoBySubpath = new Map();
const ecoById = new Map();
for (const r of eco.repos || []) {
  ecoById.set(r.id, r);
  if (r.submodule_path) {
    ecoBySubpath.set(String(r.submodule_path).replace(/\/+$/, ''), r);
  }
}

const paperDrift = [];
const paperRows = papers.papers || [];
if (papers.count !== paperRows.length) {
  paperDrift.push(`count ${papers.count} != papers[] ${paperRows.length}`);
}
if (eco.papers_discovered_count !== paperRows.length) {
  paperDrift.push(`ecosystem_sync count ${eco.papers_discovered_count} != papers[] ${paperRows.length}`);
}
const discoveredByRepo = {};
for (const paper of paperRows) {
  discoveredByRepo[paper.repo_id] = (discoveredByRepo[paper.repo_id] || 0) + 1;
  const repo = ecoById.get(paper.repo_id);
  if (!repo) {
    paperDrift.push(`${paper.slug}: unknown repo ${paper.repo_id}`);
  } else if (repo.sha && !shaMatches(paper.revision, repo.sha)) {
    paperDrift.push(`${paper.slug}: revision ${shortSha(paper.revision)} != ${shortSha(repo.sha)}`);
  }
}
for (const [repoId, count] of Object.entries(discoveredByRepo)) {
  if ((eco.papers_by_repo || {})[repoId] !== count) {
    paperDrift.push(`${repoId}: discovered ${count} != ecosystem_sync ${(eco.papers_by_repo || {})[repoId] ?? 'missing'}`);
  }
}

const trackedSubmodules = [...new Set([...pins.keys()])].sort();
// Ensure foundation is first when present
trackedSubmodules.sort((a, b) => (a === 'foundation' ? -1 : b === 'foundation' ? 1 : a.localeCompare(b)));

const rows = [];
let driftCount = 0;

for (const subPath of trackedSubmodules) {
  const pinSha = pins.get(subPath) || null;
  const liveSha = getLiveSubmoduleHead(subPath);
  const ecoRepo = ecoBySubpath.get(subPath);
  const ecoSha = ecoRepo?.sha || null;
  const leanSha = subPath === 'foundation' ? (lean.meta?.sha || null) : null;
  const dataSha = leanSha || ecoSha;

  let status = 'IN SYNC';
  if (subPath === 'foundation' && leanSha && ecoSha && !shaMatches(leanSha, ecoSha)) {
    status = 'JSON MISMATCH (lean vs eco) -> run make site-all';
    driftCount++;
  } else if (!dataSha) {
    status = 'MISSING DATA SHA -> run make site-all';
    driftCount++;
  } else if (liveSha && !shaMatches(dataSha, liveSha)) {
    status = 'SUBMODULE AHEAD -> run make site-all';
    driftCount++;
  } else if (pinSha && !shaMatches(dataSha, pinSha)) {
    status = liveSha && shaMatches(dataSha, liveSha)
      ? 'DATA AHEAD OF PIN -> commit submodule pin with data'
      : 'DATA != PIN -> run make site-all or update pin';
    driftCount++;
  }

  rows.push({
    subPath,
    pin: shortSha(pinSha),
    live: liveSha ? shortSha(liveSha) : '(uninit)',
    data: shortSha(dataSha),
    status,
  });
}

console.log('\nCoherence Lattice — Submodule & Portal Data Sync Check');
console.log(`  Lean snapshot: ${lean.meta?.proven ?? '?'} proven / ${lean.meta?.node_count ?? '?'} nodes (${shortSha(lean.meta?.sha)}) | Synced: ${eco.synced_at || 'unknown'}`);
console.log('');

const cols = {
  subPath: Math.max(10, ...rows.map((r) => r.subPath.length)) + 2,
  pin: 11,
  live: 11,
  data: 11,
};

console.log(
  `  ${pad('SUBMODULE', cols.subPath)}${pad('PIN (HEAD)', cols.pin)}${pad('LIVE', cols.live)}${pad('DATA JSON', cols.data)}STATUS`
);
console.log(`  ${'-'.repeat(cols.subPath + cols.pin + cols.live + cols.data + 42)}`);

for (const r of rows) {
  console.log(
    `  ${pad(r.subPath, cols.subPath)}${pad(r.pin, cols.pin)}${pad(r.live, cols.live)}${pad(r.data, cols.data)}${r.status}`
  );
}
console.log('');
if (paperDrift.length === 0) {
  console.log(`✓ Paper metadata agrees (${paperRows.length} records, ${Object.keys(discoveredByRepo).length} source repos).`);
} else {
  console.log(`! ${paperDrift.length} paper metadata drift(s):`);
  for (const item of paperDrift) console.log(`  - ${item}`);
  driftCount += paperDrift.length;
}

if (driftCount === 0) {
  console.log('✓ All pinned submodules and site/src/data/*.json snapshots are IN SYNC.');
  process.exit(0);
}

console.log(
  `! ${driftCount} snapshot item(s) show sync drift (${strict ? 'strict mode: failing' : 'warning-only mode: exiting 0'}).`
);
process.exit(strict ? 1 : 0);
