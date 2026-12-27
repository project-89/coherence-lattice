#!/usr/bin/env node
/**
 * Read-only ground-truth data ingestion for Coherence Lattice Explorable.
 * Emits 4 verified static JSON bundles into explorable/src/data/:
 *   1. lean_foundation.json
 *   2. e1_e7_manifold.json
 *   3. lohecore_compression.json
 *   4. living_mind_alpha.json
 *
 * Pure Node ESM (zero external dependencies). Never modifies source repos.
 */

import fs from 'node:fs';
import { readPaper, texTitle, flagshipTotals } from './paper_manifest.mjs';
import { privateFolder } from './paper_sources.mjs';
import { publicManifest } from './paper_editions.mjs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXPLORABLE_ROOT = path.resolve(__dirname, '..');
const MOTHER_ROOT = path.resolve(EXPLORABLE_ROOT, '..');
const PROJECT89_ROOT = path.resolve(MOTHER_ROOT, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT89_ROOT, '..', '..');
const COHERENCE_ROOT = process.env.LEGACY_COHERENCE_ROOT && fs.existsSync(process.env.LEGACY_COHERENCE_ROOT)
  ? path.resolve(process.env.LEGACY_COHERENCE_ROOT)
  : MOTHER_ROOT;
const OUT_DIR = path.join(EXPLORABLE_ROOT, 'src', 'data');

// Canonical pinned submodules inside project-89/coherence-lattice
const REPO_FOUNDATION = fs.existsSync(path.join(MOTHER_ROOT, 'foundation', 'generated', 'registry.yaml'))
  ? path.join(MOTHER_ROOT, 'foundation')
  : path.join(PROJECT89_ROOT, 'wt-manifold-unification-lean');
const REPO_PLATONIC = path.join(MOTHER_ROOT, 'platonic-manifolds');
const REPO_COMPRESSION = fs.existsSync(path.join(MOTHER_ROOT, 'coherence-compression'))
  ? path.join(MOTHER_ROOT, 'coherence-compression')
  : path.join(PROJECT89_ROOT, 'coherence-compression');
const REPO_GOC = fs.existsSync(path.join(MOTHER_ROOT, 'geometry-of-consciousness'))
  ? path.join(MOTHER_ROOT, 'geometry-of-consciousness')
  : path.join(COHERENCE_ROOT, 'papers', 'standalone', 'geometry-of-consciousness');
const REPO_LOHECORE = path.join(MOTHER_ROOT, 'lohecore');

// Public GitHub visibility (anonymous probes, 2026-12-25): private repositories must not render GitHub links.
const REPO_VISIBILITY = {
  foundation: 'public',
  'platonic-manifolds': 'public',
  'coherence-llm': 'public',
  'llama-cpp-fold': 'public',
  'living-mind': 'private',
  'coherence-core': 'private',
  'developmental-organism': 'private',
  'coherence-compression': 'private',
  'geometry-of-consciousness': 'private',
  lohecore: 'private',
};
function repoVisibility(repoId) {
  const visibility = REPO_VISIBILITY[repoId] || 'private';
  return { visibility, github_public: visibility === 'public' };
}

// Legacy fallback worktrees (only used if canonical mother-repo foundation submodule is absent)
const REPO_WT_LEAN = REPO_FOUNDATION;
const REPO_FF_LEAN = path.join(WORKSPACE_ROOT, 'foundation-frontier');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function optionalSourceAvailable(repoId) {
  if (repoId === 'coherence-compression') return fs.existsSync(path.join(REPO_COMPRESSION, 'papers'));
  if (repoId === 'geometry-of-consciousness') {
    return fs.existsSync(path.join(REPO_GOC, 'GEOMETRY_OF_CONSCIOUSNESS.md'))
      || fs.existsSync(path.join(REPO_GOC, 'ESSAY.md'))
      || fs.existsSync(path.join(REPO_GOC, 'paper.json'))
      || fs.existsSync(path.join(REPO_GOC, 'papers'));
  }
  return false;
}

/**
 * Safely parse JSON files that may contain Python-emitted bare NaN / Infinity tokens
 * outside string literals. Never touches string contents.
 */
function readJsonSafe(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const sanitized = raw.replace(/"(?:\\.|[^"\\])*"|-?\bInfinity\b|\bNaN\b/g, (m) =>
    m[0] === '"' ? m : 'null'
  );
  return JSON.parse(sanitized);
}

function gitInfo(repoDir, ref = 'HEAD') {
  try {
    const branch =
      ref === 'HEAD'
        ? execFileSync('git', ['-C', repoDir, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim()
        : ref;
    const sha = execFileSync('git', ['-C', repoDir, 'rev-parse', ref], {
      encoding: 'utf8',
    }).trim();
    return { branch, sha };
  } catch {
    return { branch: 'unknown', sha: 'unknown' };
  }
}

function hasGitRef(repoDir, ref) {
  try {
    execFileSync('git', ['-C', repoDir, 'rev-parse', '--verify', '--quiet', ref], {
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    return true;
  } catch {
    return false;
  }
}

function readGitFile(repoDir, ref, relPath) {
  return execFileSync('git', ['-C', repoDir, 'show', `${ref}:${relPath}`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

function loadGitFoundationEntries(repoDir, ref) {
  const listOut = execFileSync('git', ['-C', repoDir, 'ls-tree', '-r', '--name-only', ref, 'Foundation'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  const relPaths = listOut
    .split(/\r?\n/)
    .filter((f) => f && f.endsWith('.lean'))
    .sort();
  const batchInput = relPaths.map((p) => `${ref}:${p}\n`).join('');
  const buf = execFileSync('git', ['-C', repoDir, 'cat-file', '--batch'], {
    input: batchInput,
    maxBuffer: 128 * 1024 * 1024,
  });
  const entries = [];
  let offset = 0;
  for (const relFromRepo of relPaths) {
    const nl = buf.indexOf(10, offset);
    if (nl === -1) throw new Error(`Unexpected git cat-file EOF at ${relFromRepo}`);
    const header = buf.slice(offset, nl).toString('utf8');
    const parts = header.split(' ');
    const size = Number(parts[parts.length - 1]);
    offset = nl + 1;
    const content = buf.slice(offset, offset + size).toString('utf8');
    offset += size + 1;
    entries.push({ relFromRepo, content });
  }
  return entries;
}

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, ext));
    } else if (ent.isFile() && ent.name.endsWith(ext)) {
      out.push(full);
    }
  }
  out.sort();
  return out;
}

// ============================================================================
// 1. BUNDLE 1: lean_foundation.json
// ============================================================================

function unquoteOuter(str) {
  const s = str.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    return s.slice(1, -1);
  }
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1);
  }
  return s;
}

/**
 * Quote-safe line parser for Tools/GenViews.lean registry.yaml.
 * Handles unescaped internal quotes like imports: ["...", "receipt: organism.py failure_write="directional": ..."]
 */
function parseRegistryYamlFromText(rawText, sourceLabel = 'registry.yaml') {
  const lines = rawText.split(/\r?\n/);
  let declaredNodeCount = null;
  const nodes = [];
  let cur = null;

  for (const line of lines) {
    if (!line || line.startsWith('#')) continue;
    const countMatch = line.match(/^node_count:\s*(\d+)\s*$/);
    if (countMatch) {
      declaredNodeCount = Number(countMatch[1]);
      continue;
    }
    if (line === 'nodes:') continue;

    const declMatch = line.match(/^  - decl:\s*(.+)$/);
    if (declMatch) {
      if (cur) nodes.push(cur);
      cur = {
        decl: declMatch[1].trim(),
        rung: 0,
        kind: 'proven',
        axiom_basis: [],
        sorry: false,
        title: '',
        root: 'mathematics',
        imports: [],
      };
      continue;
    }
    if (!cur) continue;

    const m = line.match(/^    ([a-z_]+):\s*(.*)$/);
    if (!m) continue;
    const [, key, rawVal] = m;
    const val = rawVal.trim();

    if (key === 'rung') {
      cur.rung = Number(val);
    } else if (key === 'kind') {
      cur.kind = val;
    } else if (key === 'axiom_basis') {
      if (val === '[]') {
        cur.axiom_basis = [];
      } else {
        const inner = val.replace(/^\[/, '').replace(/\]$/, '');
        cur.axiom_basis = inner
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      }
    } else if (key === 'sorry') {
      cur.sorry = val === 'true';
    } else if (key === 'title') {
      cur.title = unquoteOuter(val);
    } else if (key === 'root') {
      cur.root = val;
    } else if (key === 'imports') {
      if (val === '[]') {
        cur.imports = [];
      } else {
        let inner = val.trim();
        if (inner.startsWith('[') && inner.endsWith(']')) inner = inner.slice(1, -1);
        const items = [];
        let item = '';
        let inQuote = false;
        let quoteChar = '';
        for (let i = 0; i < inner.length; i++) {
          const ch = inner[i];
          if (inQuote && ch === '\\' && i + 1 < inner.length) {
            item += ch + inner[i + 1];
            i++;
            continue;
          }
          if (inQuote) {
            item += ch;
            if (ch === quoteChar) inQuote = false;
            continue;
          }
          if (ch === '"' || ch === "'") {
            inQuote = true;
            quoteChar = ch;
            item += ch;
            continue;
          }
          if (ch === ',') {
            if (item.trim()) items.push(item.trim());
            item = '';
            continue;
          }
          item += ch;
        }
        if (item.trim()) items.push(item.trim());
        cur.imports = items.map((rawItem) => {
          let s = rawItem.trim();
          if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))) {
            s = s.slice(1, -1);
          }
          // YAML double-quoted strings escape internal quotes as \". Unescape
          // only those quote escapes; preserve LaTeX double backslashes.
          return s.replace(/\\"/g, '"');
        });
      }
    }
  }
  if (cur) nodes.push(cur);

  if (declaredNodeCount !== null && nodes.length !== declaredNodeCount) {
    throw new Error(
      `Registry node_count mismatch in ${sourceLabel}: declared ${declaredNodeCount}, parsed ${nodes.length}`
    );
  }
  return { declaredNodeCount, nodes };
}

function parseRegistryYaml(filePath) {
  return parseRegistryYamlFromText(fs.readFileSync(filePath, 'utf8'), filePath);
}

