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
 * In strict mode the snapshots are read from the committed `HEAD` blobs so a
 * prior `sync:auto` rewrite cannot mask a stale committed snapshot.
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
  if (!/^[0-9a-f]+$/.test(sa) || !/^[0-9a-f]+$/.test(sb)) return false;
  if (sa.length === 40 && sb.length === 40) return sa === sb;
  const n = Math.min(sa.length, sb.length);
  return n >= 7 && sa.slice(0, n) === sb.slice(0, n);
}

function sameCounts(actual, expected) {
  const keysA = Object.keys(actual || {}).sort();
  const keysB = Object.keys(expected || {}).sort();
  return keysA.length === keysB.length && keysA.every((key, i) => key === keysB[i] && actual[key] === expected[key]);
}

function readEditionRecords() {
  const dir = path.join(SITE_DIR, 'content', 'editions');
  const bySource = new Map();
  if (!fs.existsSync(dir)) return bySource;
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const file = path.join(dir, name, 'edition.json');
    if (!fs.existsSync(file)) continue;
    const edition = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (edition?.repo && typeof edition.subpath === 'string') {
      bySource.set(edition.repo + '/' + edition.subpath, edition);
    }
  }
  return bySource;
}

function gitOutput(args, cwd = REPO_ROOT) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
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

const snapshotMeta = [];
function readSnapshot(name) {
  const rel = `site/src/data/${name}`;
  const abs = path.join(SITE_DIR, 'src', 'data', name);
  if (strict) {
    const committed = gitOutput(['show', `HEAD:${rel}`]);
    if (committed !== null) {
      snapshotMeta.push(`${name}@HEAD`);
      return JSON.parse(committed);
    }
    console.error(`[check:sync] WARNING: HEAD blob unavailable for ${rel}; falling back to working tree.`);
  }
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing ${rel} — run \`make site-all\`.`);
  }
  snapshotMeta.push(`${name}@worktree`);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

let lean;
let eco;
let papers;
try {
  lean = readSnapshot('lean_foundation.json');
  eco = readSnapshot('ecosystem_sync.json');
  papers = readSnapshot('papers_discovered.json');
} catch (err) {
  console.error(`[check:sync] ${err.message}`);
  process.exit(strict ? 1 : 0);
}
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
const editionBySource = readEditionRecords();
const fullSha = /^[a-f0-9]{40}$/;