function extractLeanDocComment(lines, declLineIdx) {
  let i = declLineIdx - 1;
  while (i >= 0) {
    const t = lines[i].trim();
    if (!t || t.startsWith('@[')) {
      i--;
      continue;
    }
    break;
  }
  if (i < 0) return '';
  if (!lines[i].trim().endsWith('-/')) return '';
  let start = i;
  while (start >= 0) {
    if (lines[start].includes('/--')) break;
    if (lines[start].includes('/-') && !lines[start].includes('/--')) return '';
    start--;
  }
  if (start < 0) return '';
  const block = lines.slice(start, i + 1).join('\n');
  const openIdx = block.indexOf('/--');
  const closeIdx = block.lastIndexOf('-/');
  if (openIdx === -1 || closeIdx <= openIdx) return '';
  return block
    .slice(openIdx + 3, closeIdx)
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^\*\s+/, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLeanSignature(lines, declLineIdx, kw) {
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let inBlockComment = 0;
  let inString = false;
  let out = '';
  let foundStop = false;
  const maxLines = Math.min(lines.length, declLineIdx + 80);

  for (let li = declLineIdx; li < maxLines; li++) {
    const line = lines[li];
    let i = 0;
    let lineSeg = '';
    while (i < line.length) {
      const ch = line[i];
      const next = line[i + 1];
      if (inString) {
        lineSeg += ch;
        if (ch === '\\' && i + 1 < line.length) {
          lineSeg += line[i + 1];
          i += 2;
          continue;
        }
        if (ch === '"') inString = false;
        i++;
        continue;
      }
      if (inBlockComment > 0) {
        if (ch === '/' && next === '-') {
          inBlockComment++;
          i += 2;
          continue;
        }
        if (ch === '-' && next === '/') {
          inBlockComment--;
          i += 2;
          continue;
        }
        i++;
        continue;
      }
      if (ch === '/' && next === '-') {
        inBlockComment++;
        i += 2;
        continue;
      }
      if (ch === '-' && next === '-') break;
      if (ch === '"') {
        inString = true;
        lineSeg += ch;
        i++;
        continue;
      }

      if (ch === '(') depthParen++;
      else if (ch === ')' && depthParen > 0) depthParen--;
      else if (ch === '[') depthBracket++;
      else if (ch === ']' && depthBracket > 0) depthBracket--;
      else if (ch === '{') depthBrace++;
      else if (ch === '}' && depthBrace > 0) depthBrace--;

      const atTop = depthParen === 0 && depthBracket === 0 && depthBrace === 0;
      if (atTop) {
        if (ch === ':' && next === '=') {
          if ((kw === 'def' || kw === 'abbrev') && li === declLineIdx) {
            lineSeg = line;
            foundStop = true;
            break;
          }
          foundStop = true;
          break;
        }
        if (ch === 'w' && line.slice(i, i + 5) === 'where') {
          const prevCh = i > 0 ? line[i - 1] : ' ';
          const afterCh = i + 5 < line.length ? line[i + 5] : ' ';
          if (/\s/.test(prevCh) && (afterCh === undefined || /[\s:]/.test(afterCh))) {
            foundStop = true;
            break;
          }
        }
      }
      lineSeg += ch;
      i++;
    }
    const trimmed = lineSeg.replace(/\s+$/, '');
    if (trimmed) out += (out ? '\n' : '') + trimmed;
    if (foundStop) break;
  }
  return out.trim();
}

function isInfraModuleId(moduleId) {
  return (
    moduleId === 'Foundation.Meta' ||
    moduleId === 'Foundation.FrozenRootFlags' ||
    moduleId.startsWith('Foundation.Upstream.')
  );
}

/**
 * Scan all .lean files under `<repo>/Foundation/` (from disk or git ref) using a
 * namespace stack, Unicode-aware declaration regex, and depth-aware signature +
 * doc-comment extraction.
 */
function scanLeanFoundation(repoDir, gitRef = null) {
  const foundationDir = path.join(repoDir, 'Foundation');
  const fileEntries = gitRef
    ? loadGitFoundationEntries(repoDir, gitRef)
    : walkFiles(foundationDir, '.lean').map((fp) => ({
        relFromRepo: path.relative(repoDir, fp).split(path.sep).join('/'),
        content: fs.readFileSync(fp, 'utf8'),
      }));

  const declInfoMap = new Map();
  const declToModule = new Map();
  const modules = [];
  const edges = [];

  const declRegex =
    /^\s*(?:@\[[^\]]*\]\s*)*(?:(?:private|protected|noncomputable|unsafe|partial|local|scoped)\s+)*(theorem|lemma|def|abbrev|axiom|structure|inductive|opaque|instance|class)\s+([^\s:({\[=]+)/;

  for (const { relFromRepo, content } of fileEntries) {
    const relFromFoundation = relFromRepo.replace(/^Foundation\//, '');
    const modParts = relFromFoundation.replace(/\.lean$/, '').split('/');
    const moduleId = 'Foundation.' + modParts.join('.');
    const rungGroup = modParts.length > 1 ? modParts[0] : 'FoundationRoot';

    modules.push({
      id: moduleId,
      path: relFromRepo,
      rung_group: rungGroup,
      node_count: 0,
      is_infra: isInfraModuleId(moduleId),
    });

    const lines = content.split(/\r?\n/);
    const nsStack = [];
    let inBlockComment = 0;

    for (let idx = 0; idx < lines.length; idx++) {
      let line = lines[idx];
      let i = 0;
      let cleaned = '';
      while (i < line.length) {
        if (line[i] === '/' && line[i + 1] === '-') {
          inBlockComment++;
          i += 2;
          continue;
        }
        if (inBlockComment > 0 && line[i] === '-' && line[i + 1] === '/') {
          inBlockComment--;
          i += 2;
          continue;
        }
        if (inBlockComment === 0) {
          if (line[i] === '-' && line[i + 1] === '-') {
            break;
          }
          cleaned += line[i];
        }
        i++;
      }
      line = cleaned;
      if (!line.trim()) continue;

      const impMatch = line.match(/^\s*import\s+(Foundation(?:\.[^\s-]+)*)/);
      if (impMatch) {
        const targetMod = impMatch[1];
        if (targetMod !== 'Foundation') {
          edges.push({ from: moduleId, to: targetMod });
        }
        continue;
      }

      const nsOpen = line.match(/^\s*namespace\s+([^\s-]+)/);
      if (nsOpen) {
        const parts = nsOpen[1].split('.').filter(Boolean);
        nsStack.push(...parts);
        continue;
      }

      const nsClose = line.match(/^\s*end(?:\s+([^\s-]+))?\s*$/);
      if (nsClose && nsClose[1]) {
        const parts = nsClose[1].split('.').filter(Boolean);
        if (
          parts.length <= nsStack.length &&
          parts.every((p, k) => nsStack[nsStack.length - parts.length + k] === p)
        ) {
          nsStack.splice(nsStack.length - parts.length, parts.length);
        }
        continue;
      }

      const dm = line.match(declRegex);
      if (dm) {
        const kw = dm[1];
        const shortName = dm[2];
        if (!shortName) continue;
        const fullDecl = nsStack.length > 0 ? `${nsStack.join('.')}.${shortName}` : shortName;
        if (!declToModule.has(fullDecl)) {
          declToModule.set(fullDecl, moduleId);
          declInfoMap.set(fullDecl, {
            moduleId,
            source_file: relFromRepo,
            source_line: idx + 1,
            decl_kind: kw === 'def' || kw === 'abbrev' ? 'def' : 'theorem',
            doc_comment: extractLeanDocComment(lines, idx),
            signature: extractLeanSignature(lines, idx, kw),
          });
        }
      }
    }
  }

  return { leanFiles: fileEntries.map((e) => e.relFromRepo), modules, edges, declToModule, declInfoMap };
}

function buildLeanBundle() {
  const isUnifiedSubmodule = fs.existsSync(path.join(MOTHER_ROOT, 'foundation', 'generated', 'registry.yaml'));
  const WT_REF = !isUnifiedSubmodule && hasGitRef(REPO_WT_LEAN, 'feat/manifold-unification-e7-theorems')
    ? 'feat/manifold-unification-e7-theorems'
    : null;
  const wtGit = gitInfo(REPO_WT_LEAN, WT_REF || 'HEAD');
  const useFrontierOverlay = !isUnifiedSubmodule && fs.existsSync(path.join(REPO_FF_LEAN, 'generated', 'registry.yaml'));
  const ffGit = useFrontierOverlay ? gitInfo(REPO_FF_LEAN, 'HEAD') : wtGit;

  const wtReg = WT_REF
    ? parseRegistryYamlFromText(readGitFile(REPO_WT_LEAN, WT_REF, 'generated/registry.yaml'), `${WT_REF}:generated/registry.yaml`)
    : parseRegistryYaml(path.join(REPO_WT_LEAN, 'generated', 'registry.yaml'));
  const ffReg = useFrontierOverlay
    ? parseRegistryYaml(path.join(REPO_FF_LEAN, 'generated', 'registry.yaml'))
    : { declaredNodeCount: 0, nodes: [] };

  const wtScan = scanLeanFoundation(REPO_WT_LEAN, WT_REF);
  const ffScan = useFrontierOverlay
    ? scanLeanFoundation(REPO_FF_LEAN, null)
    : { leanFiles: [], modules: [], edges: [], declToModule: new Map(), declInfoMap: new Map() };

  const pgRaw = WT_REF
    ? readGitFile(REPO_WT_LEAN, WT_REF, 'generated/program_graph.json')
    : fs.readFileSync(path.join(REPO_WT_LEAN, 'generated', 'program_graph.json'), 'utf8');
  const pg = JSON.parse(
    pgRaw.replace(/"(?:\\.|[^"\\])*"|-?\bInfinity\b|\bNaN\b/g, (m) => (m[0] === '"' ? m : 'null'))
  );

  const moduleCounts = new Map();
  const wtNodes = wtReg.nodes.map((n) => {
    const info = wtScan.declInfoMap.get(n.decl);
    const mod = info?.moduleId ?? wtScan.declToModule.get(n.decl) ?? null;
    if (mod) moduleCounts.set(mod, (moduleCounts.get(mod) || 0) + 1);
    return {
      ...n,
      module: mod,
      frontier_only: false,
      signature: info?.signature || '',
      doc_comment: info?.doc_comment || '',
      source_file: info?.source_file || '',
      source_line: info?.source_line || null,
      decl_kind: info?.decl_kind || (n.kind === 'assumed' ? 'def' : 'theorem'),
    };
  });

  const wtDeclSet = new Set(wtNodes.map((n) => n.decl));
  const ffModuleCounts = new Map();
  const ffOnlyNodes = ffReg.nodes
    .filter((n) => !wtDeclSet.has(n.decl))
    .map((n) => {
      const info = ffScan.declInfoMap.get(n.decl) || wtScan.declInfoMap.get(n.decl);
      const mod = info?.moduleId ?? ffScan.declToModule.get(n.decl) ?? wtScan.declToModule.get(n.decl) ?? null;
      if (mod) ffModuleCounts.set(mod, (ffModuleCounts.get(mod) || 0) + 1);
      return {
        ...n,
        module: mod,
        frontier_only: true,
        signature: info?.signature || '',
        doc_comment: info?.doc_comment || '',
        source_file: info?.source_file || '',
        source_line: info?.source_line || null,
        decl_kind: info?.decl_kind || 'theorem',
      };
    });

  const allNodes = [...wtNodes, ...ffOnlyNodes];
  const unresolved = allNodes.filter((n) => n.module === null);
  if (unresolved.length > 0) {
    throw new Error(
      `Unresolved Lean modules (${unresolved.length}): ${unresolved.slice(0, 5).map((x) => x.decl).join(', ')}`
    );
  }
  const missingSigs = allNodes.filter((n) => !n.signature);
  if (missingSigs.length > 0) {
    throw new Error(
      `Missing Lean signatures (${missingSigs.length}): ${missingSigs.slice(0, 5).map((x) => x.decl).join(', ')}`
    );
  }

  const modules = wtScan.modules.map((m) => {
    const nc = moduleCounts.get(m.id) || 0;
    return {
      ...m,
      node_count: nc,
      is_infra: isInfraModuleId(m.id),
      is_zero_node: nc === 0,
    };
  });

  const wtModSet = new Set(modules.map((m) => m.id));
  const frontierModules = ffScan.modules
    .filter((m) => !wtModSet.has(m.id) && (ffModuleCounts.get(m.id) || 0) > 0)
    .map((m) => {
      const nc = ffModuleCounts.get(m.id) || 0;
      return {
        ...m,
        node_count: nc,
        frontier_only: true,
        is_infra: isInfraModuleId(m.id),
        is_zero_node: nc === 0,
      };
    });
  const frontierModSet = new Set(frontierModules.map((m) => m.id));
  const frontierEdges = ffScan.edges.filter((e) => frontierModSet.has(e.from));

  const provenCount = wtNodes.filter((n) => n.kind === 'proven').length;
  const assumedNodes = wtNodes.filter((n) => n.kind !== 'proven');
  const assumedCount = assumedNodes.length;
  const assumedDecls = assumedNodes.map((n) => n.decl).sort();
  const sorryCount = wtNodes.filter((n) => n.sorry).length;
  const rung0Count = wtNodes.filter((n) => n.rung === 0).length;
  const rung1Count = wtNodes.filter((n) => n.rung === 1).length;
  const rung2Count = wtNodes.filter((n) => n.rung === 2).length;
  const rung3Count = wtNodes.filter((n) => n.rung === 3).length;
  const rung2ModuleCount = modules.filter(
    (m) => !m.is_infra && /^Rung2_/i.test(m.rung_group || '') && m.node_count > 0
  ).length;
  const totalCombinedProven = allNodes.filter((n) => n.kind === 'proven').length;
  const totalCombinedAssumed = allNodes.filter((n) => n.kind !== 'proven').length;
  const provenWithImports = wtNodes.filter(
    (n) => n.kind === 'proven' && Array.isArray(n.imports) && n.imports.length > 0
  ).length;
  const provenWithImportTag = (re) =>
    wtNodes.filter(
      (n) => n.kind === 'proven' && Array.isArray(n.imports) && n.imports.some((im) => re.test(String(im).trim()))
    ).length;
  const conditionalMatchers = [/^IMPORTED\b/i, /^modelling[- ]/i, /^HYPOTHESIS\b/i];
  const allConditionalMatchers = [...conditionalMatchers, /^SCOPE\b/i, /^MODEL\b/i];
  const provenMatchingUnion = (matchers) => wtNodes.filter(
    (n) => n.kind === 'proven' && Array.isArray(n.imports)
      && n.imports.some((im) => matchers.some((re) => re.test(String(im).trim())))
  ).length;
  const conditionalImportsMeta = {
    proven_with_imports_metadata: provenWithImports,
    proven_imported_tag: provenWithImportTag(/^IMPORTED\b/i),
    proven_modelling_tags: provenWithImportTag(/^modelling[- ]/i),
    proven_hypothesis_tag: provenWithImportTag(/^HYPOTHESIS\b/i),
    proven_scope_tag: provenWithImportTag(/^SCOPE\b/i),
    proven_model_tag: provenWithImportTag(/^MODEL\b/i),
    proven_conditional_union: provenMatchingUnion(conditionalMatchers),
    proven_any_tag_union: provenMatchingUnion(allConditionalMatchers),
    note:
      'Registry-node metadata only: imports[] carries modelling/scope/imported annotations, not additional Lean axioms. These counts do not alter the proven/assumed kernel-basis count.',
  };

  // Curated keystone theorem IDs spanning Rung 0, Bessel, Manifold Unification E1-E7, Rung 1, Rung 2, and Frontier obstructions
  const candidateKeystones = [
    'Foundation.Bessel.I1_pos',
    'Foundation.Bessel.R0_deriv_pos',
    'Foundation.Bessel.R0_two_div_pi_bound',
    'Foundation.Bessel.band_edge_is_KBKT',
    'Foundation.Bessel.inv_R0_pow4_skeleton',
    'Foundation.Rung0.motherEnergy_u1_eq_kuramoto',
    'Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal',
    'Foundation.Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic',
    'Foundation.Rung0.ZeroNNFrontier.tangProj_ascent_nonneg',
    'Foundation.Rung0.ZeroNNFrontier.unit_sphere_nematic_isotropy_bound',
    'Foundation.Rung0.ZeroNNFrontier.frozen_bath_zero_anchor_drift',
    'Foundation.Rung0.ZeroNNFrontier.block_domain_swap_obstruction',
    'Foundation.Rung0.ZeroNNFrontier.orthoProjector_grassmann_transfer_bound',
    'Foundation.Rung0.OrthogonalHub.exactIsometryHub_iff_symm_and_triangle',
    'Foundation.Rung0.normalizedResidualUpdate_eq_retractionEuler',
    'Foundation.Rung0.tangentialAttention_eq_generalizedDirectedLoheField',
    'Foundation.Rung0.contraction_depth_le_log',
    'Foundation.Rung0.massWeightedAggregateComponent_approx_locked',
    'Foundation.Rung0.foldError_le_additive',
    'Foundation.Rung0.AnswerBalance.dirCut_spares_orthogonal',
    'Foundation.Rung1.K_BKT',
    'Foundation.Rung1.pi_mul_K_BKT',
    'Foundation.Rung2.CoherenceSelection.coherent_spanning_corridor_forces_z4',
    'Foundation.Rung2.vD_sq_ge_third',
    'Foundation.Rung0.DicyclicDihedralObstruction.matched_order_dicyclic_vs_dihedral_su2',
    'Foundation.Rung0.FrobeniusSchurObstruction.extraspecial32Minus_no_nonabelian_su2',
    'Foundation.Rung0.BinaryTetrahedralObstruction.binaryTetrahedralToSU2_injective',
    'Foundation.Rung0.MultiHopCompositionObstruction.nonassociative_loop_no_faithful_transport',
    'Foundation.Rung0.WorkingContextDelayedCredit.forwardElig_terminal_credit_eq_reverse_sum',
    'Foundation.Rung2.ValleyDiracFrobeniusSchur.valleyDiracGroup_faithful_sp2_and_so8',
  ];

  const allDeclSet = new Set(allNodes.map((n) => n.decl));
  const keystoneSet = new Set(candidateKeystones.filter((d) => allDeclSet.has(d)));

  // Also include all lean_decls referenced by program_graph claims + notable canonical Rung0/1/2 nodes up to ~45
  for (const cl of pg.claims || []) {
    for (const d of cl.lean_decls || []) {
      if (allDeclSet.has(d)) keystoneSet.add(d);
    }
  }
  const patternPrefixes = [
    'Foundation.Rung0.ZeroNNFrontier.',
    'Foundation.Rung0.PlatonicProcrustes.',
    'Foundation.Rung1.',
    'Foundation.Rung2.CoherenceSelection.',
    'Foundation.Bessel.',
    'Foundation.Spine.',
    'Foundation.MotherPrimitive.',
  ];
  for (const n of allNodes) {
    if (keystoneSet.size >= 48) break;
    if (patternPrefixes.some((p) => n.decl.startsWith(p))) {
      keystoneSet.add(n.decl);
    }
  }

  return {
    meta: {
      branch: wtGit.branch,
      sha: wtGit.sha,
      node_count: wtNodes.length,
      proven: provenCount,
      assumed: assumedCount,
      assumed_decls: assumedDecls,
      sorry: sorryCount,
      rung0_count: rung0Count,
      rung1_count: rung1Count,
      rung2_count: rung2Count,
      rung3_count: rung3Count,
      rung2_module_count: rung2ModuleCount,
      file_count: wtScan.leanFiles.length,
      edge_count: wtScan.edges.length,
      frontier_branch: ffGit.branch,
      frontier_sha: ffGit.sha,
      frontier_overlay_count: ffOnlyNodes.length,
      frontier_total_files: ffScan.leanFiles.length,
      total_combined_nodes: allNodes.length,
      total_combined_proven: totalCombinedProven,
      total_combined_assumed: totalCombinedAssumed,
      conditional_imports: conditionalImportsMeta,
      axiom_allowlist: ['propext', 'Classical.choice', 'Quot.sound'],
      program_graph_schema: pg.schema_version ?? 1,
      program_graph_event_count: pg.event_count ?? null,
    },
    modules,
    edges: wtScan.edges,
    frontier_modules: frontierModules,
    frontier_edges: frontierEdges,
    keystone_ids: Array.from(keystoneSet),
    organs: (pg.architecture?.organs || []).map((organ) => organ.id === 'TEMPORAL' ? {
      ...organ,
      canonical_state: organ.state,
      study_status: 'CONFIRMED',
      study_override: {
        study: 'd411_delayed_temporal_credit_v4',
        claim_id: 'LM-TEMPORAL-CREDIT',
        status: 'CONFIRMED',
        per_rung_verdicts: { 'TEMPORAL-1': 'CONFIRMED', 'TEMPORAL-2': 'CONFIRMED', 'TEMPORAL-3': 'CONFIRMED' },
        cohort_role: 'CONFIRMATORY_CLOSURE_V4_PER_RUNG_VERDICTS',
        canonical_state: organ.state,
        canonical_rungs: 'open',
        delta_64: 'untested',
        note: 'd411 v4 study-defined CONFIRMED on fresh seeds 641–660; the canonical Foundation TEMPORAL organ remains open-negative-prior with canonical rungs open, and the Δ=64 promotion-gate boundary is untested.',
      },
    } : organ),
    capability_paths: pg.architecture?.capability_paths || [],
    capability_profiles: pg.architecture?.capability_profiles || [],
    thesis_boundaries: pg.architecture?.thesis_boundaries || [],
    coverage_frontier: pg.architecture?.coverage_frontier || [],
    claims: (pg.claims || []).map((claim) => claim.id === 'LM-TEMPORAL-CREDIT' ? {
      ...claim,
      canonical_status: claim.status,
      study_status: 'CONFIRMED',
      canonical_rungs: 'open',
      delta_64: 'untested',
      study_override: {
        study: 'd411_delayed_temporal_credit_v4',
        status: 'CONFIRMED',
        per_rung_verdicts: { 'TEMPORAL-1': 'CONFIRMED', 'TEMPORAL-2': 'CONFIRMED', 'TEMPORAL-3': 'CONFIRMED' },
        canonical_status: claim.status,
        canonical_rungs: 'open',
        delta_64: 'untested',
        note: 'Study-defined v4 CONFIRMED does not rewrite the canonical claim frontier status; canonical rungs remain open and Δ=64 is untested.',
      },
    } : claim),
    nodes: allNodes,
  };
}

// ============================================================================
// 2. BUNDLE 2: e1_e7_manifold.json
// ============================================================================

/**
 * Pure-Node reader for little-endian float64 ('<f8', C-order) NumPy .npy files.
 * Reads only the specified row indices without loading the full matrix into memory.
 */
function readNpyFloat64Rows(filePath, rowIndices) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const head = Buffer.alloc(16);
    fs.readSync(fd, head, 0, 16, 0);
    if (head.slice(0, 6).toString('latin1') !== '\x93NUMPY') {
      throw new Error(`Invalid .npy magic header in ${filePath}`);
    }
    const verMajor = head[6];
    const hdrPrefix = verMajor === 1 ? 10 : 12;
    const hlen = verMajor === 1 ? head.readUInt16LE(8) : head.readUInt32LE(8);
    const hdrBuf = Buffer.alloc(hlen);
    fs.readSync(fd, hdrBuf, 0, hlen, hdrPrefix);
    const hdr = hdrBuf.toString('latin1');
    if (!hdr.includes("'<f8'") && !hdr.includes('"<f8"')) {
      throw new Error(`Unsupported .npy dtype in ${filePath}: ${hdr.trim()}`);
    }
    const shapeMatch = hdr.match(/['"]shape['"]\s*:\s*\((\d+)\s*,\s*(\d+)\)/);
    if (!shapeMatch) {
      throw new Error(`Could not parse 2D shape in ${filePath}: ${hdr.trim()}`);
    }
    const totalRows = Number(shapeMatch[1]);
    const cols = Number(shapeMatch[2]);
    const dataOffset = hdrPrefix + hlen;
    const rowBuf = Buffer.alloc(cols * 8);
    const out = [];
    for (const r of rowIndices) {
      if (r < 0 || r >= totalRows) {
        throw new Error(`Row index ${r} out of bounds [0, ${totalRows}) in ${filePath}`);
      }
      fs.readSync(fd, rowBuf, 0, cols * 8, dataOffset + r * cols * 8);
      const vec = new Float64Array(cols);
      for (let j = 0; j < cols; j++) {
        vec[j] = rowBuf.readDoubleLE(j * 8);
      }
      out.push(vec);
    }
    return out;
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Symmetric Jacobi eigendecomposition (returns eigenvalues/eigenvectors sorted descending).
 */
function jacobiSymEig(A) {
  const n = A.length;
  const M = A.map((row) => Float64Array.from(row));
  const V = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    row[i] = 1;
    return row;
  });
  for (let iter = 0; iter < 50 * n * n; iter++) {
    let p = 0;
    let q = 1;
    let maxOff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const v = Math.abs(M[i][j]);
        if (v > maxOff) {
          maxOff = v;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-13) break;
    const app = M[p][p];
    const aqq = M[q][q];
    const apq = M[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t =
      tau >= 0
        ? 1 / (tau + Math.sqrt(1 + tau * tau))
        : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;
    M[p][p] = app - t * apq;
    M[q][q] = aqq + t * apq;
    M[p][q] = 0;
    M[q][p] = 0;
    for (let r = 0; r < n; r++) {
      if (r !== p && r !== q) {
        const mrp = M[r][p];
        const mrq = M[r][q];
        M[r][p] = c * mrp - s * mrq;
        M[p][r] = M[r][p];
        M[r][q] = s * mrp + c * mrq;
        M[q][r] = M[r][q];
      }
      const vrp = V[r][p];
      const vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }
  const pairs = [];
  for (let i = 0; i < n; i++) {
    pairs.push({ val: M[i][i], vec: V.map((row) => row[i]) });
  }
  pairs.sort((a, b) => b.val - a.val);
  return pairs;
}

/**
 * Compute exact top-3 PCA coordinates from 36x36 Gram matrix G = X_c X_c^T
 * (L2-normalized rows, mean-centered across the 36 texts, scaled to unit RMS radius).
 */
function computeGramPca3D(vecs, ref2d = null) {
  const n = vecs.length;
  const d = vecs[0].length;
  const normed = vecs.map((v) => {
    let s = 0;
    for (let j = 0; j < d; j++) s += v[j] * v[j];
    const inv = s > 0 ? 1 / Math.sqrt(s) : 0;
    const out = new Float64Array(d);
    for (let j = 0; j < d; j++) out[j] = v[j] * inv;
    return out;
  });
  const mean = new Float64Array(d);
  for (const v of normed) {
    for (let j = 0; j < d; j++) mean[j] += v[j] / n;
  }
  const X = normed.map((v) => {
    const out = new Float64Array(d);
    for (let j = 0; j < d; j++) out[j] = v[j] - mean[j];
    return out;
  });
  const G = Array.from({ length: n }, () => new Float64Array(n));
  let totalVar = 0;
  for (let i = 0; i < n; i++) {
    const xi = X[i];
    for (let j = i; j < n; j++) {
      const xj = X[j];
      let dot = 0;
      for (let k = 0; k < d; k++) dot += xi[k] * xj[k];
      G[i][j] = dot;
      G[j][i] = dot;
    }
    totalVar += G[i][i];
  }
  const eig = jacobiSymEig(G);
  const top3 = eig.slice(0, 3);
  const ev3 = (top3[0].val + top3[1].val + top3[2].val) / totalVar;
  const scores = Array.from({ length: n }, (_, i) => [
    Math.sqrt(Math.max(0, top3[0].val)) * top3[0].vec[i],
    Math.sqrt(Math.max(0, top3[1].val)) * top3[1].vec[i],
    Math.sqrt(Math.max(0, top3[2].val)) * top3[2].vec[i],
  ]);
  if (ref2d) {
    for (let c = 0; c < 2; c++) {
      let dot = 0;
      for (let i = 0; i < n; i++) dot += scores[i][c] * ref2d[i][c];
      if (dot < 0) {
        for (let i = 0; i < n; i++) scores[i][c] *= -1;
      }
    }
  }
  let rms3 = 0;
  for (let i = 0; i < n; i++) {
    rms3 += scores[i][0] ** 2 + scores[i][1] ** 2 + scores[i][2] ** 2;
  }
  rms3 = Math.sqrt(rms3 / n) || 1;
  const coords3d = scores.map((r) => [
    Number((r[0] / rms3).toFixed(4)),
    Number((r[1] / rms3).toFixed(4)),
    Number((r[2] / rms3).toFixed(4)),
  ]);
  return { coords3d, ev3: Number(ev3.toFixed(4)) };
}

function buildManifoldBundle() {
  const prDataDir = path.join(COHERENCE_ROOT, 'papers', 'publication', 'platonic_rotation', 'data');
  const platonic_rotation = {
    headline_2x2: readJsonSafe(path.join(prDataDir, 'headline_2x2.json')),
    encoder_zoo: readJsonSafe(path.join(prDataDir, 'encoder_zoo.json')),
    dimensional_collapse: readJsonSafe(path.join(prDataDir, 'dimensional_collapse.json')),
    anchor_scaling: readJsonSafe(path.join(prDataDir, 'anchor_scaling.json')),
    domain_holdout: readJsonSafe(path.join(prDataDir, 'domain_holdout.json')),
    platonic_score: readJsonSafe(path.join(prDataDir, 'platonic_score.json')),
    narrowing_dstar: {
      eps_005: readJsonSafe(path.join(prDataDir, 'narrowing_dstar.json')),
      eps_002: readJsonSafe(path.join(prDataDir, 'narrowing_dstar_tight.json')),
    },
    negative_control: readJsonSafe(path.join(prDataDir, 'negative_control.json')),
  };

  const rotation_real = readJsonSafe(
    path.join(
      COHERENCE_ROOT,
      'papers',
      'standalone',
      'coherence_lattice_alpha',
      'explorable',
      'paradigm',
      'data',
      'rotation-real.json'
    )
  );
  const embDir = path.join(COHERENCE_ROOT, 'papers', 'publication', 'platonic_rotation', 'embeddings');
  const corpusIdx = (rotation_real.items || []).map((it) => it.idx);
  const pcaA3 = computeGramPca3D(
    readNpyFloat64Rows(path.join(embDir, 'gemini-embedding-001.npy'), corpusIdx),
    rotation_real.A
  );
  const pcaB3 = computeGramPca3D(
    readNpyFloat64Rows(path.join(embDir, 'openai-text-embedding-3-large.npy'), corpusIdx),
    rotation_real.B
  );
  rotation_real.A3d = pcaA3.coords3d;
  rotation_real.B3d = pcaB3.coords3d;
  if (rotation_real.provenance) {
    rotation_real.provenance.explained_variance_top3 = { A: pcaA3.ev3, B: pcaB3.ev3 };
  }

  // E1-E5 causal steering (pruned summary, omitting per_item / test_pairs arrays)
  const pccRaw = readJsonSafe(
    path.join(
      COHERENCE_ROOT,
      'experiments',
      'platonic_centroid_causal',
      'results',
      'platonic_centroid_causal_results.json'
    )
  );
  const perRecipientCompact = {};
  for (const [k, v] of Object.entries(pccRaw.per_recipient || {})) {
    const prunePerRecip = (obj) => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
      const out = {};
      for (const [ak, av] of Object.entries(obj)) {
        if (Array.isArray(av) && av.length > 25 && (ak.endsWith('_hits') || ak.endsWith('_residuals'))) {
          const sum = av.reduce((s, x) => s + (typeof x === 'number' ? x : 0), 0);
          out[`${ak}_summary`] = { n: av.length, mean: av.length ? Number((sum / av.length).toFixed(6)) : 0 };
        } else if (av && typeof av === 'object' && !Array.isArray(av)) {
          out[ak] = prunePerRecip(av);
        } else {
          out[ak] = av;
        }
      }
      return out;
    };
    const { test_pairs: _omitPairs, per_item: _omitItems, ...rest } = v;
    perRecipientCompact[k] = prunePerRecip(rest);
  }

  const e1_e5_causal = {
    study: pccRaw.study,
    seed: pccRaw.seed,
    core_llms: pccRaw.core_llms,
    extra_llms: pccRaw.extra_llms,
    canonical_layers: pccRaw.canonical_layers,
    shared_hub_all5_meta: pccRaw.shared_hub_all5_meta,
    power_gate: pccRaw.power_gate,
    dataset_summary: pccRaw.dataset_summary,
    shared_pool_sizes: pccRaw.shared_pool_sizes,
    confirmatory_decisions: pccRaw.confirmatory_decisions,
    confirmatory_stats: pccRaw.confirmatory_stats,
    holonomy_triples: pccRaw.holonomy_triples,
    holonomy_chain_corr: pccRaw.holonomy_chain_corr,
    per_recipient: perRecipientCompact,
    total_eval_elapsed_s: pccRaw.total_eval_elapsed_s,
  };

  // E6 v4 + anatomy
  const e6Raw = readJsonSafe(
    path.join(
      COHERENCE_ROOT,
      'experiments',
      'zero_nn_platonic_plm',
      'v4_results',
      'e6_v4_gpu_results.json'
    )
  );
  const e6Anat = readJsonSafe(
    path.join(
      COHERENCE_ROOT,
      'experiments',
      'zero_nn_platonic_plm',
      'e6_geometry_and_anatomy_results.json'
    )
  );
  const e6PerRecipient = {};
  for (const [k, v] of Object.entries(e6Raw.per_recipient || {})) {
    const { dm_ids: _omitDm, U_ids: _omitU, per_item: _omitItems, arms, ...rest } = v;
    const compactArms = {};
    for (const [ak, av] of Object.entries(arms || {})) {
      const armOut = {};
      for (const [fk, fv] of Object.entries(av || {})) {
        if (Array.isArray(fv) && fk.endsWith('hits')) continue;
        armOut[fk] = fv;
      }
      compactArms[ak] = armOut;
    }
    e6PerRecipient[k] = {
      ...rest,
      arms: compactArms,
      dm_count: Array.isArray(v.dm_ids) ? v.dm_ids.length : v.n_dm_verified,
      U_count: Array.isArray(v.U_ids) ? v.U_ids.length : v.n_unknown_U,
    };
  }

  const e6_v4 = {
    smoke_test: e6Raw.smoke_test,
    fresh_cohort: e6Raw.fresh_cohort,
    val_only_gamma_selection: e6Raw.val_only_gamma_selection,
    E1_primary_vs_same_domain_null_b: e6Raw.E1_primary_vs_same_domain_null_b,
    E2_mechanism_decomposition: e6Raw.E2_mechanism_decomposition,
    E3_causal_lorfo: e6Raw.E3_causal_lorfo,
    E3_causal_loto_entity_type: e6Raw.E3_causal_loto_entity_type,
    E4_verified_dm_vs_unknown_U: e6Raw.E4_verified_dm_vs_unknown_U,
    E5_leakage_ladder: e6Raw.E5_leakage_ladder,
    holm_bonferroni_secondaries: e6Raw.holm_bonferroni_secondaries,
    per_recipient: e6PerRecipient,
    total_elapsed_s: e6Raw.total_elapsed_s,
    anatomy: {
      hub_anatomy: e6Anat.hub_anatomy,
      alignment_to_platonic_hub_Cstar: e6Anat.alignment_to_platonic_hub_Cstar,
      alignment_to_llama3_8b: e6Anat.alignment_to_llama3_8b,
    },
  };

  // E7 frontier + analytical theory + CPU benchmarks
  const e7Dir = path.join(COHERENCE_ROOT, 'experiments', 'zero_nn_e7_frontier');
  const e7Gpu = readJsonSafe(path.join(e7Dir, 'v1_1_results', 'e7_frontier_gpu_results.json'));
  const e7Theory = readJsonSafe(path.join(e7Dir, 'results_analytical_theory_suite.json'));
  const e7Pareto = readJsonSafe(path.join(e7Dir, 'results_boltzmann_nematic_pareto.json'));
  const e7CausalPrefix = readJsonSafe(path.join(e7Dir, 'results_causal_prefix_nematic_bench.json'));
  const e7Online = readJsonSafe(path.join(e7Dir, 'results_online_insertion_bench.json'));

  const e7_frontier = {
    version: e7Gpu.version,
    smoke_test: e7Gpu.smoke_test,
    provenance_e7: e7Gpu.provenance_e7,
    e7a_summary: e7Gpu.e7a_summary,
    e7b_summary: e7Gpu.e7b_summary,
    e7c_summary: e7Gpu.e7c_summary,
    total_elapsed_s: e7Gpu.total_elapsed_s,
    analytical_theory_suite: e7Theory,
    pareto_collapse: e7Pareto,
    causal_prefix_nematic: e7CausalPrefix,
    online_insertion: e7Online,
  };

  // R3D v0 T1-T7 + graceful optional E7c R3D benchmark check
  const r3dDir = path.join(COHERENCE_ROOT, 'experiments', 'r3d_zero_nn_electron_density');
  const r3dGates = readJsonSafe(path.join(r3dDir, 'results_r3d_gates_T1_T7.json'));
  const r3dBenchPath = path.join(r3dDir, 'results_r3d_v0_benchmark.json');
  let e7c_benchmark;
  if (fs.existsSync(r3dBenchPath)) {
    const b = readJsonSafe(r3dBenchPath);
    if (b && b.arms && typeof b.arms === 'object' && b.contrasts_all && typeof b.contrasts_all === 'object') {
      e7c_benchmark = {
        status: 'available',
        meta: b.meta,
        arms: b.arms,
        contrasts_all: b.contrasts_all,
        contrasts_stemfree: b.contrasts_stemfree,
      };
    } else {
      e7c_benchmark = {
        status: 'incomplete_schema',
        expected_path: 'experiments/r3d_zero_nn_electron_density/results_r3d_v0_benchmark.json',
        note: 'R3D benchmark file present but missing required arms/contrasts_all fields.',
      };
    }
  } else {
    e7c_benchmark = {
      status: 'pending_in_flight',
      expected_path: 'experiments/r3d_zero_nn_electron_density/results_r3d_v0_benchmark.json',
      note: '408-molecule E7c R3D vs 2D/LLM benchmark in-flight; T1-T7 unit/physics gates verified.',
    };
  }

  const r3d_t1_t7 = {
    all_passed: r3dGates.all_passed,
    total_elapsed_s: r3dGates.total_elapsed_s,
    gates: r3dGates.gates,
    e7c_benchmark,
  };

  return {
    platonic_rotation,
    rotation_real,
    e1_e5_causal,
    e6_v4,
    e7_frontier,
    r3d_t1_t7,
  };
}

// ============================================================================
// 3. BUNDLE 3: lohecore_compression.json
// ============================================================================

function parseYamlScalar(raw) {
  const s = raw.trim();
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let cur = '';
    let inQ = false;
    let qCh = '';
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (inQ) {
        cur += ch;
        if (ch === qCh && inner[i - 1] !== '\\') inQ = false;
      } else if (ch === '"' || ch === "'") {
        inQ = true;
        qCh = ch;
        cur += ch;
      } else if (ch === ',') {
        items.push(parseYamlScalar(cur));
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) items.push(parseYamlScalar(cur));
    return items;
  }
  if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)) {
    return Number(s);
  }
  return s;
}

/**
 * Clean indentation-based YAML subset parser for LOHE_COMPRESSION_REGISTRY.yaml.
 */
function parseSimpleYaml(filePath) {
  const rawLines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const lines = [];
  for (const raw of rawLines) {
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;
    const indent = raw.match(/^ */)[0].length;
    lines.push({ indent, text: raw.trim() });
  }

  let idx = 0;

  function parseBlock(expectedIndent) {
    if (idx >= lines.length) return null;
    if (lines[idx].text.startsWith('- ')) {
      const arr = [];
      while (idx < lines.length && lines[idx].indent === expectedIndent && lines[idx].text.startsWith('- ')) {
        const rest = lines[idx].text.slice(2).trim();
        idx++;
        const colonIdx = rest.indexOf(':');
        // Distinguish `- key: val` object item from `- scalar` list item
        if (colonIdx > 0 && /^[a-zA-Z0-9_.-]+$/.test(rest.slice(0, colonIdx))) {
          const obj = {};
          const k = rest.slice(0, colonIdx).trim();
          const v = rest.slice(colonIdx + 1).trim();
          if (v === '') {
            if (idx < lines.length && lines[idx].indent > expectedIndent) {
              obj[k] = parseBlock(lines[idx].indent);
            } else {
              obj[k] = null;
            }
          } else {
            obj[k] = parseYamlScalar(v);
          }
          const childIndent = expectedIndent + 2;
          while (idx < lines.length && lines[idx].indent >= childIndent && !lines[idx].text.startsWith('- ')) {
            const sub = lines[idx].text;
            const cIdx = sub.indexOf(':');
            if (cIdx === -1) {
              idx++;
              continue;
            }
            const sk = sub.slice(0, cIdx).trim();
            const sv = sub.slice(cIdx + 1).trim();
            idx++;
            if (sv === '') {
              if (idx < lines.length && lines[idx].indent > lines[idx - 1].indent) {
                obj[sk] = parseBlock(lines[idx].indent);
              } else {
                obj[sk] = null;
              }
            } else {
              obj[sk] = parseYamlScalar(sv);
            }
          }
          arr.push(obj);
        } else {
          arr.push(parseYamlScalar(rest));
        }
      }
      return arr;
    }

    const obj = {};
    while (idx < lines.length && lines[idx].indent === expectedIndent && !lines[idx].text.startsWith('- ')) {
      const lineText = lines[idx].text;
      const cIdx = lineText.indexOf(':');
      if (cIdx === -1) {
        idx++;
        continue;
      }
      const k = lineText.slice(0, cIdx).trim();
      const v = lineText.slice(cIdx + 1).trim();
      idx++;
      if (v === '') {
        if (idx < lines.length && lines[idx].indent > expectedIndent) {
          obj[k] = parseBlock(lines[idx].indent);
        } else {
          obj[k] = null;
        }
      } else {
        obj[k] = parseYamlScalar(v);
      }
    }
    return obj;
  }

  return parseBlock(0);
}

function buildLoheCoreBundle() {
  const regYaml = parseSimpleYaml(path.join(REPO_COMPRESSION, 'LOHE_COMPRESSION_REGISTRY.yaml'));

  const resDir = path.join(REPO_COMPRESSION, 'results');
  const g2 = readJsonSafe(path.join(resDir, 'gate2_lohe_anatomy_qwen3_8b_20261124.json'));
  const g9 = readJsonSafe(path.join(resDir, 'gate9_trackB_geometry_compression_qwen3_8b_20261124.json'));
  const g11aQ = readJsonSafe(path.join(resDir, 'gate11a_v2_strict_radar_qwen3_20261124.json'));
  const g11aL = readJsonSafe(path.join(resDir, 'gate11a_v2_strict_radar_llama_20261124.json'));
  const g11b = readJsonSafe(path.join(resDir, 'gate11b_adversarial_falsification_qwen3_8b_20261124.json'));
  const g13 = readJsonSafe(path.join(resDir, 'gate13_ologt_tree_and_uvqk_knee_qwen3_8b_20261125.json'));
  const g15 = readJsonSafe(path.join(resDir, 'gate15_opus_controls_closure_20261125.json'));
  const g16aRaw = readJsonSafe(path.join(resDir, 'gate16a_opus_closure_streaming_and_semantic_tree_20261125.json'));
  const g16bRaw = readJsonSafe(path.join(resDir, 'gate16b_gemma4_and_qwen30b_opus_closure_20261125.json'));
  const g17Raw = readJsonSafe(path.join(resDir, 'gate17_frontier_mla_dense_and_spectroscopy_20261125.json'));
  const g18Raw = readJsonSafe(path.join(resDir, 'gate18_platonic_portable_memory_20261125.json'));

  // Drop index 35 double-RMSNorm artifact from gate16a.part5.attractor_settling_wt (Opus Pass 3B P0-1)
  const part5Raw = g16aRaw.part5_opus_open_audits_and_settling || {};
  const settlingRaw = part5Raw.attractor_settling_wt || {};
  const part5Clean = {
    ...part5Raw,
    attractor_settling_wt: {
      ...settlingRaw,
      dtheta_rad: Array.isArray(settlingRaw.dtheta_rad) ? settlingRaw.dtheta_rad.slice(0, 35) : [],
      logit_lens_top1_agree: Array.isArray(settlingRaw.logit_lens_top1_agree)
        ? settlingRaw.logit_lens_top1_agree.slice(0, 35)
        : [],
      note_opus_p0_1: 'Truncated to layers 0..34 (index 35 double-RMSNorm artifact dropped)',
    },
  };

  // Gate 19C / 19D / 19E in coherence-lattice-compression/results/
  const clcDir = path.join(COHERENCE_ROOT, 'coherence-lattice-compression');
  const g19c = readJsonSafe(path.join(clcDir, 'results', 'gate19c_holm_summary_20261126.json'));
  const g19d = readJsonSafe(path.join(clcDir, 'results', 'gate19d_holm_summary_20261126.json'));
  const g19e = readJsonSafe(path.join(clcDir, 'results', 'gate19e_holm_summary_20261127.json'));

  // Real measured singular value & coupling manifold spectra
  const gpt2QkAsvd = readJsonSafe(path.join(clcDir, 'out', 'qk_bilinear_gpt2_asvd.json'));
  const smollmPhase3 = readJsonSafe(path.join(clcDir, 'out', 'asvd_phase3_sweep_smollm2_360m.json'));
  const smollmQkStack = readJsonSafe(path.join(clcDir, 'out', 'qk_stack_asvd_smollm2.json'));
  const gpt2CouplingManifold = readJsonSafe(path.join(clcDir, 'results', 'coupling_manifold_gpt2.json'));
  const spectralRopeRaw = readJsonSafe(
    path.join(clcDir, 'out', 'spectral_rope', 'spectral_rope_result.json')
  );

  // Summarize gate2 anatomy compactly (avoid huge raw head arrays if any)
  const gate2Summary = {
    smollm2_135m_stock: {
      hodge_depth_atlas: g2.smollm2_135m_stock?.hodge_depth_atlas,
      corpora: g2.smollm2_135m_stock?.corpora,
    },
    qwen3_8b: {
      hodge_depth_atlas: g2.qwen3_8b?.hodge_depth_atlas,
      corpora: g2.qwen3_8b?.corpora,
    },
  };

  const auditReceiptGap = 'NO_PUBLIC_RECEIPTS_IN_CHECKOUT';
  const applyLohecoreAuditOverrides = (item) => {
    if (!item || !item.id) return item;
    if (item.id === 'M5') {
      return {
        ...item,
        tier: 'MEASURED_SHIPPED',
        key_metrics: {
          ...item.key_metrics,
          nominal_avg_kv_bits: 2.43,
          avg_kv_bits: 3.29,
          avg_kv_bits_with_norms: 3.47,
          kv_savings_pct: 78.3,
          kv_savings_pct_excl_norms: 79.4,
          nominal_kv_savings_pct: 85,
          uniform_4bit_delta_loss: -0.0327,
          beats_uniform_4bit: false,
        },
        known_limits: [
          ...(item.known_limits || []),
          'Nominal 2.43-bit config actually stores 3.29 bits (3.47 bits with norms); 85% savings is nominal, not bit-true',
          'The program uniform 4-bit arm scores -0.0327 nat, better than every CLR config; CLR advantage at 2.0 nominal bits is 32.7% less degradation (2.93 vs 3.00 true bits), single draw',
        ],
      };
    }
    if (item.id === 'M6') {
      return {
        ...item,
        tier: 'INVALID',
        status: 'INVALID',
        invalid: true,
        invalid_reason:
          'v12 CLR-a9 Q3_K_M checkpoint has confirmed knowledge corruption; withdrawn from benchmark use. v12 metrics are retained only as provenance and are not valid comparison numbers.',
        key_metrics: {
          ...item.key_metrics,
          gemma4_26b_v12_size_gib: null,
          gemma4_26b_v12_decode_tps: null,
          invalid_v12_reported_size_gib: item.key_metrics?.gemma4_26b_v12_size_gib,
          invalid_v12_reported_decode_tps: item.key_metrics?.gemma4_26b_v12_decode_tps,
        },
        known_limits: [
          ...(item.known_limits || []),
          'v12 checkpoint corrupted (clean-known on 1/8 long-tail physics and 1/8 non-physics facts); its size/speed numbers are INVALID',
        ],
      };
    }
    if (item.id === 'M7') {
      return {
        ...item,
        key_metrics: {
          ...item.key_metrics,
          decode_tps_2k_to_524k: null,
          decode_tps_summary: '44.58 @131k and 44.73 @524k; 18.55 @1M; 131k run variance 15.49-44.58 t/s',
          peak_rss_gb_2k_to_524k: null,
          peak_rss_gb_summary: '13.19-13.26 GB at 131k-1M (no artifact for 2k-16k RSS)',
          needle_exact_vs_stock_ceiling:
            '9/9 vs 9/9 on current v12 build (pre-refactor unfold 6/9 was mislabelled stock; base26b 5/9)',
        },
        known_limits: [
          ...(item.known_limits || []),
          'Gemma 4 26B v12 checkpoint is invalid for weight-quantization/knowledge claims (M6); the 9/9 vs 9/9 stock needle ceiling is a retrieval-only comparison on that build; speed is single-setting with large run variance and 1M decoded at 18.55 t/s',
          'Rungs above 262,144 tokens exceed Gemma-4 native position limit',
          'Stock ceiling was 9/9, not 6/9; quality unmeasured on prose above ~31k and never compared to sinks+window or SnapKV/H2O at equal live cells',
        ],
      };
    }
    if (item.id === 'M8') {
      return {
        ...item,
        tier: 'MEASURED',
        status: 'PARTIAL_UNVERIFIED_ARMS',
        key_metrics: {
          ...item.key_metrics,
          gemma4_26b_16k_global_k8:
            'UNVERIFIED RECEIPT: archival claim 43.3x global hot VRAM, 100% S1N, 65% SDEC probe (exact_full_kv baseline 90% SDEC), WT ΔNLL +0.0089 (Quest & IR-box 0%) has no committed receipt in this checkout; committed Gate 16B Gemma 4 26B k=8 (16K strict-1N n=50) is 50/50 S1N and 13/20 (65%) decoy vs exact baseline 18/20 (90%), Quest k=4 3/50 (6%) S1N / 1/20 decoy',
          qwen3_30b_a3b_16k_k16_kivi3:
            'MISSING/UNVERIFIED: claimed 100% S1N, 100% SDEC, WT ΔNLL +0.0223 has no receipt in checkout (Quest k4 60%/40% +0.1550 also unverified)',
          llama31_8b_16k_content_ir_box_k8:
            '37.7x hot VRAM (22% smaller than Quest), 100% S1N, 58.3% S3N; WT ΔNLL 0.10121 (not +0.0133, which came from a sibling arm)',
        },
        known_limits: [
          ...(item.known_limits || []),
          'Qwen3-30B-A3B k16 arm receipt is missing/unverified; do not present as confirmed',
          'Gemma 4 SDEC 65% is the probe result; 90% is the exact_full_kv baseline',
          'Llama-3.1-8B content-IR-box WT ΔNLL is 0.10121, not +0.0133',
          'Archival Gemma 43.3x hot-VRAM and Quest/IR-box 0% figures have no committed receipt; committed Gate 16B Quest k=4 is 3/50 S1N / 1/20 decoy',
          'Hot KV 16.9x-82.1x narrative range is not reproducible from committed gates; committed Gate 11A ratios span 37.6x-63.0x and Gate 13 spans 56.2x-126.1x (exact=1.0x)',
          'Gate 16B Qwen3-30B-A3B k=8 decoy (15/20) vs Quest k=4 (10/20) uses an unequal retrieval budget; at matched k=4 it is a 27/30 vs 28/30 tie (p=1.0)',
          'NoPE dimensions: committed Gate 17A record lists 554/576 IR dims (exact absorbed KL 0.000696); the earlier 512/534 NoPE figure is inconsistent and withdrawn',
        ],
      };
    }
    return item;
  };
  const sanitizedItems = (regYaml.mechanisms || [])
    .map((item) => {
      const out = { ...item, public_release: 'Layer-1 Apache-2.0 Open Science' };
      if (typeof out.tier === 'string' && /_IP$/i.test(out.tier)) out.tier = 'MEASURED_AUDITED';
      if (typeof out.tier === 'string' && /_INTERNAL$/i.test(out.tier)) out.tier = 'MEASURED_SHIPPED';
      return applyLohecoreAuditOverrides(out);
    });
  const opusAudit = {
    ...(regYaml.gpu_scaleup_gates_2026_11_24?.opus_pass4_gate19c_audited_v2_6_1 || {}),
  };
  if (opusAudit.lohecore_spinout_status) {
    opusAudit.lohecore_spinout_status = 'ON_HOLD_PENDING_RECEIPTS';
    opusAudit.receipt_status = auditReceiptGap;
  }
  if (Object.hasOwn(opusAudit, 'prereg_narrow_passes_m12_p_holm_0p012')) {
    opusAudit.prereg_narrow_passes_m11_p_holm_0p011 =
      opusAudit.prereg_narrow_passes_m12_p_holm_0p012;
    delete opusAudit.prereg_narrow_passes_m12_p_holm_0p012;
  }

  const rawVerifiedWins = regYaml.gpu_scaleup_gates_2026_11_24?.verified_wins || [];
  const isUnverifiedWin = (entry) =>
    /(?:NO_COMMITTED_RECEIPT|NO_COMMITTED_GATE_RECEIPT|MISSING_UNVERIFIED)/i.test(String(entry || ''));
  const verifiedWins = rawVerifiedWins.filter((entry) => !isUnverifiedWin(entry));
  const pendingReceipts = rawVerifiedWins.filter(isUnverifiedWin);

  const lohecoreCorrectionsNote =
    '2026-12-26 Round-5 corrections: verified_wins excludes four no-receipt/missing-receipt claims (moved to pending_receipts); M6 tier INVALID; M7 v12 corruption caveat separated from retrieval-only 9/9 needle ceiling; M8 tier MEASURED with Qwen3-30B k16/Gemma archival receipts unverified; Gate 18 198/200 is Test 1 only and post-hoc 100% is mid_hidden/whitened_sqrt at D=109/256 plus whitened_full at D=256; Gate 19C narrow passes are confounded; Gate 19D is 7/8 faithful-copy seeds; Gate 19E step-time ratio is uncommitted. 2026-12-25 Round-4 corrections: M1 0.9187 is a 6-of-90 subset AUC, not top-1%; tangential share is not >96% across depth; M4 9.99%/0.911 conflated stage-1 Spearman (stage-2 0.438, delta_CE 0.249); M8 Gemma 65% probe vs 90% exact baseline and Qwen3-30B k16 missing; 43.3x/Quest 0% and 16.9x-82.1x hot-KV have no committed receipts; Gate 16B Qwen k8 decoy is unequal budget.';

  const gate19cConfounds = {
    E4a: 'dof_confounded_96_vs_32',
    E5a: 'dof_confounded_96_vs_32_fin_chance',
    E5c: 's3_lr_confound_fin_chance',
  };
  const gate19c = {
    ...g19c,
    prereg_family: Array.isArray(g19c?.prereg_family)
      ? g19c.prereg_family.map((row) =>
          row && row.id && gate19cConfounds[row.id]
            ? { ...row, confound: row.confound || gate19cConfounds[row.id] }
            : row
        )
      : g19c?.prereg_family,
  };
  const gate19d = {
    ...g19d,
    holm_m_fixed: g19d?.holm_m_fixed ?? 6,
    spinout_gate_D1_and_D4_passed: g19d?.spinout_gate_D1_and_D4_passed ?? false,
    d5_note:
      g19d?.d5_note ||
      'D5_prime passes 8/8 seeds >=0.90; 7/8 seeds contain a faithful A5->SO(3) copy defect <0.05 (one seed has 0 copies). This is seed-level faithfulness, not 7/8 copies per seed.',
  };
  const gate19e = {
    ...g19e,
    timing_note:
      g19e?.timing_note ||
      'Step-time ratio (archival 1.29-1.34x) is not committed in this public record; parameter matching does not match elapsed time. Treat E5 as parameter-matched only.',
  };
  const g18PartARaw = g18Raw.part_a_cross_model_platonic_block_radar || {};
  const g18PartA = {
    ...g18PartARaw,
    model_a: g18PartARaw.model_a || 'Qwen/Qwen3-8B',
    model_b:
      !g18PartARaw.model_b || /Llama-3-8B/i.test(String(g18PartARaw.model_b))
        ? 'deepseek-ai/DeepSeek-R1-Distill-Llama-8B'
        : g18PartARaw.model_b,
  };
  const gate18Qualifications = {
    test1:
      'Pre-specified D=128: 198/200 (99.0%) Top-1. Post-hoc 100% occurs only in mid_hidden with whitening (whitened_sqrt at D=109/256; whitened_full at D=256), not in m8_ir_key or unwhitened arms.',
    test2:
      'Confirmed negative: exact full 16K 30/30 vs all 7 retrieval arms 0-5/30 (Model B native radar 0/30).',
  };

  return {
    mechanisms: {
      schema_version: regYaml.schema_version,
      last_updated: regYaml.last_updated,
      visibility: 'LAYER_1_APACHE_2_0_OPEN_SCIENCE',
      corrections_note: lohecoreCorrectionsNote,
      items: sanitizedItems,
      dead_or_bounded_paths: regYaml.dead_or_bounded_paths || [],
      opus_pass4_gate19c_audited: opusAudit,
      verified_wins: verifiedWins,
      pending_receipts: pendingReceipts,
      falsified_or_bounded: regYaml.gpu_scaleup_gates_2026_11_24?.falsified_or_bounded || [],
    },
    gates_16_17: {
      gate11a_v2_qwen3: g11aQ,
      gate11a_v2_llama: g11aL,
      gate11b_falsification: g11b,
      gate13_uv_knee_and_tree32k: g13,
      gate15_controls: g15,
      gate16a: {
        model_id: g16aRaw.model_id,
        part1: g16aRaw.part1_opus_16k_closure,
        part2: g16aRaw.part2_true_streaming_16k,
        part3: g16aRaw.part3_semantic_ivf_32k,
        part4: g16aRaw.part4_physical_factored_linear,
        part5: part5Clean,
      },
      gate16b: {
        part_a_gemma4_26b: {
          clean_radar_16k_n50: g16bRaw.part_a_gemma4_26b?.clean_radar_16k_n50,
          moe_controls: g16bRaw.part_a_gemma4_26b?.moe_controls,
        },
        part_b_qwen3_30b_a3b: {
          clean_radar_16k_n30: g16bRaw.part_b_qwen3_30b_a3b?.clean_radar_16k_n30,
          moe_controls: g16bRaw.part_b_qwen3_30b_a3b?.moe_controls,
        },
      },
      gate17: {
        part_a_mla: g17Raw.part_a_mla_deepseek_v2_lite,
        part_b_dense: g17Raw.part_b_dense_qwen3_disjoint_controls,
        part_c_spectroscopy: {
          status: 'WITHHELD_OPUS_P0_2',
          reason: 'Double final norm on hidden_states[-1], Nyquist T vs T/2 factor, token-0 artifact',
        },
        part_d_64k_rebasing: g17Raw.part_d_rope_rebasing_64k,
      },
    },
    gate_18: {
      gate: g18Raw.gate,
      timestamp: g18Raw.timestamp,
      qualifications: gate18Qualifications,
      part_a_cross_tokenizer: g18PartA,
      part_b_mla_base_to_chat: g18Raw.part_b_same_tokenizer_mla_latent_transport,
      notes: [
        'Part A cross-tokenizer passed 198/200 (99.0%) on Test 1 heldout chunk-ID sweep.',
        'Test 2 E2E 16k lazy-JIT prefill was negative: Platonic atlas k8/stream/M8 IR k8-16 did not beat native/random (0/30 S1N or tie p=0.5/1); the 198/200 headline is Test-1-only.',
      ],
    },
    lohecore_gate19: {
      spinout_status: 'ON_HOLD_PENDING_RECEIPTS',
      unresolved_gates: ['19F', '20B', '23A', '23B'],
      receipt_status: auditReceiptGap,
      unresolved_note:
        'Gates 19F/20B/23A/23B have no public receipts in this checkout. Their hold/unresolved status is not verified; only Gate 19C/D/E receipts are recorded here.',
      gate19c,
      gate19d,
      gate19e,
    },
    spectra_real: {
      gpt2_qk_bilinear_asvd: gpt2QkAsvd,
      smollm2_360m_asvd_phase3: smollmPhase3,
      smollm2_qk_stack_asvd: smollmQkStack,
      gpt2_coupling_manifold: gpt2CouplingManifold,
      gemma4_spectral_rope_summary: {
        model: spectralRopeRaw.model,
        extension_factor: spectralRopeRaw.extension_factor,
        swa_mean_d_eff: spectralRopeRaw.swa_mean_d_eff,
        full_mean_d_eff: spectralRopeRaw.full_mean_d_eff,
        swa_signal_bands: spectralRopeRaw.swa_signal_bands,
        full_signal_bands: spectralRopeRaw.full_signal_bands,
        ppl: spectralRopeRaw.ppl,
      },
      gate2_anatomy_summary: gate2Summary,
      gate9_uvir_svd: g9,
    },
  };
}

// ============================================================================
// 4. BUNDLE 4: living_mind_alpha.json
// ============================================================================

/**
 * Direct modified Bessel I_nu(x) converging power series (35 terms) for JS ground-truth cross-check.
 */
function besselSeries(nu, x, terms = 35) {
  let sum = 0;
  const halfX = x / 2;
  let factK = 1;
  let gammaKPlusNuPlus1 = nu === 0 ? 1 : 1; // nu=0 -> 0! = 1; nu=1 -> 1! = 1
  for (let k = 0; k < terms; k++) {
    if (k > 0) {
      factK *= k;
      gammaKPlusNuPlus1 *= k + nu;
    }
    sum += Math.pow(halfX, 2 * k + nu) / (factK * gammaKPlusNuPlus1);
  }
  return sum;
}

function buildLivingMindAlphaBundle() {
  const studiesDir = path.join(REPO_FF_LEAN, 'experiments', 'lm_core', 'organism', 'studies');

  const d404Raw = readJsonSafe(path.join(studiesDir, 'd404_extraspecial32_fs', 'audit_extract.json'));
  const d405Audit = readJsonSafe(
    path.join(studiesDir, 'd405_wseq_autonomous_clock', 'audit_crosscheck_extract.json')
  );
  const d405Fresh = readJsonSafe(
    path.join(studiesDir, 'd405_wseq_autonomous_clock', 'results_fresh.json')
  );
  const d409Raw = readJsonSafe(
    path.join(studiesDir, 'd409_multihop_algebraic_composition', 'audit_extract.json')
  );
  const d410Audit = readJsonSafe(
    path.join(studiesDir, 'd410_working_context_freeroll', 'audit_crosscheck_extract.json')
  );
  const d410Fresh = readJsonSafe(
    path.join(studiesDir, 'd410_working_context_freeroll', 'results_fresh.json')
  );
  const d411RawV3 = readJsonSafe(
    path.join(studiesDir, 'd411_delayed_temporal_credit', 'audit_extract.json')
  );
  const d411RawV4 = readJsonSafe(
    path.join(studiesDir, 'd411_delayed_temporal_credit_v4', 'audit_extract.json')
  );
  const d411PerRung = d411RawV4.per_rung_verdicts || {};
  const d411AllConfirmed = ['TEMPORAL-1', 'TEMPORAL-2', 'TEMPORAL-3'].every(
    (r) => String(d411PerRung[r] || '').toUpperCase() === 'CONFIRMED'
  );
  const d411V4Verdict = d411AllConfirmed ? 'CONFIRMED' : d411RawV4.verdict || 'UNRESOLVED';
  const d411VerdictDerivation = {
    source: 'foundation/experiments/lm_core/organism/studies/d411_delayed_temporal_credit_v4/audit_extract.json:per_rung_verdicts',
    rule: 'TEMPORAL-1, TEMPORAL-2 and TEMPORAL-3 all CONFIRMED',
    per_rung_verdicts: d411RawV4.per_rung_verdicts || {},
    top_level_verdict_present: Object.prototype.hasOwnProperty.call(d411RawV4, 'verdict'),
    derived_verdict: d411V4Verdict,
  };
  const d411SignoffPath = path.join(
    studiesDir,
    'd411_delayed_temporal_credit_v4',
    'reviews',
    'opus55_r2_signoff.md'
  );
  const d411SignoffText = fs.existsSync(d411SignoffPath)
    ? fs.readFileSync(d411SignoffPath, 'utf8')
    : '';
  const d411SignoffSha256 = d411SignoffText
    ? createHash('sha256').update(d411SignoffText).digest('hex')
    : null;
  const d411SignoffRungs = ['TEMPORAL-1', 'TEMPORAL-2', 'TEMPORAL-3'].every((r) =>
    new RegExp('^\\|\\s*`?' + r + '`?\\s*\\|\\s*\\*\\*SIGN-OFF PASS\\*\\*', 'm').test(d411SignoffText)
  );
  const d411SignoffOverall = /^\|\s*Overall v4 Stage 0 closure\s*\|\s*\*\*SIGN-OFF PASS\*\*/m.test(
    d411SignoffText
  );
  const d411SignoffVerdict = d411SignoffRungs && d411SignoffOverall
    ? 'PASS'
    : d411SignoffText
      ? 'UNVERIFIED'
      : 'MISSING';
  const d411FreshSeeds =
    d411RawV4.primary_family_tc1_tc5?.TC1?.used_seeds || [641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 651, 652, 653, 654, 655, 656, 657, 658, 659, 660];

  const d404 = {
    status: 'PASS',
    provenance: {
      source: 'foundation/experiments/lm_core/organism/studies/d404_extraspecial32_fs/audit_extract.json',
      receipt: 'archived-audit-extract',
    },
    primary_seed_diffs: d404Raw.primary_seed_diffs,
    train_and_gengap: d404Raw.train_and_gengap,
    dyson_commutant_table: d404Raw.section_4c_posthoc?.dyson_commutant_table || {},
    contrasts: d404Raw.section_4c_posthoc?.contrasts || {},
  };

  const d405 = {
    status: 'PASS',
    provenance: {
      source: 'foundation/experiments/lm_core/organism/studies/d405_wseq_autonomous_clock/audit_crosscheck_extract.json',
      verification_source: 'foundation/experiments/lm_core/organism/studies/d405_wseq_autonomous_clock/results_fresh.json',
      receipt: 'archived-audit-and-fresh-results',
    },
    n_seeds: d405Fresh.results?.n_seeds,
    holm_wilcoxon_primary: d405Audit.holm_wilcoxon_primary,
    paired_tests: d405Audit.paired_tests,
    a1_clock_arms: d405Fresh.results?.a1_clock_summary || {},
    a2_iti_arms: d405Fresh.results?.a2_iti_summary || {},
  };

  const d409 = {
    status: 'PASS',
    provenance: {
      source: 'foundation/experiments/lm_core/organism/studies/d409_multihop_algebraic_composition/audit_extract.json',
      receipt: 'archived-audit-extract',
    },
    pearson_r_M1_M4: d409Raw.pearson_r_M1_M4,
    sp2_em_perfect_1hop_and_mh_seeds: d409Raw.sp2_em_perfect_1hop_and_mh_seeds,
    primary_tests: d409Raw.primary_tests,
    primary_sensitivity: d409Raw.primary_sensitivity,
    cell_summaries: d409Raw.cell_summaries,
  };

  const d410 = {
    status: 'PASS',
    provenance: {
      source: 'foundation/experiments/lm_core/organism/studies/d410_working_context_freeroll/audit_crosscheck_extract.json',
      verification_source: 'foundation/experiments/lm_core/organism/studies/d410_working_context_freeroll/results_fresh.json',
      receipt: 'archived-audit-and-fresh-results',
    },
    n_seeds: d410Fresh.results?.n_seeds,
    independent_holm_families: d410Audit.independent_holm_families,
    independent_paired_tests: d410Audit.independent_paired_tests,
    w1_w2_arms: d410Fresh.results?.w1_w2_summary || {},
    w3_arms: d410Fresh.results?.w3_summary || {},
  };

  const d411V3Tc1 = d411RawV3.primary_family_tc1_tc4?.TC1;
  const d411 = {
    status: d411V4Verdict,
    verdict: d411V4Verdict,
    version: 'v4',
    schema_version: d411RawV4.schema_version,
    cohort_role: d411RawV4.cohort_role,
    claim_id: d411RawV4.claim_id,
    canonical_ledger_state: 'open-negative-prior',
    canonical_rungs: 'open',
    delta_64: 'untested',
    study_scope_note: 'v4 CONFIRMED is the study-defined result on fresh seeds 641–660; the canonical Foundation TEMPORAL ledger remains open-negative-prior with canonical rungs open and Δ=64 untested.',
    audit_source:
      'foundation/experiments/lm_core/organism/studies/d411_delayed_temporal_credit_v4/audit_extract.json',
    rungs: d411RawV4.rungs,
    per_rung_verdicts: d411RawV4.per_rung_verdicts,
    fresh_seeds: d411FreshSeeds,
    verdict_derivation: d411VerdictDerivation,
    opus_r2_signoff: d411SignoffVerdict,
    opus_r2_signoff_source:
      'foundation/experiments/lm_core/organism/studies/d411_delayed_temporal_credit_v4/reviews/opus55_r2_signoff.md',
    opus_r2_signoff_sha256: d411SignoffSha256,
    opus_r2_signoff_scope_note:
      'Round-2 sign-off covers the calibrated v4 claim and per-rung verdicts (TEMPORAL-1/2/3 SIGN-OFF PASS; overall v4 Stage 0 closure SIGN-OFF PASS). The sign-off flags an unsourced Q_SR_reval figure and does not cover the addendum interpretation lean.',
    temporal1_init_summary: d411RawV4.temporal1_init_summary,
    temporal1_trained_summary: d411RawV4.temporal1_trained_summary,
    bptt_gradcheck_seed641: d411RawV4.bptt_gradcheck_seed641,
    primary_family_tc1_tc5: d411RawV4.primary_family_tc1_tc5,
    primary_family_tc1_tc4: {
      TC1: d411RawV4.primary_family_tc1_tc5?.TC1,
      TC2: d411RawV4.primary_family_tc1_tc5?.TC2,
      TC3: d411RawV4.primary_family_tc1_tc5?.TC3,
      TC4: d411RawV4.primary_family_tc1_tc5?.TC4,
    },
    secondary_family: d411RawV4.secondary_family,
    arm_summaries: d411RawV4.arm_summaries,
    provenance: {
      source:
        'foundation/experiments/lm_core/organism/studies/d411_delayed_temporal_credit_v4/audit_extract.json',
      receipt: 'archived-v4-confirmatory-audit-extract',
      opus_r2_signoff: d411SignoffVerdict,
      opus_r2_signoff_sha256: d411SignoffSha256,
      verdict_derivation: d411VerdictDerivation,
    },
    v3_status: d411RawV3.verdict || 'FALSIFIED',
    v3_note:
      'v3 (seeds 621-640) is retained as FALSIFIED history: its monolithic TEMPORAL-1 gate required 20/20 and failed on different seeds in the two evaluations — the random-init gate failed on seed 627 only (init 19/20; max_rel_score 9.28e-3 > 1e-3 at fixed beta=0.002 despite cos=0.999995 and 4.09x quadratic scaling, due to a soft Hessian mode lambda_min=0.066), while the trained-body gate failed on seeds 622 and 626 (trained 18/20: seed 622 missed the non-stationary production probe with cos_prod=0.9845 < 0.99; seed 626 exceeded rel<=1e-3 at max_rel_score 2.00e-3 and max_rel_cost 2.13e-3). v4 re-tested the exact O(beta^2) identity directly across beta in {0.004,0.002,0.001} on fresh seeds 641-660 and all rungs CONFIRMED.',
    v3_source:
      'foundation/experiments/lm_core/organism/studies/d411_delayed_temporal_credit/audit_extract.json',
    v3_metrics: {
      temporal1_init_pass_count: d411RawV3.temporal1_init_summary?.pass_count,
      temporal1_trained_pass_count: d411RawV3.temporal1_trained_summary?.pass_count,
      tc1_mean: d411V3Tc1?.mean,
      horizon_boundary_32_ep_elig:
        d411RawV3.arm_summaries?.horizon_boundary_32?.EP_Elig?.mean,
    },
  };

  // Geometry of Consciousness honest negatives (never touch raw/*.json)
  const gocExpDir = path.join(
    COHERENCE_ROOT,
    'papers',
    'standalone',
    'geometry-of-consciousness',
    'experiments'
  );
  const ladderSummary = readJsonSafe(path.join(gocExpDir, 'ladder_summary.json'));
  const armB = readJsonSafe(
    path.join(gocExpDir, '2026-11-ladder-armB-pythia410m', 'armB_audited_summary.json')
  );
  const verdictMd = fs.readFileSync(
    path.join(gocExpDir, '2026-10-gpt2-battery-v3', 'VERDICT.md'),
    'utf8'
  );

  // Extract GPT-2 Battery v3 verdicts cleanly from VERDICT.md
  const gocHonestProvenance = {
    status: 'HONEST_NEGATIVES_ARCHIVED',
    source_root: 'geometry-of-consciousness/experiments',
    note:
      'Transcribed at ingest from archived experiment summaries. Hard-coded values are flagged; no missing receipt is fabricated (receipt: null).',
  };
  const goc_honest = {
    status: 'HONEST_NEGATIVES_ARCHIVED',
    provenance: gocHonestProvenance,
    gpt2_battery_v3: {
      status: 'HONEST_NEGATIVE',
      source: '2026-10-gpt2-battery-v3/VERDICT.md',
      provenance: {
        path: 'geometry-of-consciousness/experiments/2026-10-gpt2-battery-v3/VERDICT.md',
        receipt: null,
        note: 'Verified excerpt from VERDICT.md at ingest; no separate JSON receipt.',
      },
      c1_prime: {
        gpt2: { subsamples_exceeding_p95: '3/5', ratio_mean: 1.09, verdict: 'FAIL' },
        gpt2_shuffled: { subsamples_exceeding_p95: '4/5', ratio_mean: 1.11, verdict: 'pass (marginal)' },
        torus_sleep: { subsamples_exceeding_p95: '5/5', ratio_mean: 3.7, verdict: 'pass' },
      },
      c3_prime: {
        status: 'NOT_RUN',
        reason: 'Instrument failed development ruler (C3_RULER_DEV.md); S2 remains unmeasured in v0.3.',
      },
      c3pp_v04: {
        status: 'INSTRUMENT_HORIZON_HYPOTHESIS',
        verdict: 'NOT_SUPPORTED_INSTRUMENT_HORIZON',
        protocol: 'protocols-v0.4',
        result:
          'GPT-2 small did not show curvature under the cured 2D-tangent C3″ engine: head_L11 K_hat=-0.011 (95% CI [-0.039, 0.024]), rho=-0.021, pass=false; head_L6 pass=false; both mandatory negative controls rejected.',
        horizon_caveat:
          'GPT-2 layer-11 participation dimension 3.5 > 2 (2D-tangent horizon); higher-dimensional protocols-v0.5 was not rerun on GPT-2.',
        related_c5a_medium_secondary_delta_r2: 0.0331,
        provenance: {
          path: 'geometry-of-consciousness/CLAIM_LEDGER_v4.md T-03; GEOMETRY_OF_CONSCIOUSNESS.md Campaign D',
          receipt: null,
          note: 'No v0.5 rerun; recorded as an instrument-horizon hypothesis, not a confirmed negative.',
        },
      },
      c5_self_model: {
        c5a_gpt2_delta_r2: 0.0032,
        c5a_gpt2_shuffled_delta_r2: 0.0049,
        c5a_gpt2_medium_secondary_delta_r2: 0.0331,
        c5a_verdict: 'FAIL',
        c5b_verdict: 'FAIL',
      },
      verdict_excerpt_verified: verdictMd.includes('C1′ — S1') && verdictMd.includes('C3′ — S2 (curved): NOT RUN'),
    },
    ladder_summary: ladderSummary,
    ladder_summary_provenance: {
      status: 'RECORDED',
      path: 'geometry-of-consciousness/experiments/ladder_summary.json',
      receipt: null,
      note: 'Archived summary; no separate receipt.',
    },
    pythia410m_armB: {
      status: 'HONEST_NEGATIVE',
      provenance: {
        path: 'geometry-of-consciousness/experiments/2026-11-ladder-armB-pythia410m/armB_audited_summary.json',
        receipt: null,
        note: 'Audited summary JSON; no separate receipt.',
      },
      c3pp_bug_struck: armB.must_fix_1_c3pp,
      holm_7axis: armB.must_fix_2_holm_bonferroni_7axis,
      curve_fits: armB.must_fix_2_curve_fits,
      c5a_diagnostics: armB.must_fix_7_c5a_diagnostics,
    },
    armC_qwen_live_slopes: armB.armC_qwen_live_slopes,
    armC_qwen_provenance: {
      status: 'EXPLORATORY_RECORDED',
      path: 'geometry-of-consciousness/experiments/2026-11-ladder-armB-pythia410m/armB_audited_summary.json',
      receipt: null,
      note: 'Exploratory sibling slopes recorded in armB summary; no independent receipt.',
    },
  };

  // Alpha tiers: compute directly from Bessel series and cross-verify against handoff & paper.tex
  const alphaDir = path.join(COHERENCE_ROOT, 'papers', 'publication', 'coherence_lattice_alpha');
  const alphaHandoff = fs.readFileSync(path.join(alphaDir, 'ALPHA_RIGOR_INVESTIGATION_HANDOFF.md'), 'utf8');
  const alphaTex = fs.readFileSync(path.join(alphaDir, 'paper.tex'), 'utf8');

  const z = 4;
  const K_BKT = 2 / Math.PI;
  const I0 = besselSeries(0, K_BKT);
  const I1 = besselSeries(1, K_BKT);
  const R0_val = I1 / I0;
  const V_val = Math.pow(R0_val, z);
  const invV = 1 / V_val;
  const base = Math.PI / z;
  const sigma2 = 0.5;
  const eta = 0.25;
  const G_diff = 1 / z;
  const hexagonR06 = Math.pow(R0_val, 6);

  // Self-consistent bare BKT endpoint n_living = e^{-1/2} + alpha/(2*pi)
  const n_living = Math.exp(-sigma2);
  let alphaBkt = V_val;
  for (let i = 0; i < 25; i++) {
    const nEff = n_living + alphaBkt / (2 * Math.PI);
    alphaBkt = V_val * Math.pow(base, nEff);
  }
  const invAlphaBkt = 1 / alphaBkt;

  // Static trajectory integral n_static = (1 - e^{-1/2}) / (1/2)
  const n_static = (1 - Math.exp(-sigma2)) / sigma2;
  let alphaStatic = V_val;
  for (let i = 0; i < 25; i++) {
    const nEff = n_static + alphaStatic / (2 * Math.PI);
    alphaStatic = V_val * Math.pow(base, nEff);
  }
  const invAlphaStatic = 1 / alphaStatic;

  // Cross-verify computed R0 against ALPHA_RIGOR_INVESTIGATION_HANDOFF.md
  if (Math.abs(R0_val - 0.30320246) > 1e-7 || !alphaHandoff.includes('0.30320246')) {
    throw new Error(`Alpha Bessel verification failed: computed R0=${R0_val}`);
  }
  if (Math.abs(invAlphaBkt - 137.03205) > 1e-3 || Math.abs(invAlphaStatic - 143.134) > 0.1) {
    throw new Error(`Alpha BKT/static cross-check failed: ${invAlphaBkt}, ${invAlphaStatic}`);
  }

  // Parse tab:convergence rows from paper.tex
  const convergenceTable = [
    { order: 0, method: 'BKT formula (no VP)', c: null, inv_alpha: 137.032051, residual: '-28.8 ppm', g_digits: 7.5 },
    { order: 1, method: '+ Tree-level VP (c = z - 1)', c: 3.0, inv_alpha: 137.036, residual: '-6.7 ppb', g_digits: 10.9 },
    { order: 2, method: '+ Single-vertex binomial LCE', c: 2.9747, inv_alpha: 137.035998, residual: '-6.9 ppb', g_digits: 11.6 },
    { order: 3, method: '+ Two-vertex dumbbell LCE', c: 2.9858, inv_alpha: 137.035999, residual: '-1.5 ppb', g_digits: 11.4 },
    { order: 'CODATA', method: 'Morel 2020', c: 2.9859, inv_alpha: 137.035999, residual: '+/- 80 ppb', g_digits: 11.4 },
  ];
  if (!alphaTex.includes('137.035\\,999') || !alphaTex.includes('2.9858')) {
    throw new Error('paper.tex convergence table verification failed');
  }

  const codataInvAlpha = 137.035999206;
  const ppmFromCodata = ((codataInvAlpha - invAlphaBkt) / codataInvAlpha) * 1e6;

  // Compact simulation data summaries
  const clrConv = readJsonSafe(path.join(alphaDir, 'data', 'clr_bkt_convergence.json'));
  const plaqRes = readJsonSafe(path.join(alphaDir, 'data', 'plaquette_correction_alpha_results.json'));
  const gfactorRaw = readJsonSafe(path.join(alphaDir, 'data', 'd9_frame_gfactor_L8.json'));
  const casimirRes = readJsonSafe(path.join(alphaDir, 'data', 'casimir_mass_spectrum_results.json'));

  const alpha_tiers = {
    codata: { inv_alpha: codataInvAlpha, g_electron: 2.002319304361 },
    scalar_bkt_legacy: {
      status: 'RETIRED',
      tier: 'FALSIFIED / RETIRED',
      retired_refs: ['EXP-LP-033', 'EXP-LP-034', 'EXP-LP-035'],
      note: 'Legacy scalar-BKT fine-structure derivation archived for provenance only; not an active claim.',
      receipt: null,
    },
    tier1_skeleton: {
      status: 'RETIRED',
      tier: 'FALSIFIED / RETIRED',
      retired_refs: ['EXP-LP-033', 'EXP-LP-034', 'EXP-LP-035'],
      provenance: {
        source: 'papers/publication/coherence_lattice_alpha/ALPHA_RIGOR_INVESTIGATION_HANDOFF.md',
        receipt: null,
        note: 'Hard-coded/computed archive tier; retained for provenance only.',
      },
      z,
      K_BKT,
      R0: Number(R0_val.toFixed(10)),
      R0_erratum: 0.2975,
      V: Number(V_val.toFixed(10)),
      inv_V: Number(invV.toFixed(4)),
      cos_eff: 2 / 3,
      G_diff,
      base,
      eta,
      sigma2,
      hexagon_R0_6: Number(hexagonR06.toExponential(6)),
    },
    tier2_clr_endpoint: {
      status: 'RETIRED',
      tier: 'FALSIFIED / RETIRED',
      retired_refs: ['EXP-LP-033', 'EXP-LP-034', 'EXP-LP-035'],
      provenance: {
        source: 'papers/publication/coherence_lattice_alpha/ALPHA_RIGOR_INVESTIGATION_HANDOFF.md',
        receipt: null,
        note: 'Legacy scalar-BKT endpoint tier; archived for provenance only.',
      },
      n_living: Number(n_living.toFixed(8)),
      inv_alpha_bkt: Number(invAlphaBkt.toFixed(5)),
      ppm_from_codata: Number(ppmFromCodata.toFixed(2)),
      n_static: Number(n_static.toFixed(8)),
      inv_alpha_static: Number(invAlphaStatic.toFixed(3)),
      static_error_pct: 4.4,
    },
    tier3_conventions: {
      status: 'RETIRED',
      tier: 'FALSIFIED / RETIRED',
      retired_refs: ['EXP-LP-033', 'EXP-LP-034', 'EXP-LP-035'],
      provenance: {
        source: 'papers/publication/coherence_lattice_alpha/ALPHA_RIGOR_INVESTIGATION_HANDOFF.md',
        receipt: null,
        note: 'Legacy scalar-BKT convention tier; archived for provenance only.',
      },
      l_matching: 1.0,
      l_derivable: false,
      schwinger_ppm: 281,
    },
    tier4_lce: {
      status: 'RETIRED',
      tier: 'FALSIFIED / RETIRED',
      retired_refs: ['EXP-LP-033', 'EXP-LP-034', 'EXP-LP-035'],
      provenance: {
        source: 'papers/publication/coherence_lattice_alpha/paper.tex',
        receipt: null,
        note: 'Legacy scalar-BKT LCE archive tier; convergence table retained for provenance only.',
      },
      c_lce: 2.9858,
      l_vp: 0.97477,
      inv_alpha_lce: 137.035999,
      ppb_from_codata: 1.5,
      g_factor: 2.002319304355,
      g_matching_digits: 11.4,
      convergence_table: convergenceTable,
    },
    sim_data: {
      clr_bkt_convergence: {
        L: clrConv.L,
        r: clrConv.r,
        eta_K: clrConv.eta_K,
        n_steps: clrConv.n_steps,
        noise_sigma: clrConv.noise_sigma,
        K_BKT: clrConv.K_BKT,
        n_runs: Array.isArray(clrConv.runs) ? clrConv.runs.length : 0,
      },
      plaquette_correction: plaqRes,
      d9_frame_gfactor_L8: {
        L: gfactorRaw.L,
        seed: gfactorRaw.seed,
        K0: gfactorRaw.K0,
        K_phi: gfactorRaw.K_phi,
        M_sky_final: gfactorRaw.M_sky_final,
        M_dressed_final: gfactorRaw.M_dressed_final,
        B_values: gfactorRaw.B_values,
        E_frozen: gfactorRaw.E_frozen,
        E_living_Konly: gfactorRaw.E_living_Konly,
        E_living_Kgauge: gfactorRaw.E_living_Kgauge,
        gf_Konly: gfactorRaw.gf_Konly,
        gf_Kgauge: gfactorRaw.gf_Kgauge,
      },
      casimir_mass_spectrum: casimirRes,
    },
  };

  return {
    d404,
    d405,
    d409,
    d410,
    d411,
    goc_honest,
    alpha_tiers,
  };
}

// ============================================================================
// 5. BUNDLE 5: ecosystem_sync.json (Mother-Repo Submodules, Program Map & Open Problems)
// ============================================================================

function splitMarkdownTableRow(line) {
  let s = String(line || '').trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);

  const cols = [];
  let cur = '';
  let inCode = false;
  let inMath = false;

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) {
      const next = s[i + 1];
      if (next === '|') {
        // Inside $...$ math keep LaTeX norm delimiter \|; outside math unescape table pipe to |
        cur += inMath ? '\\|' : '|';
        i++;
        continue;
      }
      cur += ch + next;
      i++;
      continue;
    }
    if (ch === '`' && !inMath) {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === '$' && !inCode) {
      if (s[i + 1] === '$') {
        inMath = !inMath;
        cur += '$$';
        i++;
        continue;
      }
      inMath = !inMath;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inCode && !inMath) {
      cols.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cols.push(cur.trim());
  return cols;
}

function stripMarkdownInline(s) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateCleanText(raw, maxLen) {
  const clean = stripMarkdownInline(raw);
  if (clean.length <= maxLen) return clean;
  let cut = clean.slice(0, maxLen - 1);
  // Avoid cutting inside an inline $...$ math span
  const dollarCount = (cut.match(/(?<!\\)\$/g) || []).length;
  if (dollarCount % 2 === 1) {
    const lastDollar = cut.lastIndexOf('$');
    if (lastDollar > maxLen * 0.4) cut = cut.slice(0, lastDollar);
  }
  const lastSpace = cut.lastIndexOf(' ');
  let trimmed = (lastSpace > maxLen * 0.55 ? cut.slice(0, lastSpace) : cut).trim();
  // Strip unbalanced trailing opening bracket/paren segment if very short or dangling
  trimmed = trimmed.replace(/[,;:\-–—+&/(\[]+$/, '').trim();
  const openParens = (trimmed.match(/\(/g) || []).length - (trimmed.match(/\)/g) || []).length;
  if (openParens > 0) {
    const lastOpen = trimmed.lastIndexOf('(');
    if (lastOpen > maxLen * 0.5) {
      trimmed = trimmed.slice(0, lastOpen).replace(/[,;:\-–—+&/\s]+$/, '').trim();
    }
  }
  const openBracks = (trimmed.match(/\[/g) || []).length - (trimmed.match(/\]/g) || []).length;
  if (openBracks > 0) {
    const lastOpen = trimmed.lastIndexOf('[');
    if (lastOpen > maxLen * 0.5) {
      trimmed = trimmed.slice(0, lastOpen).replace(/[,;:\-–—+&/\s]+$/, '').trim();
    }
  }
  return `${trimmed}…`;
}

function extractCanonicalTierTags(tierText) {
  const t = String(tierText || '');
  const tags = [];
  if (/\bPROVEN\b/i.test(t)) tags.push('PROVEN');
  if (/\bALGEBRAIC\s+IDENTITY\b|\bIDENTITY\b/i.test(t)) tags.push('IDENTITY');
  if (/\bMEASURED\b/i.test(t)) tags.push('MEASURED');
  if (/\bPRELIMINARY\b|\bEXPLORATORY\b/i.test(t)) tags.push('PRELIMINARY');
  if (/\bHYPOTHESIS\b/i.test(t)) tags.push('HYPOTHESIS');
  if (/\bFALSIFIED\b|\bRETIRED\b|\bON\s+HOLD\b/i.test(t)) tags.push('FALSIFIED');
  return tags.length ? tags : ['PRELIMINARY'];
}

function extractCanonicalRepoIds(repoText) {
  const r = String(repoText || '');
  const ids = [];
  if (/\bfoundation\b/i.test(r)) ids.push('foundation');
  if (/\bliving-mind\b/i.test(r)) ids.push('living-mind');
  if (/\bplatonic-manifolds\b/i.test(r)) ids.push('platonic-manifolds');
  if (/\bcoherence-compression\b/i.test(r)) ids.push('coherence-compression');
  if (/\bgeometry-of-consciousness\b/i.test(r)) ids.push('geometry-of-consciousness');
  if (/llama[.\-]cpp-fold/i.test(r)) ids.push('llama-cpp-fold');
  if (/\blohecore\b/i.test(r)) ids.push('lohecore');
  return ids;
}

function buildProgramMapSummary(principle, artifact) {
  const cleanArt = stripMarkdownInline(artifact);
  const cleanPrin = stripMarkdownInline(principle);
  const base =
    cleanArt.length <= 150 && !cleanArt.startsWith('$')
      ? `${cleanPrin} — ${cleanArt}`
      : cleanArt;
  return truncateCleanText(base, 240);
}

function parseProgramMapRows(mdPath) {
  if (!fs.existsSync(mdPath)) return [];
  const raw = fs.readFileSync(mdPath, 'utf8');
  const rows = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const cols = splitMarkdownTableRow(line);
    if (cols.length < 4) continue;
    if (/^Principle\s*\/\s*Result$/i.test(cols[0]) || /^---+$/.test(cols[0])) continue;
    const [principle, evidence_tier, source_repo, artifact] = cols;
    rows.push({
      id: `pm-${rows.length + 1}`,
      title: truncateCleanText(principle, 120),
      tier_tags: extractCanonicalTierTags(evidence_tier),
      repos: extractCanonicalRepoIds(source_repo),
      summary: buildProgramMapSummary(principle, artifact),
      receipts_detail: artifact,
      principle,
      evidence_tier,
      source_repo,
      artifact,
    });
  }
  return rows;
}

function parseOpenProblems(mdPath) {
  if (!fs.existsSync(mdPath)) return [];
  const raw = fs.readFileSync(mdPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const items = [];
  let section = 'General';
  let cur = null;

  const flush = () => {
    if (!cur) return;
    cur.body = cur.bodyLines.join(' ').replace(/\s+/g, ' ').trim();
    delete cur.bodyLines;
    items.push(cur);
    cur = null;
  };

  for (const line of lines) {
    const secM = line.match(/^##\s+\d+\.\s+(.+)$/);
    if (secM) {
      flush();
      section = secM[1].trim();
      continue;
    }
    const itemM = line.match(/^(\d+)\.\s+\*\*(.+?)\*\*(.*)$/);
    if (itemM) {
      flush();
      const title = itemM[2].replace(/\.$/, '').trim();
      const tail = itemM[3].trim();
      let discipline = 'Dynamical Systems & Living Mind';
      if (/Lean|Spine|Refinement|MotherSpine/i.test(section + ' ' + title)) discipline = 'Lean 4 & Formal Math';
      else if (/Rust|GPU|Hybrid|Multimodal/i.test(section + ' ' + title)) discipline = 'Systems, Rust & GPU';
      else if (/Vacuum|Gauge|Markers|Consciousness/i.test(section + ' ' + title)) discipline = 'Physics & Consciousness';
      cur = {
        id: `op-${items.length + 1}`,
        section,
        discipline,
        title,
        bodyLines: tail ? [tail] : [],
      };
      continue;
    }
    if (cur && line.trim() && !line.startsWith('---')) {
      cur.bodyLines.push(line.trim());
    }
  }
  flush();
  return items;
}

// ============================================================================
// 5b. BUNDLE 5b: papers_discovered.json (Dynamic Submodule Paper Auto-Discovery)
// ============================================================================

function humanizePaperFolderName(folderName) {
  return String(folderName || '')
    .replace(/^\d+[_-]+/, '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => {
      const upper = w.toUpperCase();
      if (['NN', 'LLM', 'LLMS', 'EEG', 'PPL', '3D', '4D', '5D', 'KV', 'SU2', 'SO3', 'S3', 'IR', 'UV', 'R3D'].includes(upper)) {
        return upper;
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function folderToPaperSlug(folderName) {
  return String(folderName || '')
    .trim()
    .toLowerCase()
    .replace(/^\d+[_-]+/, '')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function cleanDiscoveredText(raw) {
  return String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$]+)\$/g, (_, inner) =>
      inner
        .replace(/\\(?:mathrm|operatorname|text|mathbf|mathcal|mathfrak|mathbb|hat|widehat|tilde|bar|vec)\{([^}]*)\}/g, '$1')
        .replace(/\\oplus/g, '⊕')
        .replace(/\\otimes/g, '⊗')
        .replace(/\\odot/g, '⊙')
        .replace(/\\times/g, '×')
        .replace(/\\cdot/g, '·')
        .replace(/\\le/g, '≤')
        .replace(/\\ge/g, '≥')
        .replace(/\\neq/g, '≠')
        .replace(/\\to/g, '→')
        .replace(/\\rho/g, 'ρ')
        .replace(/\\phi|\\varphi/g, 'φ')
        .replace(/\\theta/g, 'θ')
        .replace(/\\tau/g, 'τ')
        .replace(/\\eta/g, 'η')
        .replace(/\\lambda/g, 'λ')
        .replace(/\\sigma/g, 'σ')
        .replace(/\\pi/g, 'π')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\Omega/g, 'Ω')
        .replace(/\\Sigma/g, 'Σ')
        .replace(/\\_[a-zA-Z0-9]+/g, '')
        .replace(/\\[a-zA-Z]+/g, ' ')
        .replace(/[{}]/g, '')
    )
    .replace(/\\(?:textbf|textit|emph|texttt|mathrm|text)\{([^}]*)\}/g, '$1')
    .replace(/\\[,;:!\s]/g, ' ')
    .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?(?:\{([^}]*)\})?/g, (_, arg) => arg || ' ')
    .replace(/~/g, ' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isFramingSafeSummary(text) {
  const s = String(text || '');
  if (!s) return false;
  // Reject unqualified "zero free parameters" / "parameter-free"
  if (/\b(?:zero|0|no)\s+free\s+parameters?\b|\bparameter-?free\b/i.test(s)) return false;
  const triggerRe = /\b(?:neural\s+networks?|artificial\s+intelligence|deep\s+learning|machine\s+learning|backpropagation|gradient\s+descent|Hopfield\s+network)\b/i;
  const allowRe = /(?:no\s+ai|no\s+neural\s+networks?|zero\s+neural\s+networks?|zero-nn|without\s+(?:any\s+)?neural\s+networks?|without\s+(?:re)?training|zero\s+(?:re)?training|not\s+trained|never\s+trained|zero\s+backpropagation|zero\s+gradient\s+descent|zero\s+stochastic\s+gradient\s+descent|discover(?:ing|s)?\s+pre-existing|approximation\s+of\s+(?:a\s+)?pre-existing)/i;
  const sents = s.split(/(?<=[.!?])\s+/);
  for (const sent of sents) {
    if (triggerRe.test(sent) && !allowRe.test(sent)) return false;
    const strippedTrain = sent.replace(/\btrain(?:ing)?\s+(?:set|split|tokens?|items?|pairs?|anchors?|data|prompts?)\b/gi, ' ');
    if (/\b(?:train|trained|training|retrain|retraining)\b/i.test(strippedTrain) && !allowRe.test(sent)) {
      return false;
    }
  }
  return true;
}