const paperDrift = [];
const paperRows = papers.papers || [];
if (papers.count !== paperRows.length) {
  paperDrift.push(`count ${papers.count} != papers[] ${paperRows.length}`);
}
if (eco.papers_discovered_count !== paperRows.length) {
  paperDrift.push(`ecosystem_sync count ${eco.papers_discovered_count} != papers[] ${paperRows.length}`);
}
const discoveredByRepo = {};
const seenEditionKeys = new Set();
for (const paper of paperRows) {
  discoveredByRepo[paper.repo_id] = (discoveredByRepo[paper.repo_id] || 0) + 1;
  if (!fullSha.test(String(paper.revision || ''))) {
    paperDrift.push(`${paper.slug}: invalid revision ${paper.revision ?? '(missing)'}`);
  }
  const urlRevision = /\/tree\/([0-9a-f]{40})(?:\/|$)/.exec(String(paper.github_url || ''))?.[1];
  if (urlRevision && urlRevision !== paper.revision) {
    paperDrift.push(`${paper.slug}: github_url revision ${shortSha(urlRevision)} != revision ${shortSha(paper.revision)}`);
  }

  let expectedSourceRevision = fullSha.test(String(paper.revision || '')) ? paper.revision : null;
  let pinSha = null;
  const repo = ecoById.get(paper.repo_id);
  if (!repo) {
    paperDrift.push(`${paper.slug}: unknown repo ${paper.repo_id}`);
  } else {
    const repoSha = repo.full_sha || repo.sha;
    if (repoSha && !shaMatches(paper.revision, repoSha)) {
      paperDrift.push(`${paper.slug}: revision ${shortSha(paper.revision)} != ${shortSha(repoSha)}`);
    }
    if (fullSha.test(String(repo.full_sha || ''))) expectedSourceRevision = repo.full_sha;
    const subPath = String(repo.submodule_path || paper.repo_id || '').replace(/\/+$/, '');
    pinSha = pins.get(subPath) || null;
    if (pinSha) {
      expectedSourceRevision = pinSha;
      if (!shaMatches(paper.revision, pinSha)) {
        paperDrift.push(`${paper.slug}: revision ${shortSha(paper.revision)} != pin ${shortSha(pinSha)}`);
      }
    }
  }
  if (paper.source_revision !== undefined) {
    if (!fullSha.test(String(paper.source_revision || ''))) {
      paperDrift.push(`${paper.slug}: invalid source_revision ${paper.source_revision ?? '(missing)'}`);
    } else if (expectedSourceRevision && paper.source_revision !== expectedSourceRevision) {
      paperDrift.push(`${paper.slug}: source_revision ${shortSha(paper.source_revision)} != expected source ${shortSha(expectedSourceRevision)}`);
    } else if (!expectedSourceRevision && paper.source_revision !== paper.revision) {
      paperDrift.push(`${paper.slug}: source_revision ${shortSha(paper.source_revision)} != revision ${shortSha(paper.revision)}`);
    }
  }

  const editionKey = `${paper.repo}/${paper.subpath || ''}`;
  const edition = editionBySource.get(editionKey);
  if (!edition) {
    paperDrift.push(`${paper.slug}: missing edition (${editionKey})`);
  } else {
    seenEditionKeys.add(editionKey);
    if (!fullSha.test(String(edition.revision || ''))) {
      paperDrift.push(`${paper.slug}: invalid edition revision ${edition.revision ?? '(missing)'}`);
    }
    if (edition.edition_revision !== undefined) {
      if (!fullSha.test(String(edition.edition_revision || ''))) {
        paperDrift.push(`${paper.slug}: invalid edition.edition_revision ${edition.edition_revision ?? '(missing)'}`);
      } else if (edition.edition_revision !== edition.revision) {
        paperDrift.push(`${paper.slug}: edition has conflicting revision/edition_revision`);
      }
    }
    if (paper.edition_revision !== undefined) {
      if (!fullSha.test(String(paper.edition_revision || ''))) {
        paperDrift.push(`${paper.slug}: invalid edition_revision ${paper.edition_revision ?? '(missing)'}`);
      } else if (paper.edition_revision !== edition.revision) {
        paperDrift.push(`${paper.slug}: edition_revision ${shortSha(paper.edition_revision)} != edition ${shortSha(edition.revision)}`);
      }
    }
    if (pinSha && fullSha.test(String(edition.revision || '')) && !shaMatches(edition.revision, pinSha)) {
      paperDrift.push(`${paper.slug}: edition revision ${shortSha(edition.revision)} != pinned source ${shortSha(pinSha)}`);
    }
    if (edition.source_revision !== undefined) {
      if (!fullSha.test(String(edition.source_revision || ''))) {
        paperDrift.push(`${paper.slug}: invalid edition.source_revision ${edition.source_revision ?? '(missing)'}`);
      } else if (expectedSourceRevision && edition.source_revision !== expectedSourceRevision) {
        paperDrift.push(`${paper.slug}: edition source_revision ${shortSha(edition.source_revision)} != expected source ${shortSha(expectedSourceRevision)}`);
      } else if (!expectedSourceRevision && edition.source_revision !== paper.revision) {
        paperDrift.push(`${paper.slug}: edition source_revision ${shortSha(edition.source_revision)} != paper ${shortSha(paper.revision)}`);
      }
    }
    if (edition.archive_revision !== undefined && !fullSha.test(String(edition.archive_revision || ''))) {
      paperDrift.push(`${paper.slug}: invalid edition.archive_revision ${edition.archive_revision ?? '(missing)'}`);
    }
    const archiveVersion = edition.archive?.version;
    if (typeof archiveVersion === 'string' && /^[0-9a-f]{7,40}$/i.test(archiveVersion.trim())) {
      if (!shaMatches(archiveVersion.trim(), edition.revision)) {
        paperDrift.push(`${paper.slug}: edition archive.version ${archiveVersion} != edition revision ${shortSha(edition.revision)}`);
      }
    }
  }
}
for (const key of editionBySource.keys()) {
  if (!seenEditionKeys.has(key)) paperDrift.push(`orphan edition without discovered paper: ${key}`);
}
if (!sameCounts(papers.by_repo, discoveredByRepo)) {
  paperDrift.push(`papers.by_repo mismatch (${JSON.stringify(papers.by_repo || {})} != ${JSON.stringify(discoveredByRepo)})`);
}
if (!sameCounts(eco.papers_by_repo, discoveredByRepo)) {
  paperDrift.push(`ecosystem_sync papers_by_repo mismatch (${JSON.stringify(eco.papers_by_repo || {})} != ${JSON.stringify(discoveredByRepo)})`);
}
for (const repo of eco.repos || []) {
  if (repo.paper_count !== undefined && repo.paper_count !== (discoveredByRepo[repo.id] || 0)) {
    paperDrift.push(`${repo.id}: repo paper_count ${repo.paper_count} != discovered ${discoveredByRepo[repo.id] || 0}`);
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
  const ecoSha = ecoRepo?.full_sha || ecoRepo?.sha || null;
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
console.log(`  Snapshot source: ${strict ? 'committed HEAD blobs' : 'working tree'} (${snapshotMeta.join(', ')})`);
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