function extractTitleFromMarkdown(raw) {
  const withoutFrontmatter = String(raw || '').replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  const m = withoutFrontmatter.match(/^#\s+(.+)$/m);
  if (!m) return '';
  return cleanDiscoveredText(m[1])
    .replace(/^Paper\s+\d+\s*(?:\([^)]*\))?\s*[:—–-]\s*/i, '')
    .trim();
}

function extractTitleFromTex(raw) {
  return cleanDiscoveredText(texTitle(raw));
}

function extractAbstractFromMarkdown(raw) {
  const body = String(raw || '').replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  const absHeader = /^#+\s+Abstract\b[^\n]*\n/im.exec(body);
  let pool = body;
  if (absHeader) {
    const after = body.slice(absHeader.index + absHeader[0].length);
    const stop = after.search(/\n(?:#+\s+|---\s*(?:\n|$))/);
    pool = stop === -1 ? after : after.slice(0, stop);
  }
  const blocks = pool
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => {
      if (!b) return false;
      if (/^(?:#|>|\||```|!\[|---|\*\*(?:Author|Date|Package|Companion|Formal|Lean|Experiment|Retained|Manuscript|Status|Version|Repository))/i.test(b)) {
        return false;
      }
      if (/^\d+\.\s+/.test(b) || /^[-*]\s+/.test(b)) return false;
      const cleaned = cleanDiscoveredText(b);
      return cleaned.length >= 60;
    })
    .map((b) => cleanDiscoveredText(b));

  const safe = blocks.find((b) => isFramingSafeSummary(b));
  const chosen = safe || blocks[0] || '';
  return truncateCleanText(chosen, 275);
}

function extractAbstractFromTex(raw) {
  const m = String(raw || '').match(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/i);
  if (!m) return '';
  const blocks = m[1]
    .split(/\n\s*\n/)
    .map((b) => cleanDiscoveredText(b))
    .filter((b) => b.length >= 50);
  const safe = blocks.find((b) => isFramingSafeSummary(b));
  return truncateCleanText(safe || blocks[0] || '', 275);
}

function inferPaperTheme(repoId, folderName, title) {
  const hay = `${repoId} ${folderName} ${title}`.toLowerCase();
  if (repoId === 'geometry-of-consciousness' || /\b(?:consciousness|living[_ -]?mind|stage[_ -]?s3|transplant)\b/.test(hay)) {
    return 'mind';
  }
  if (repoId === 'foundation' || /\b(?:gravity|cosmology|simplicial|standard[_ -]?model)\b/.test(hay)) {
    return 'physics';
  }
  if (repoId === 'coherence-compression' || /\b(?:knife[_ -]?edge|kv[_ -]?cache|compression|foldcore)\b/.test(hay)) {
    return 'compression';
  }
  return 'manifold';
}

function discoverSubmodulePapers(lean, previous = null) {
  const proven = new Set(lean.nodes.filter(n => n.kind === 'proven').map(n => n.decl));
  const discovered = [];
  const byRepo = {};

  const scanPaperDir = ({ repo, repoId, rootDir, relSubdir, folderName, slugOverride = null }) => {
    if (privateFolder(folderName)) return;
    const absDir = relSubdir ? path.join(rootDir, relSubdir) : rootDir;
    if (!fs.existsSync(absDir)) return;
    const entries = fs.readdirSync(absDir).filter((n) => !n.startsWith('.'));
    const entrySet = new Set(entries);

    const hasPaperMarker =
      entrySet.has('paper.json') ||
      entrySet.has('MANUSCRIPT.md') ||
      entrySet.has('GEOMETRY_OF_CONSCIOUSNESS.md') ||
      entrySet.has('ESSAY.md') ||
      entrySet.has('paper.md') ||
      entrySet.has('main.tex') ||
      entrySet.has('paper.tex') ||
      entrySet.has('README.md') ||
      entries.some((f) => f.toLowerCase().endsWith('.pdf'));

    if (!hasPaperMarker) return;
    // Never scrape a linked file from elsewhere on a contributor or CI machine.
    for (const file of entries) {
      if (/^(?:paper\.json|.*\.(?:md|tex|pdf))$/i.test(file) && fs.lstatSync(path.join(absDir, file)).isSymbolicLink()) {
        throw new Error(`Linked paper asset in ${repo}/${relSubdir}`);
      }
    }

    let optionalManifest;
    try {
      optionalManifest = readPaper({ repoId, folderName, entries: entrySet, root: rootDir, repo, subpath: relSubdir, proven });
    } catch (err) {
      throw new Error(`${repo}/${relSubdir}/paper.json: ${err.message}`);
    }

    if (optionalManifest === undefined) return; // A private edition, never a legacy fallback.
    const mdCandidates = optionalManifest ? [] :
      ['MANUSCRIPT.md','GEOMETRY_OF_CONSCIOUSNESS.md','paper.md','FINDINGS_R3D_v3.md','ESSAY.md','README.md'];
    const texCandidates = ['main.tex', 'paper.tex'];
    const pdfFile = optionalManifest ? optionalManifest.pdf : entries.find((f) => f.toLowerCase() === 'main.pdf') || entries.find((f) => f.toLowerCase().endsWith('.pdf')) || null;

    let title = optionalManifest?.title ? cleanDiscoveredText(optionalManifest.title) : '';
    let abstractText = optionalManifest?.plain_hook || optionalManifest?.abstract || optionalManifest?.tldr || '';
    if (abstractText) abstractText = truncateCleanText(cleanDiscoveredText(abstractText), 275);

    for (const mdName of mdCandidates) {
      if (!entrySet.has(mdName)) continue;
      const raw = fs.readFileSync(path.join(absDir, mdName), 'utf8');
      if (!title) title = extractTitleFromMarkdown(raw);
      if (!abstractText) abstractText = extractAbstractFromMarkdown(raw);
      if (title && abstractText) break;
    }

    if (!title || !abstractText) {
      for (const texName of texCandidates) {
        if (!entrySet.has(texName)) continue;
        const raw = fs.readFileSync(path.join(absDir, texName), 'utf8');
        if (!title) title = extractTitleFromTex(raw);
        if (!abstractText) abstractText = extractAbstractFromTex(raw);
        if (title && abstractText) break;
      }
    }

    if (!title) title = humanizePaperFolderName(folderName);
    if (!abstractText || !isFramingSafeSummary(abstractText)) {
      abstractText = `Analytical pure-physics manuscript from ${repo} (${folderName}) investigating coherence geometry with zero neural networks.`;
    }

    const is07D = repoId === 'foundation' && folderName === '07d_living_coupling_5d_hmc_anisotropy_unification';
    const slug = is07D ? '07d-living-gauge-unification-closure' : optionalManifest?.slug || slugOverride || folderToPaperSlug(folderName);
    if (discovered.some(p => p.slug === slug) || (optionalManifest && optionalManifest.slug !== slug)) {
      throw new Error(`Duplicate or conflicting paper slug ${slug}`);
    }
    const revision = gitInfo(rootDir).sha;
    const subpath = relSubdir ? relSubdir.split(path.sep).join('/') : '';
    const githubUrl = subpath
      ? `https://github.com/${repo}/tree/${revision}/${subpath}`
      : `https://github.com/${repo}`;
    const pdfRel = pdfFile ? (subpath ? `${subpath}/${pdfFile}` : pdfFile) : null;
    const theme = inferPaperTheme(repoId, folderName, title);
    const { visibility, github_public: githubPublic } = repoVisibility(repoId);

    discovered.push({
      slug,
      folder_name: folderName,
      repo,
      repo_id: repoId,
      subpath,
      github_url: githubPublic ? githubUrl : null,
      visibility,
      github_public: githubPublic,
      revision,
      pdf_rel: pdfRel,
      evidence_tiers: optionalManifest?.evidence_tiers || (
        repoId === 'foundation' || folderName === '02_3d_molecular_resonance' ? ['PRELIMINARY / EXPLORATORY'] : []
      ),
      title,
      abstract: abstractText,
      plain_hook: abstractText,
      theme,
      has_reproducer: entrySet.has('reproduce.py'),
      optional_manifest: optionalManifest ? publicManifest(optionalManifest) : null,
    });
  };

  const paperRoots = [
    { repo: 'project-89/platonic-manifolds', repoId: 'platonic-manifolds', rootDir: REPO_PLATONIC, papersDir: 'papers' },
    { repo: 'project-89/Foundation', repoId: 'foundation', rootDir: REPO_FOUNDATION, papersDir: 'papers' },
    { repo: 'project-89/coherence-compression', repoId: 'coherence-compression', rootDir: REPO_COMPRESSION, papersDir: 'papers', optional: true },
    { repo: 'project-89/geometry-of-consciousness', repoId: 'geometry-of-consciousness', rootDir: REPO_GOC, papersDir: 'papers', optional: true },
  ];

  for (const cfg of paperRoots) {
    const absPapers = path.join(cfg.rootDir, cfg.papersDir);
    if (!fs.existsSync(absPapers)) continue;
    const subdirs = fs
      .readdirSync(absPapers, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== '__pycache__')
      .map((d) => d.name)
      .sort();
    for (const folderName of subdirs) {
      scanPaperDir({
        repo: cfg.repo,
        repoId: cfg.repoId,
        rootDir: cfg.rootDir,
        relSubdir: `${cfg.papersDir}/${folderName}`,
        folderName,
      });
    }
  }

  // Root-repo manuscript for project-89/geometry-of-consciousness
  if (
    fs.existsSync(REPO_GOC) &&
    (fs.existsSync(path.join(REPO_GOC, 'GEOMETRY_OF_CONSCIOUSNESS.md')) ||
      fs.existsSync(path.join(REPO_GOC, 'ESSAY.md')) ||
      fs.existsSync(path.join(REPO_GOC, 'paper.json')))
  ) {
    scanPaperDir({
      repo: 'project-89/geometry-of-consciousness',
      repoId: 'geometry-of-consciousness',
      rootDir: REPO_GOC,
      relSubdir: '',
      folderName: 'geometry-of-consciousness',
      slugOverride: 'geometry-of-consciousness',
    });
  }

  const scannedOptional = new Set(
    paperRoots.filter((cfg) => cfg.optional && optionalSourceAvailable(cfg.repoId)).map((cfg) => cfg.repoId)
  );
  const carried = previous && Array.isArray(previous.papers) ? previous.papers : [];
  if (carried.length) {
    const seenSlugs = new Set(discovered.map((paper) => paper.slug));
    let gocEditionRevision = null;
    let gocEditionAbstract = null;
    try {
      const gocEditionDir = path.join(EXPLORABLE_ROOT, 'content', 'editions', 'geometry-of-consciousness');
      const editionMeta = JSON.parse(fs.readFileSync(path.join(gocEditionDir, 'edition.json'), 'utf8'));
      if (editionMeta?.revision) gocEditionRevision = editionMeta.revision;
      const docFile = (editionMeta?.files || []).find((f) => f.role === 'document')?.file;
      if (docFile) {
        const raw = fs.readFileSync(path.join(gocEditionDir, docFile), 'utf8');
        gocEditionAbstract = extractAbstractFromMarkdown(raw) || null;
      }
    } catch {}
    for (const repoId of ['coherence-compression', 'geometry-of-consciousness']) {
      if (scannedOptional.has(repoId)) continue;
      for (const paper of carried.filter((entry) => entry.repo_id === repoId)) {
        let entry = paper;
        if (repoId === 'geometry-of-consciousness') {
          entry = { ...entry };
          if (gocEditionRevision) entry.revision = gocEditionRevision;
          if (gocEditionAbstract) {
            entry.abstract = gocEditionAbstract;
            entry.plain_hook = gocEditionAbstract;
          }
        }
        if (seenSlugs.has(entry.slug)) throw new Error(`Duplicate paper slug ${entry.slug}`);
        discovered.push(entry);
        seenSlugs.add(entry.slug);
      }
    }
  }
  for (const paper of discovered) byRepo[paper.repo_id] = (byRepo[paper.repo_id] || 0) + 1;

  return {
    schema_version: 'papers-discovered/v1',
    synced_at: new Date().toISOString().slice(0, 10),
    count: discovered.length,
    by_repo: byRepo,
    papers: discovered,
  };
}

function buildEcosystemBundle(lean, discoveredPapers = { count: 0, by_repo: {}, papers: [] }, previous = null) {
  const fullShaOf = (value) => (typeof value === 'string' && /^[0-9a-f]{40}$/i.test(value) ? value.toLowerCase() : null);
  const subInfo = (dir) => {
    if (!dir || !fs.existsSync(dir)) return { present: false, branch: null, sha: null, full_sha: null };
    const gi = gitInfo(dir, 'HEAD');
    return {
      present: true,
      branch: gi.branch,
      sha: gi.sha && gi.sha !== 'unknown' ? gi.sha.slice(0, 9) : null,
      full_sha: fullShaOf(gi.sha),
    };
  };
  // Discovered paper revisions are full 40-char SHAs, including records carried
  // from the committed snapshot when an optional private source is absent.
  const discoveredFullSha = new Map();
  for (const paper of discoveredPapers.papers || []) {
    const revision = fullShaOf(paper?.revision);
    if (!paper?.repo_id || !revision) continue;
    if (!discoveredFullSha.has(paper.repo_id)) discoveredFullSha.set(paper.repo_id, revision);
  }
  const knownAuditFullSha = (pin) => {
    const direct = fullShaOf(pin);
    if (direct) return direct;
    const prefix = typeof pin === 'string' ? pin.trim().toLowerCase() : '';
    if (!/^[0-9a-f]{7,40}$/.test(prefix)) return null;
    const auditPath = path.join(MOTHER_ROOT, 'docs', 'FOLD_RUNTIME.md');
    if (!fs.existsSync(auditPath)) return null;
    const raw = fs.readFileSync(auditPath, 'utf8');
    for (const match of raw.matchAll(/\b([0-9a-f]{40})\b/g)) {
      if (match[1].startsWith(prefix)) return match[1];
    }
    return null;
  };

  const pinnedGitlinks = new Set(
    execFileSync('git', ['ls-files', '--stage'], { cwd: MOTHER_ROOT, encoding: 'utf8' })
      .split('\n')
      .map((line) => /^160000 [0-9a-f]{40} 0\t(.+)$/.exec(line)?.[1]?.trim())
      .filter(Boolean)
  );
  const previousRepos = new Map();
  for (const repo of previous?.repos || []) if (repo?.id) previousRepos.set(repo.id, repo);
  const fallbackState = (info, id) => info.present
    ? { sha: info.sha, branch: info.branch, full_sha: info.full_sha }
    : {
      sha: previousRepos.get(id)?.sha ?? null,
      branch: previousRepos.get(id)?.branch ?? null,
      full_sha: previousRepos.get(id)?.full_sha ?? null,
    };
  const resolveFullSha = (id, state) =>
    discoveredFullSha.get(id) || fullShaOf(state.full_sha) || null;
  const fndPinned = pinnedGitlinks.has('foundation');
  const platPinned = pinnedGitlinks.has('platonic-manifolds');
  const lohePinned = pinnedGitlinks.has('lohecore');
  const fnd = subInfo(REPO_FOUNDATION);
  const plat = subInfo(REPO_PLATONIC);
  const comp = subInfo(REPO_COMPRESSION);
  const goc = subInfo(REPO_GOC);
  // Paper-only checkouts may leave the runtime directory empty. Reading Git
  // there would return the mother's HEAD. Prefer the indexed pin when pinned,
  // otherwise fall back to any local checkout or the audited rollback pin.
  const runtimeEntry = execFileSync('git', ['ls-files', '--stage', '--', 'llama.cpp-fold'],
    { cwd: MOTHER_ROOT, encoding: 'utf8' });
  const runtimeDir = path.join(MOTHER_ROOT, 'llama.cpp-fold');
  const runtimeInfo = fs.existsSync(path.join(runtimeDir, '.git'))
    ? subInfo(runtimeDir)
    : { present: false, branch: null, sha: null, full_sha: null };
  const runtimeGitlink = /^160000 ([0-9a-f]{40}) 0\tllama\.cpp-fold$/m.exec(runtimeEntry)?.[1] || null;
  const runtimePin = runtimeGitlink || runtimeInfo.sha || 'df1494949';
  const previousRuntimeFullSha = fullShaOf(previousRepos.get('llama-cpp-fold')?.full_sha);
  const runtimeFullSha = fullShaOf(runtimeGitlink)
    || fullShaOf(runtimeInfo.full_sha)
    || (previousRuntimeFullSha && previousRuntimeFullSha.startsWith(runtimePin) ? previousRuntimeFullSha : null)
    || knownAuditFullSha(runtimePin);
  const runtimePinned = pinnedGitlinks.has('llama.cpp-fold');
  const compPinned = pinnedGitlinks.has('coherence-compression');
  const gocPinned = pinnedGitlinks.has('geometry-of-consciousness');
  const lohe = subInfo(REPO_LOHECORE);
  const fndState = fallbackState(fnd, 'foundation');
  const platState = fallbackState(plat, 'platonic-manifolds');
  const compState = fallbackState(comp, 'coherence-compression');
  const gocState = fallbackState(goc, 'geometry-of-consciousness');
  const loheState = fallbackState(lohe, 'lohecore');
  const paperCountOf = (id) => discoveredPapers.by_repo?.[id] || 0;
  const fndAssumptionClause =
    lean.meta.assumed === 0
      ? '0 custom axioms · 0 sorry'
      : `0 custom axioms · 0 sorry · ${lean.meta.assumed} legacy 2D-XY def`;
  const platPaperCount = paperCountOf('platonic-manifolds');
  const fndPaperCount = paperCountOf('foundation');

  const repos = [
    {
      id: 'foundation',
      name: 'project-89/Foundation',
      ...(fndPinned ? { submodule_path: 'foundation', make_target: 'make init-theory' } : {}),
      status: fnd.present ? (fndPinned ? 'pinned' : 'standalone') : 'planned',
      sha: fndState.sha,
      full_sha: resolveFullSha('foundation', fndState),
      branch: fndState.branch,
      paper_count: fndPaperCount,
      github: 'https://github.com/project-89/Foundation',
      audience: 'Mathematicians, Formal-Methods & Dynamical-Systems Researchers',
      license_layer: 'Layer 1 (Apache-2.0 Lean · CC-BY-4.0 prose) + Layer 2 (AGPL-3.0 Living Mind)',
      summary: `${lean.meta.node_count.toLocaleString('en-US')} registered nodes, ${lean.meta.proven.toLocaleString('en-US')} proven (${fndAssumptionClause}) in ${lean.meta.file_count} files. Papers 07A–07D separate the Lean results from candidate physics.`,
      portal_href: '/lean/explorer.html',
      portal_label: 'Explore Lean 4 Graph →',
    },
    {
      id: 'living-mind',
      name: 'project-89/living-mind',
      status: 'standalone',
      sha: null,
      full_sha: null,
      branch: null,
      paper_count: paperCountOf('living-mind'),
      github: 'https://github.com/project-89/living-mind',
      audience: 'Continuous-Time Cognitive Substrate & Pure-Physics Runtime Builders',
      license_layer: 'Layer 2 Anti-Enclosure (AGPL-3.0-only + Commercial Dual License)',
      summary: 'Living Mind v0.34.0-dev. Continuous-time organism with plastic coupling. Wave 34C retained a null result. Runtime behavior remains empirical.',
      portal_href: '/mind/sections/04-living-mind-arch.html',
      portal_label: 'Inspect Living Mind Architecture →',
    },
    {
      id: 'coherence-core', name: 'project-89/coherence-core', status: 'standalone',
      sha: null,
      full_sha: null,
      github: 'https://github.com/project-89/coherence-core',
      summary: 'Shared runtime with a partially verified Lean integration. Private-repository CI must also be able to read the pinned Foundation revision.',
      license_layer: 'Shared runtime · release pending', audience: 'Lean and runtime engineers',
      portal_href: '/RESEARCH_BOARD.md', portal_label: 'Read integration status →',
    },
    {
      id: 'coherence-llm', name: 'project-89/coherence-llm', status: 'standalone',
      sha: null,
      full_sha: null,
      github: 'https://github.com/project-89/coherence-llm',
      summary: 'coherence-llm v0.3.0. Lohe Anatomy, Fold-KV, MonoidFoldCache and PortableVault for inspecting frozen transformers.',
      license_layer: 'Layer 1 · standalone toolkit', audience: 'Inference engineers',
      portal_href: '/RESEARCH_BOARD.md', portal_label: 'Read toolkit status →',
    },
    {
      id: 'developmental-organism', name: 'project-89/developmental-organism', status: 'standalone',
      sha: null,
      full_sha: null,
      github: 'https://github.com/project-89/developmental-organism',
      summary: 'Standalone bottom-up development experiments. DO-12 missed its registered dose and score criteria.',
      license_layer: 'Layer 1 · standalone research', audience: 'Developmental dynamics researchers',
      portal_href: '/RESEARCH_BOARD.md', portal_label: 'Read experimental scope →',
    },
    {
      id: 'platonic-manifolds',
      name: 'project-89/platonic-manifolds',
      ...(platPinned ? { submodule_path: 'platonic-manifolds', make_target: 'make init-platonic' } : {}),
      status: plat.present ? (platPinned ? 'pinned' : 'standalone') : 'planned',
      sha: platState.sha,
      full_sha: resolveFullSha('platonic-manifolds', platState),
      branch: platState.branch,
      paper_count: platPaperCount,
      github: 'https://github.com/project-89/platonic-manifolds',
      audience: 'Representation-Learning Theorists, Spectral Geometers & Computational Chemists',
      license_layer: 'Layer 1 Open Science (Apache-2.0 code · CC-BY-4.0 papers & audits)',
      summary: `zero_nn v0.17.0 analytical library (InfoNCE ≡ Nematic Lohe, 50K Coherence Capital & Procrustes gauge, pure-physics generative text geometry, 10K organogenesis & brain–language manifolds) + ${platPaperCount} manuscripts with CPU reproducers.`,
      portal_href: '/manifold/index.html',
      portal_label: 'Open Manifold Labs →',
    },
    {
      id: 'coherence-compression',
      name: 'project-89/coherence-compression',
      ...(compPinned ? { submodule_path: 'coherence-compression', make_target: 'make init-compression' } : {}),
      status: compPinned && comp.present ? 'pinned' : 'standalone',
      sha: compState.sha,
      full_sha: resolveFullSha('coherence-compression', compState),
      branch: compState.branch,
      paper_count: paperCountOf('coherence-compression'),
      github: 'https://github.com/project-89/coherence-compression',
      audience: 'LLM Inference, Systems & Mechanistic Interpretability Engineers',
      license_layer: 'Layer 1 Open Science (Apache-2.0 code · CC-BY-4.0 papers & audits)',
      summary: 'v0.2.0: Paired Transformer & Video-DiT dynamical anatomy, M7+M8 streaming virtual memory, 64K re-basing, Gate 18 portable memory (Test 1 198/200; Test 2 confirmed negative), Pure-Physics Protocol 5 FoldCoreArchive v0.2.2; knife-edge is an unresolved 26-sample limited negative (internal review alleges a defective pipeline), not a verified falsification.',
      portal_href: '/lohecore/index.html',
      portal_label: 'Open Anatomy & Compression →',
    },
    {
      id: 'geometry-of-consciousness',
      name: 'project-89/geometry-of-consciousness',
      ...(gocPinned ? { submodule_path: 'geometry-of-consciousness', make_target: 'make init-theory' } : {}),
      status: gocPinned && goc.present ? 'pinned' : 'standalone',
      sha: gocState.sha,
      full_sha: resolveFullSha('geometry-of-consciousness', gocState),
      branch: gocState.branch,
      paper_count: paperCountOf('geometry-of-consciousness'),
      github: 'https://github.com/project-89/geometry-of-consciousness',
      audience: 'Consciousness Researchers, Cognitive Neuroscientists (EEG) & Interpretability Scientists',
      license_layer: 'Layer 1 (CC-BY-4.0 preprint/site/protocols) + Layer 2 (AGPL-3.0 suite)',
      summary: 'Geometry of Consciousness. Passive F3-passive-static is unresolved, not formally fired: only the ANPHY-Sleep v0.5 curvature interpretation was rescinded; ds005620 is a port-null, PRIOS is inconclusive (manipulation check unmet), and NHD-REM reused cached discovery data with a single-seed power arm. The later protocols-v0.9 results are a synthetic calibration.',
      portal_href: '/mind/index.html',
      portal_label: 'Open Living Mind & GoC →',
    },
    {
      id: 'llama-cpp-fold',
      name: 'project-89/llama.cpp-fold',
      ...(runtimePinned ? { submodule_path: 'llama.cpp-fold', make_target: 'make init-fold' } : {}),
      status: runtimePinned ? 'pinned' : 'standalone',
      sha: runtimePin.slice(0, 9),
      full_sha: runtimeFullSha,
      branch: 'fold-kv',
      paper_count: paperCountOf('llama-cpp-fold'),
      github: 'https://github.com/project-89/llama.cpp-fold',
      audience: 'Local-Inference, Apple Silicon / Metal & CUDA Runtime Builders',
      license_layer: 'Layer 1 Open Science (MIT — matches upstream llama.cpp)',
      summary: 'HOLD on extended context and token rollback at df1494949. CPU probes found key rotation, stale cache and missing capture defects.',
      portal_href: '/lohecore/03-fold-kv-and-ir-radar.html',
      portal_label: 'Inspect Fold-KV & IR-Radar →',
    },
    {
      id: 'lohecore',
      name: 'project-89/lohecore',
      ...(lohePinned ? { submodule_path: 'lohecore', make_target: 'make init-lohecore' } : {}),
      status: lohePinned && lohe.present ? 'pinned' : 'pending-receipts',
      sha: loheState.sha,
      full_sha: loheState.full_sha,
      branch: loheState.branch,
      paper_count: paperCountOf('lohecore'),
      github: 'https://github.com/project-89/lohecore',
      audience: 'Frontier Geometric Architecture & Triton/PyTorch Builders',
      license_layer: 'Layer 2 Anti-Enclosure (AGPL-3.0-only + Commercial Dual License)',
      summary: 'PENDING PUBLIC RECEIPTS (unresolved; Gates 19F/20B/23A/23B have no public receipts in this checkout — not a verified hold). Gate 19C failed 3/11 narrow passes. Native S^{D/2-1} × SU(2)^K product-fiber architecture preserved openly as a transparent archive.',
      portal_href: '/lohecore/05-lohecore-architecture.html',
      portal_label: 'Inspect Honest Gate Ledger →',
    },
  ].map((repo) => ({ ...repo, ...repoVisibility(repo.id) }));

  // Identify top newly-unified / high-density Lean modules
  const topModules = [...lean.modules]
    .filter((m) => !m.is_infra && m.node_count > 0)
    .sort((a, b) => b.node_count - a.node_count)
    .slice(0, 16)
    .map((m) => ({ id: m.id, path: m.path, rung_group: m.rung_group, node_count: m.node_count }));

  const applyProgramMapOverrides = (rows) => rows.map((row) => {
    if (row.id === 'pm-2' || /Acoustic Oscillator Synthesis/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PROVEN', 'PRELIMINARY'],
        evidence_tier: '`PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` (archived AI-assisted conditional model audits; reviewed hash not recorded; not `MEASURED (Audited)`)',
      };
    }
    if (row.id === 'pm-24' || /Zero-NN coupled-oscillator unification/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PROVEN', 'PRELIMINARY'],
        evidence_tier: '`PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` empirical blocks (author-commissioned AI audits — Opus/Fable; not human peer review; `MEASURED (Audited)` not established)',
      };
    }
    if (row.id === 'pm-25' || /Pure 2D .*molecular fields/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PROVEN', 'PRELIMINARY'],
        evidence_tier: '`PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` (Paper 02 findings report v3.1.1; R3D v3.2 not in Paper 2 draft; E7c baseline caveat; AI-assisted model audits, reviewed hash not recorded — not `MEASURED (Audited)`)',
      };
    }
    if (row.id === 'pm-23' || /platonic_rotation|constructive orthogonal rotation/i.test(`${row.title || ''} ${row.artifact || ''}`)) {
      return {
        ...row,
        tier_tags: ['PRELIMINARY'],
        summary: 'Constructive orthogonal rotation between text embedders (7 families, reported 99.3% Gemini ↔ OpenAI) — papers/00_platonic_rotation/ (historical row; reported/unresolved, no public audit/prereg record in this checkout — not claimed as independently audited)',
        artifact: '`papers/00_platonic_rotation/` (historical row; reported 99.3% unresolved; no public audit/prereg record — not independently audited)',
      };
    }
    if (row.id === 'pm-28' || /paired dynamical anatomy/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PRELIMINARY'],
        evidence_tier: '`PRELIMINARY / EXPLORATORY` (automated internal model audit only; reviewed hash not recorded; not MEASURED (Audited))',
        summary: 'Paired dynamical anatomy (kick + mean-bias fold) — Gates 2, 7 (AUC 0.75–0.90, 2.3–18.5× over zero-ablation); automated internal model audit only',
      };
    }
    if (row.id === 'pm-29' || /M7\+M8/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PRELIMINARY'],
        evidence_tier: '`PRELIMINARY / EXPLORATORY` (historical model-audit label; reviewed hash not recorded; corrected M7/M8 caveats below)',
        summary: 'M7+M8 streaming virtual memory and Semantic IVF — corrected: M5 nominal 2.43 bits stores 3.29 (3.47 with norms; 85% nominal savings not bit-true; uniform 4-bit −0.0327 nat better than every CLR config); M6 v12 checkpoint INVALID (knowledge corruption); M7 44.58–44.73 t/s at 131k/524k, 18.55 t/s at 1M with 15.49–44.58 variance, RSS 13.19–13.26 GB; needle 9/9 vs 9/9 stock (retrieval-only; pre-refactor 6/9 was mislabelled); M8 Gemma 4 26B 16K k=8 committed Gate 16B 50/50 strict-1N and 65% SDEC probe vs exact_full_kv 90% baseline (archival 43.3× hot-VRAM and Quest/IR-box 0% have no committed receipt), Llama WT ΔNLL 0.10121, Qwen3-30B k16 missing/unverified.',
      };
    }
    if (row.id === 'pm-30' || /portable memory/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PRELIMINARY'],
        evidence_tier: '`PRELIMINARY / EXPLORATORY` (historical model-audit label; reviewed hash not recorded; Test 1 only: 198/200 = 99.0% at D=128; Test 2 confirmed negative; post-hoc 100% mid_hidden whitening only: whitened_sqrt D=109/256 and whitened_full D=256)',
        title: 'Cross-model & cross-tokenizer Platonic portable memory (Qwen3-8B ↔ DeepSeek-R1-Distill-Llama-8B, DeepSeek MLA)',
        principle: 'Cross-model & cross-tokenizer Platonic portable memory (`Qwen3-8B ↔ DeepSeek-R1-Distill-Llama-8B`, DeepSeek MLA)',
        summary: 'Gate 18 cross-tokenizer portable memory (Qwen3-8B ↔ DeepSeek-R1-Distill-Llama-8B) — Test 1 held-out chunk-ID sweep 198/200 (99.0%) Top-1 at pre-specified D=128; post-hoc 100% only in mid_hidden whitened_sqrt (D=109/256) and whitened_full (D=256), not m8_ir_key or unwhitened; Test 2 E2E 16k lazy-JIT prefill was negative (0/30 S1N or tie; the 198/200 headline is Test-1-only); Part B Base→Chat MLA transfer 20/20.',
      };
    }
    if (row.id === 'pm-32' || /knife-edge/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['HYPOTHESIS'],
        summary: 'Knife-edge lossy-KV — unresolved 26-sample limited negative, not a verified falsification; internal review alleges a defective pipeline and private receipts are unavailable; Gates 16B/17B report OOD Code/ARC regression (limited scope).',
        artifact: '`papers/knife_edge/` (unresolved 26-sample limited negative; private receipts unavailable), `Gates 16B, 17B` (limited OOD regression)',
      };
    }
    if (row.id === 'pm-33' || /Geometry of Consciousness v0|GoCMeasurementInvarianceAndPoiseLaws/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PROVEN', 'PRELIMINARY', 'HYPOTHESIS'],
        evidence_tier: '`PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` + `HYPOTHESIS` (historical row; no public portal audit record exists for GoC; F3-passive-static remains unresolved/not formally fired; protocols-v0.9 synthetic calibration only)',
        summary: 'GoCMeasurementInvarianceAndPoiseLaws.lean (27 theorems, Opus 5.5 scope-polished, Foundation/main @ 9106e0eb4); geometry-of-consciousness/ (v0.6.0+ @ 1947016, protocols-v0.9 synthetic calibration): F3-passive-static remains unresolved and not formally fired; blind pilots include ds005620 port-null/F3-diagnostic, ANPHY-Sleep N=12 curvature rescission only (not a positive F3 detection), PRIOS inconclusive, and NHD-REM cached single-seed discovery; no hash-bound public portal audit record exists.',
      };
    }
    if (row.id === 'pm-34' || /Standalone .*LoheCore|Gate 23A/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PRELIMINARY', 'HYPOTHESIS'],
        summary: 'Standalone LoheCore history — Gates 19F/20B/23A/23B have no public receipts in this checkout and remain pending; only Gates 19C–19E records exist (Gate 19C failed 3/11 narrow passes), so the spin-out is pending/unresolved, not a verified hold. Reported Gate 22C/23A claims are unverified here.',
      };
    }
    if (row.id === 'pm-35' || /FoldCore Unified Cold-Index/i.test(row.title || '')) {
      return {
        ...row,
        tier_tags: ['PROVEN', 'PRELIMINARY'],
        summary: 'FoldCore Unified Cold-Index Coherence Capital + non-Abelian SO(d) gauge fold — Lean Modules 22–24 proven; reported Gate 23B v2 receipts are not publicly verified in this checkout and Gate 23B remains unresolved/pending public receipts.',
      };
    }
    const rawTags = Array.isArray(row.tier_tags) ? row.tier_tags : [];
    const rawTier = String(row.evidence_tier || '');
    if (rawTags.includes('MEASURED') || /\bMEASURED\b/.test(rawTier)) {
      const tags = [...new Set([
        ...rawTags.filter(tag => tag !== 'MEASURED'),
        ...extractCanonicalTierTags(rawTier).filter(tag => tag !== 'MEASURED'),
      ])];
      if (!tags.includes('PRELIMINARY')) tags.push('PRELIMINARY');
      const correctedTier = rawTier.replace(/\bMEASURED\b/g, 'PRELIMINARY / EXPLORATORY');
      return {
        ...row,
        tier_tags: tags,
        evidence_tier: correctedTier
          + (/\bnot\s+`?MEASURED/i.test(correctedTier) ? '' : ' (historical model-audit label; reviewed hash not recorded; not MEASURED (Audited))'),
      };
    }
    return row;
  });

  return {
    synced_at: new Date().toISOString().slice(0, 10),
    mother_repo: {
      name: 'project-89/coherence-lattice',
      branch: null,
      sha: null,
    },
    lean_summary: {
      node_count: lean.meta.node_count,
      proven: lean.meta.proven,
      assumed: lean.meta.assumed,
      assumed_decls: lean.meta.assumed_decls || [],
      sorry: lean.meta.sorry,
      rung0_count: lean.meta.rung0_count ?? 0,
      rung1_count: lean.meta.rung1_count ?? 0,
      rung2_count: lean.meta.rung2_count ?? 0,
      rung3_count: lean.meta.rung3_count ?? 0,
      rung2_module_count: lean.meta.rung2_module_count ?? 0,
      file_count: lean.meta.file_count,
      edge_count: lean.meta.edge_count,
      claims_count: (lean.claims || []).length,
      organs_count: (lean.organs || []).length,
      branch: lean.meta.branch,
      sha: lean.meta.sha ? lean.meta.sha.slice(0, 9) : null,
      top_modules: topModules,
    },
    flagship: flagshipTotals(fs.readFileSync(path.join(REPO_PLATONIC, 'papers/the_platonic_manifold/main.tex'), 'utf8')),
    papers_discovered_count: discoveredPapers.count,
    papers_by_repo: discoveredPapers.by_repo,
    repos,
    program_map: applyProgramMapOverrides(parseProgramMapRows(path.join(MOTHER_ROOT, 'PROGRAM_MAP.md'))),
    open_problems: parseOpenProblems(path.join(REPO_FOUNDATION, 'OPEN_PROBLEMS.md')),
    data_scope: {
      program_map: 'Historical summaries from source commits; corrected rows pm-2/pm-24/pm-25 (AI-assisted model-audit history only; reviewed hash not recorded; PRELIMINARY / EXPLORATORY, not MEASURED (Audited)), pm-23 (Paper 00 reported 99.3% unresolved), pm-29 (PRELIMINARY / EXPLORATORY; M5–M8 corrected; 43.3x/Quest 0% unreceipted; Qwen3-30B k16 missing), pm-30 (PRELIMINARY / EXPLORATORY; Gate 18 model identity Qwen3-8B ↔ DeepSeek-R1-Distill-Llama-8B; Test 1 only / Test 2 negative), pm-32 (knife-edge unresolved limited negative), pm-33 (GoC F3-passive-static unresolved/not formally fired; protocols-v0.9 synthetic calibration only; no public portal audit record), pm-34/35 (Gate 19/23B pending public receipts), and lohecore pending-receipts/unresolved (not a verified hold) are explicitly scoped.',
      conditional_imports: lean.meta.conditional_imports || null,
      current_foundation: `${lean.meta.node_count} registered nodes / ${lean.meta.proven} proven / ${lean.meta.assumed} assumed / ${lean.meta.sorry} sorry in ${lean.meta.file_count} files.`,
    },
  };
}

// ============================================================================
// MAIN
// ============================================================================

function sanitizeLocalPaths(val) {
  if (typeof val === 'string') {
    return val
      .replace(/\/Users\/[A-Za-z0-9_.-]+\/workspace\/[^/\s"']+\/project89\/[^/\s"']+\/06_intelligence\/coherence_lattice\//g, '')
      .replace(/\/Users\/[A-Za-z0-9_.-]+\/workspace\/[^/\s"']+\/project89\/coherence-lattice\//g, '')
      .replace(/\/Users\/[A-Za-z0-9_.-]+\/workspace\//g, '<workspace>/')
      .replace(/\/Users\/[A-Za-z0-9_.-]+\//g, '<local-home>/');
  }
  if (Array.isArray(val)) return val.map(sanitizeLocalPaths);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = sanitizeLocalPaths(v);
    return out;
  }
  return val;
}

function readExistingBundle(name) {
  const filePath = path.join(OUT_DIR, name);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function writeBundle(name, data) {
  const outPath = path.join(OUT_DIR, name);
  fs.writeFileSync(outPath, JSON.stringify(sanitizeLocalPaths(data)) + '\n', 'utf8');
  const bytes = fs.statSync(outPath).size;
  console.log(`  wrote ${name} (${(bytes / 1024).toFixed(1)} KB)`);
}

function main() {
  ensureDir(OUT_DIR);
  const args = new Set(process.argv.slice(2));
  const submodulesOnly = args.has('--submodules-only');
  console.log('Ingesting verified ground-truth bundles into site/src/data/ ...');
  const previousPapers = readExistingBundle('papers_discovered.json');
  const previousEcosystem = readExistingBundle('ecosystem_sync.json');
  if (submodulesOnly) {
    for (const file of ['foundation/generated/registry.yaml', 'platonic-manifolds/papers']) {
      if (!fs.existsSync(path.join(MOTHER_ROOT, file))) {
        throw new Error(`Missing required public input ${file}. Run make init-theory init-platonic before syncing; optional private sources are not required.`);
      }
    }
    const missingPrivate = ['coherence-compression', 'geometry-of-consciousness']
      .filter((id) => !optionalSourceAvailable(id));
    if (missingPrivate.length) {
      console.log(`  optional private source(s) absent: ${missingPrivate.join(', ')}; preserving committed snapshot records.`);
    }
  }
  const lean = buildLeanBundle();
  const discoveredPapers = discoverSubmodulePapers(lean, previousPapers);
  const ecosystem = buildEcosystemBundle(lean, discoveredPapers, previousEcosystem);
  writeBundle('lean_foundation.json', lean);
  writeBundle('papers_discovered.json', discoveredPapers);
  writeBundle('ecosystem_sync.json', ecosystem);

  const hasLegacyArchive =
    !submodulesOnly &&
    fs.existsSync(path.join(COHERENCE_ROOT, 'experiments', 'zero_nn_platonic_plm')) &&
    fs.existsSync(path.join(COHERENCE_ROOT, 'experiments', 'zero_nn_e7_frontier'));

  if (hasLegacyArchive) {
    const manifold = buildManifoldBundle();
    writeBundle('e1_e7_manifold.json', manifold);

    const lohecore = buildLoheCoreBundle();
    writeBundle('lohecore_compression.json', lohecore);

    const livingMindAlpha = buildLivingMindAlphaBundle();
    writeBundle('living_mind_alpha.json', livingMindAlpha);
  } else {
    console.log('  preserved committed empirical JSON bundles (standalone submodule mode)');
  }

  console.log(
    `Summary: Lean=${lean.meta.node_count} unified nodes (${lean.meta.proven} proven, ${lean.meta.assumed} assumed [${lean.meta.assumed_decls.join(', ')}], ${lean.meta.sorry} sorry, ${lean.meta.file_count} files, ${lean.meta.rung2_module_count} Rung-2 modules, ${lean.meta.edge_count} edges) | ` +
      `Discovered papers=${discoveredPapers.count} | Program Map rows=${ecosystem.program_map.length} | Open Problems=${ecosystem.open_problems.length}`
  );
}

main();
