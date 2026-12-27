// An edition is a reviewed snapshot of a manuscript. It is independent of the
// software checkout, and is the only way a new paper can enter a release.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditClassification, auditHashStatus, claimsAcceptanceOrPeerReview, hasBlockingAudit, isHistoricalAudit, isHumanJournalApproval, legacy, manuscripts, publicSafeManifest, restricted, reviewedAuditHash, validatePaper } from './paper_manifest.mjs';
import { paperLocation, paperSource } from './paper_sources.mjs';

export const site = fileURLToPath(new URL('../', import.meta.url));
export const editions = path.join(site, 'content/editions');
export const preview = path.join(site, 'qa/artifacts/paper-preview');
export const sourceKey = m => m.repo + '/' + m.subpath;
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const readJSON = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
export const provenDeclarations = () => new Set(readJSON(path.join(site, 'src/data/lean_foundation.json'))
  .nodes.filter(n => n.kind === 'proven').map(n => n.decl));
const join = (...names) => names.filter(Boolean).join('/');
const revisionFormat = /^[\da-f]{40}$/;
const cleanPath = /^[\w-][\w.-]*(?:\/[\w-][\w.-]*)*$/;
const slugFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const maxSize = 96 * 1024 * 1024;
const editorialKeys = new Set([
  'status_label', 'status_class', 'license', 'credit', 'contributors', 'notices', 'private_source',
]);
const contributorKeys = new Set(['name', 'github', 'orcid', 'roles']);
const noticeKeys = new Set(['heading', 'body']);

function validateEditorialObject(editorial, label) {
  assert(editorial && typeof editorial === 'object' && !Array.isArray(editorial), 'Invalid ' + label);
  for (const key of Object.keys(editorial)) {
    assert(editorialKeys.has(key), 'Unexpected ' + label + ' field ' + key);
  }
  for (const key of ['status_label', 'status_class', 'license', 'credit']) {
    if (Object.hasOwn(editorial, key)) assert(typeof editorial[key] === 'string', 'Invalid ' + label + '.' + key);
  }
  if (Object.hasOwn(editorial, 'private_source')) {
    assert(typeof editorial.private_source === 'boolean', 'Invalid ' + label + '.private_source');
  }
  if (Object.hasOwn(editorial, 'contributors')) {
    assert(Array.isArray(editorial.contributors), 'Invalid ' + label + '.contributors');
    for (const person of editorial.contributors) {
      assert(person && typeof person === 'object' && !Array.isArray(person), 'Invalid ' + label + ' contributor');
      for (const key of Object.keys(person)) {
        assert(contributorKeys.has(key), 'Unexpected ' + label + ' contributor field ' + key);
      }
      assert(typeof person.name === 'string' && person.name.trim().length > 0, 'Invalid ' + label + ' contributor name');
      if (Object.hasOwn(person, 'github')) assert(typeof person.github === 'string', 'Invalid ' + label + ' contributor github');
      if (Object.hasOwn(person, 'orcid')) assert(typeof person.orcid === 'string', 'Invalid ' + label + ' contributor orcid');
      assert(Array.isArray(person.roles) && person.roles.every(role => typeof role === 'string'),
        'Invalid ' + label + ' contributor roles');
    }
  }
  if (Object.hasOwn(editorial, 'notices')) {
    assert(Array.isArray(editorial.notices), 'Invalid ' + label + '.notices');
    for (const notice of editorial.notices) {
      assert(notice && typeof notice === 'object' && !Array.isArray(notice), 'Invalid ' + label + ' notice');
      for (const key of Object.keys(notice)) assert(noticeKeys.has(key), 'Unexpected ' + label + ' notice field ' + key);
      assert(typeof notice.heading === 'string' && typeof notice.body === 'string', 'Invalid ' + label + ' notice');
    }
  }
}

// Editorial annotations belong to the portal record, never to preserved source
// bytes. Accept both a nested `editorial` object and the flattened top-level
// fields staged by earlier portal editions.
function validateEditorial(e) {
  if (Object.hasOwn(e, 'editorial')) validateEditorialObject(e.editorial, 'editorial');
  const topLevel = {};
  for (const key of editorialKeys) if (Object.hasOwn(e, key)) topLevel[key] = e[key];
  if (Object.keys(topLevel).length) validateEditorialObject(topLevel, 'editorial');
}

function sourceControlledEdition(e) {
  const { editorial, ...rest } = e;
  for (const key of editorialKeys) delete rest[key];
  return rest;
}

// Never check out a candidate, follow a symlink, compile TeX, import the
// reproducer or inspect uncommitted changes. A release always names Git bytes.
export function openSource(dir, revision = 'HEAD') {
  assert(fs.existsSync(path.join(dir, '.git')), 'Expected a separate Git repository');
  assert(revision === 'HEAD' || revisionFormat.test(revision), 'Use a full commit hash');
  const git = (...args) => execFileSync('git', ['--no-replace-objects', '-C', dir, ...args],
    { encoding:'buffer', maxBuffer:maxSize + 4096, stdio:['ignore','pipe','pipe'] });
  const sha = git('rev-parse', '--verify', revision + '^{commit}').toString().trim();
  assert(revision === 'HEAD' || sha === revision, 'Expected a commit');
  const names = git('ls-tree', '-rz', '--name-only', sha, '--', 'paper.json', 'papers')
    .toString().split('\0').filter(Boolean);
  const paths = new Set(names);
  function readBlob(file) {
    assert(cleanPath.test(file), 'Unsafe paper path');
    const line = git('ls-tree', '-lz', sha, '--', file).toString();
    const match = /^100(?:644|755) blob ([a-f0-9]{40}) +(\d+)\t([^\0]+)\0$/.exec(line);
    assert(match && match[3] === file, 'Missing or linked file ' + file);
    assert(Number(match[2]) <= maxSize && Number(match[2]) > 0, 'Empty or oversized file ' + file);
    return git('cat-file', 'blob', match[1]);
  }
  return { revision:sha, paths, readBlob };
}

// A contributor's extra working notes never become part of an agent feed.
export function publicManifest(m) {
  const pick = (o, keys) => Object.fromEntries(keys.filter(k => Object.hasOwn(o, k)).map(k => [k,o[k]]));
  const person = p => pick(p, ['name','github','orcid','roles']);
  return publicSafeManifest({
    ...pick(m, ['schema_version','slug','repo','subpath','title','version','date','status','license',
      'plain_hook','abstract','evidence_tiers','lean_theorems','reproducer','honest_negatives',
      'interactive_lab','pdf','manuscript','figures']),
    authors:m.authors.map(person), contributors:m.contributors.map(person),
    receipts:m.receipts.map(r => pick(r, ['path','sha256'])),
    audits:m.audits.map(a => pick(a, ['round','reviewer','verdict','path','kind','independence',
      'model','reviewer_model','prompt','prompt_sha256','prompt_note','provenance',
      'reviewed_manuscript_sha256','reviewed_sha256','reviewed_manuscript','reviewed_pdf_sha256',
      'reviewed_artifact','reviewed_revision','hash_status','historical','date','status','closure'])),
  });
}

function checkContent(file, bytes) {
  const prefix = bytes.subarray(0,12).toString('hex');
  if (/\.pdf$/i.test(file)) {
    assert(prefix.startsWith('255044462d') && bytes.subarray(-2048).includes('%%EOF'), 'Invalid PDF');
  } else if (/\.png$/i.test(file)) assert(prefix.startsWith('89504e470d0a1a0a'), 'Invalid PNG');
  else if (/\.jpe?g$/i.test(file)) assert(prefix.startsWith('ffd8ff'), 'Invalid JPEG');
  else if (/\.webp$/i.test(file)) assert(/^52494646.{8}57454250/.test(prefix), 'Invalid WebP');
  else {
    assert(bytes.length < 4 * 1024 * 1024, 'Provide a shorter text manuscript and a PDF');
    const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
    assert(!/[\0]|\/(?:Users|home)\/[^/]+\/|[A-Z]:\\Users\\/i.test(text), 'Binary manuscript or local path');
    assert(!/version https:\/\/git-lfs\.github\.com\/spec\/v1/.test(text), 'Unresolved LFS pointer');
  }
}

export function submissions(source, tree, proven, options = {}) {
  if (source.frozen) return [];
  const results = [];
  for (const name of tree.paths) {
    const where = paperLocation(source, name);
    if (!where) continue;
    const raw = tree.readBlob(name);
    const parsed = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(raw));
    if (restricted(parsed)) continue;
    const { subpath } = where;
    const assets = new Map();
    const readBlob = file => {
      if (!assets.has(file)) assets.set(file, tree.readBlob(file));
      return assets.get(file);
    };
    const repo = source.repo;
    const manifest = publicManifest(validatePaper(parsed, { repo, subpath, proven, readBlob,
      allowUnboundAutomated: Boolean(options.allowUnboundAutomated) }));
    const { slug } = manifest;
    const manuscript = manifest.manuscript || manuscripts.find(f => tree.paths.has(join(subpath, f)));
    assert(manuscript, 'Missing manuscript for ' + slug);
    const out = new Map();
    const add = (role, file) => {
      assert(!out.has(file), 'Duplicate paper file');
      const name = join(subpath, file);
      const bytes = readBlob(name);
      checkContent(file, bytes);
      out.set(file, bytes);
      return {role, file, path:name, bytes:bytes.length, sha256:digest(bytes)};
    };
    const files = [add('document', manuscript)];
    if (manifest.pdf) files.push(add('pdf', manifest.pdf));
    for (const f of manifest.figures ?? []) files.push(add('figure', f));
    const checks = [manifest.reproducer, ...manifest.audits.map(a => join(subpath,a.path))]
      .map(file => ({path:file,sha256:digest(readBlob(file))}));
    const record = { edition_schema:1, profile:'submission', slug, repo, subpath, revision:tree.revision,
      manifest_sha256:digest(raw), manifest, files, checks };
    results.push({record, assets:out});
  }
  return results;
}

function checkedBytes(root, file) {
  assert(cleanPath.test(file));
  const absolute = path.join(fs.realpathSync(root), file);
  assert(fs.realpathSync(absolute) === absolute && fs.statSync(absolute).isFile(), 'Linked file ' + file);
  return fs.readFileSync(absolute);
}

export function editionBytes(dir, entry) {
  return entry.public
    ? checkedBytes(path.join(site,'public'),entry.public.slice(1))
    : checkedBytes(dir, entry.file);
}

function makePromptResolver(e, dir, options) {
  if (typeof options.resolvePrompt === 'function') return options.resolvePrompt;
  const safeBytes = value => Buffer.isBuffer(value) ? value : (value == null ? null : Buffer.from(value));
  const readBlobFile = (readBlob, name) => {
    if (typeof name !== 'string' || !cleanPath.test(name)) return null;
    for (const candidate of [join(e.subpath, name), name]) {
      try {
        const found = readBlob(candidate);
        if (found != null) return safeBytes(found);
      } catch {}
    }
    return null;
  };
  const trees = [options.tree, options.sourceTree].filter(tree => tree && typeof tree.readBlob === 'function');
  const readers = [
    ...(typeof options.readBlob === 'function' ? [options.readBlob] : []),
    ...trees.map(tree => tree.readBlob.bind(tree)),
  ];
  const readFromRoot = name => {
    if (!options.root || typeof name !== 'string' || !cleanPath.test(name)) return null;
    try {
      const base = fs.realpathSync(options.root);
      for (const candidate of [join(e.subpath, name), name]) {
        const absolute = path.join(base, candidate);
        if (fs.existsSync(absolute) && fs.realpathSync(absolute) === absolute && fs.statSync(absolute).isFile()) {
          return fs.readFileSync(absolute);
        }
      }
    } catch {}
    return null;
  };
  const readFromDir = name => {
    if (typeof name !== 'string' || !cleanPath.test(name)) return null;
    try {
      const absolute = path.join(fs.realpathSync(dir), name);
      if (fs.existsSync(absolute) && fs.realpathSync(absolute) === absolute && fs.statSync(absolute).isFile()) {
        return fs.readFileSync(absolute);
      }
    } catch {}
    return null;
  };
  return name => {
    if (typeof name !== 'string' || !cleanPath.test(name)) return null;
    for (const readBlob of readers) {
      const found = readBlobFile(readBlob, name);
      if (found != null) return found;
    }
    return readFromRoot(name) ?? readFromDir(name);
  };
}

export function validateEdition(e, dir, proven, options = {}) {
  const {profile,repo,subpath,revision,files,slug} = e;
  assert(e.edition_schema === 1 && slugFormat.test(slug) && path.basename(dir) === slug, 'Invalid edition');
  const source = paperSource(repo);
  const where = paperLocation(source, join(subpath,'paper.json'));
  assert(source.repo === repo && where && where.subpath === subpath && revisionFormat.test(revision), 'Invalid source');
  validateEditorial(e);
  assert(!restricted(e) && !restricted(e.manifest), 'Held edition');
  assert(files?.length && files[0].role === 'document', 'Missing document');
  const promptResolver = makePromptResolver(e, dir, options);
  if (profile === 'archive') {
    assert(legacy.has(source.id + '/' + where.folder) && e.archive?.limitation && !e.manifest,
      'Only the original named papers may use archival metadata');
  } else {
    assert(profile === 'submission' && !source.frozen && !e.archive && /^[a-f0-9]{64}$/.test(e.manifest_sha256));
    const document = files.find(f => f.role === 'document');
    const m = validatePaper(e.manifest, {repo, subpath, proven, manuscriptSha256: document?.sha256,
      root: options.root, readBlob: options.readBlob, resolvePrompt: promptResolver});
    assert.deepEqual(publicManifest(m), publicManifest(e.manifest));
    assert.equal(m.slug, slug);
    assert(m.manuscript ? files[0].file === m.manuscript : manuscripts.includes(files[0].file), 'Unexpected document');
    assert.deepEqual(files.map(f => [f.role, f.file]), [
      ['document', files[0].file], ...(m.pdf ? [['pdf',m.pdf]] : []),
      ...(m.figures || []).map(f => ['figure',f]),
    ]);
    assert.deepEqual(e.checks.map(c => c.path), [m.reproducer, ...m.audits.map(a => join(subpath,a.path))]);
    assert(e.checks.every(c => /^[a-f0-9]{64}$/.test(c.sha256)));
    for (const audit of m.audits) {
      const reviewed = reviewedAuditHash(audit);
      if (auditHashStatus(audit) === 'not-recorded') {
        assert.equal(reviewed, null, 'hash_status not-recorded cannot include a reviewed manuscript hash');
      } else if (reviewed) {
        // Historical/superseded records keep their old reviewed bytes hash and
        // coexist with current records; only current governing audits must
        // match the edition document bytes.
        if (!isHistoricalAudit(audit)) {
          assert.equal(reviewed, document?.sha256,
            'Audit reviewed manuscript sha256 does not match the edition document');
        }
      }
    }
    const sourceTree = options.sourceTree || options.tree;
    if (sourceTree && typeof sourceTree.readBlob === 'function') {
      const readSource = candidate => {
        const found = sourceTree.readBlob(candidate);
        return Buffer.isBuffer(found) ? found : Buffer.from(found);
      };
      const rawSource = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(readSource(join(subpath, 'paper.json'))));
      const sourceManifest = publicManifest(validatePaper(rawSource, {repo, subpath, proven, readBlob: readSource}));
      assert.ok(compatibleSourceManifest(rawSource, sourceManifest, publicManifest(e.manifest), {
        readBlob: readSource, subpath,
      }), 'Edition audit enrichment is not confirmed by source provenance');
    }
  }
  const statusText = [e.status_label, e.editorial?.status_label].filter(Boolean).join(' ');
  const claimsAccepted = ['accepted', 'published'].includes(e.manifest?.status)
    || claimsAcceptanceOrPeerReview(statusText);
  if (claimsAccepted) {
    assert(!hasBlockingAudit(e.manifest?.audits || [], { manuscriptSha256: files[0]?.sha256 }),
      'Blocking NO-GO/HELD audit verdict cannot be presented as accepted/published');
    const humanApproval = (e.manifest?.audits || []).some(a => {
      try {
        return isHumanJournalApproval(a, null, { manuscriptSha256: files[0]?.sha256, resolvePrompt: promptResolver });
      } catch {
        return false;
      }
    });
    assert(humanApproval,
      'Accepted/published/peer-reviewed claims require an independent human/journal approval audit bound to the current manuscript');
  }
  const seen = new Set();
  for (const f of files) {
    assert(cleanPath.test(f.file) && !seen.has(f.file) && /^(?:[\w-][\w.-]*\.(?:md|tex|pdf|bib|json)|NOTICE|figures\/[\w-][\w.-]*\.(?:png|jpe?g|webp))$/i.test(f.file),
      'Unexpected reading copy ' + f.file);
    seen.add(f.file);
    if (f.source_sha256 != null) {
      assert(/^[a-f0-9]{64}$/.test(f.source_sha256), 'Invalid source_sha256 for ' + f.file);
      assert(f.path, 'source_sha256 requires a source path for ' + f.file);
    }
    if (f.derived != null) assert(typeof f.derived === 'boolean', 'Invalid derived flag for ' + f.file);
    if (f.derived === true) {
      assert(f.source_sha256 && f.source_sha256 !== f.sha256,
        'Derived reading copy must record its original source_sha256: ' + f.file);
    } else if (f.source_sha256 && f.source_sha256 !== f.sha256) {
      assert(false, 'Edited reading copy must be marked derived with source_sha256: ' + f.file);
    }
    if (f.public) assert(profile === 'archive' && /^\/papers\/[\w-]+\.pdf$/.test(f.public));
    if (f.role === 'typeset') assert(profile === 'archive' && slug === 'platonic-rotation' && !f.path);
    else if (['ledger','protocol','calibration','passive'].includes(f.role)) {
      assert(profile === 'archive' && source.rootPaper && cleanPath.test(f.path) && path.basename(f.path) === f.file);
    }
    else assert.equal(f.path, join(subpath,f.file));
    const bytes = editionBytes(dir, f);
    assert(f.bytes === bytes.length && f.sha256 === digest(bytes), 'Reading copy mismatch for ' + slug);
    checkContent(f.file, bytes);
  }
  return e;
}

// An overlay substitutes only the records explicitly staged for a preview.
// Identity is both the public slug and the source directory.
export function readEditions(proven, override, options = {}) {
  const bySource = new Map(), bySlug = new Map();
  for (const root of [editions, override].filter(Boolean)) {
    for (const name of fs.readdirSync(root).sort()) {
      if (name.startsWith('.')) continue;
      assert(slugFormat.test(name) && fs.lstatSync(path.join(root,name)).isDirectory(), 'Invalid edition directory');
      const dir = path.join(root, name);
      const e = validateEdition(JSON.parse(checkedBytes(dir,'edition.json')), dir, proven, options);
      const key = sourceKey(e);
      assert(!bySlug.has(name) || bySlug.get(name) === key, 'Another source owns ' + name);
      assert(!bySource.has(key) || bySource.get(key).record.slug === name, 'Changing an existing URL requires review');
      bySource.set(key, {record:e, dir});
      bySlug.set(name, key);
    }
  }
  return bySource;
}

const AUDIT_PROVENANCE_FIELDS = [
  'kind', 'independence', 'model', 'reviewer_model', 'prompt', 'prompt_sha256', 'prompt_note',
  'provenance', 'reviewed_manuscript_sha256', 'reviewed_sha256', 'reviewed_manuscript',
  'reviewed_pdf_sha256', 'reviewed_artifact', 'reviewed_revision', 'hash_status',
  'historical', 'date', 'status', 'closure',
];

const HUMAN_REVIEW_KIND_CLAIM = /\b(?:human|journal|editor|peer[\s_-]*review|referee)\b/i;
const AUTOMATED_REVIEW_KIND_CLAIM = /\b(?:automated|ai|model|llm)\b/i;
const INDEPENDENT_DECLARATION = /^\s*(?:independent|external)(?:\s+human(?:\s+peer)?\s+review)?\s*$/i;
const HASH_PROVENANCE_FIELDS = new Set(['reviewed_manuscript_sha256', 'reviewed_sha256', 'reviewed_pdf_sha256', 'reviewed_manuscript']);

function provenanceStrings(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(provenanceStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(provenanceStrings);
  return [];
}

function hashValues(value) {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object' && typeof value.sha256 === 'string') return [value.sha256];
  return [];
}

// Portal editions may carry reviewed-hash/provenance enrichment that a pinned
// source paper.json predates. Base audit fields must match the source; added
// enrichment must be confirmed by the source audit bytes and must never
// upgrade a legacy record to independent human review or invent prompt/review
// hashes.
function compatibleSourceManifest(rawSource, sourceManifest, edition, context = {}) {
  if (!rawSource || !sourceManifest || !edition) return false;
  const { audits: _sa, ...sourceRest } = sourceManifest;
  const { audits: editionAudits, ...editionRest } = edition;
  const stable = value => Array.isArray(value) ? value.map(stable)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))
      : value;
  if (JSON.stringify(stable(sourceRest)) !== JSON.stringify(stable(editionRest))) return false;
  const rawAudits = Array.isArray(rawSource.audits) ? rawSource.audits : [];
  if (!Array.isArray(editionAudits) || rawAudits.length !== editionAudits.length) return false;
  const readBlob = typeof context.readBlob === 'function' ? context.readBlob : null;
  const subpath = context.subpath || '';
  const readSourceFile = file => {
    if (!readBlob) return null;
    try {
      const bytes = readBlob(file);
      return bytes == null ? null : (Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes));
    } catch {
      return null;
    }
  };
  const resolvePromptBytes = name => {
    if (!readBlob || typeof name !== 'string' || !cleanPath.test(name)) return null;
    return readSourceFile(join(subpath, name)) ?? readSourceFile(name);
  };
  for (let i = 0; i < rawAudits.length; i++) {
    const raw = rawAudits[i], ed = editionAudits[i];
    if (!raw || !ed) return false;
    for (const key of Object.keys(raw)) {
      if (JSON.stringify(stable(raw[key])) !== JSON.stringify(stable(ed[key]))) return false;
    }
    const added = Object.keys(ed).filter(key => !Object.hasOwn(raw, key));
    for (const key of added) {
      if (!AUDIT_PROVENANCE_FIELDS.includes(key)) return false;
      const value = ed[key];
      if (key === 'kind') {
        const rawClass = auditClassification(raw);
        const edClass = auditClassification(ed);
        if (HUMAN_REVIEW_KIND_CLAIM.test(String(value))) {
          if (typeof raw.kind !== 'string' || !HUMAN_REVIEW_KIND_CLAIM.test(raw.kind)) return false;
          if (rawClass.negatedReview || edClass.negatedReview) return false;
        }
        if (AUTOMATED_REVIEW_KIND_CLAIM.test(String(value)) && !rawClass.automated
            && !rawClass.authorCompiled
            && !(typeof raw.kind === 'string' && AUTOMATED_REVIEW_KIND_CLAIM.test(raw.kind))) return false;
      } else if (key === 'independence') {
        if (INDEPENDENT_DECLARATION.test(String(value))
            && !(typeof raw.independence === 'string' && INDEPENDENT_DECLARATION.test(raw.independence))) return false;
      } else if (key === 'model' || key === 'reviewer_model') {
        const model = String(value).toLowerCase();
        const reviewer = String(raw.reviewer || '').toLowerCase();
        const auditText = (readSourceFile(join(subpath, raw.path)) || Buffer.alloc(0)).toString('utf8').toLowerCase();
        if (!model || (!reviewer.includes(model) && !model.includes(reviewer) && !auditText.includes(model))) return false;
      } else if (key === 'provenance') {
        const entries = provenanceStrings(value);
        if (!entries.length) return false;
        for (const entry of entries) {
          if (typeof raw.path !== 'string' || !entry.includes(raw.path)) return false;
        }
      } else if (key === 'prompt') {
        if (typeof value !== 'string' || !value) return false;
        const bytes = resolvePromptBytes(value);
        if (bytes == null) return false;
        if (!/^[a-f0-9]{64}$/.test(String(ed.prompt_sha256 || '').toLowerCase())) return false;
        if (digest(bytes) !== String(ed.prompt_sha256).toLowerCase()) return false;
      } else if (key === 'prompt_sha256') {
        if (!ed.prompt) return false;
        const bytes = resolvePromptBytes(ed.prompt);
        if (bytes == null) return false;
        if (!/^[a-f0-9]{64}$/.test(String(value).toLowerCase())) return false;
        if (digest(bytes) !== String(value).toLowerCase()) return false;
      } else if (HASH_PROVENANCE_FIELDS.has(key)) {
        const hashes = hashValues(value);
        if (!hashes.length || !hashes.every(hash => /^[a-f0-9]{64}$/.test(String(hash).toLowerCase()))) return false;
        const auditBytes = readSourceFile(join(subpath, raw.path));
        if (auditBytes == null) return false;
        const auditText = auditBytes.toString('utf8').toLowerCase();
        if (!hashes.every(hash => auditText.includes(String(hash).toLowerCase()))) return false;
      }
    }
  }
  return true;
}

export function verifyEditionSource(e, tree, proven) {
  assert.equal(tree.revision, e.revision);
  if (e.profile === 'submission') {
    const item = submissions(paperSource(e.repo), tree, proven, { allowUnboundAutomated: true })
      .find(c => c.record.slug === e.slug);
    const expected = sourceControlledEdition(e);
    if (expected.manifest) expected.manifest = publicManifest(expected.manifest);
    const sourceRecord = item?.record;
    assert.ok(sourceRecord, 'Source record no longer matches ' + e.slug);
    const { manifest: sourceManifest, ...sourceRest } = sourceRecord;
    const { manifest: expectedManifest, ...expectedRest } = expected;
    assert.deepEqual(sourceRest, expectedRest, 'Source record no longer matches ' + e.slug);
    const readBlob = tree.readBlob.bind(tree);
    if (expectedManifest) {
      const document = e.files.find(f => f.role === 'document');
      validatePaper(expectedManifest, { repo: e.repo, subpath: e.subpath, proven, readBlob,
        manuscriptSha256: document?.sha256 });
    }
    const rawManifest = JSON.parse(tree.readBlob(join(e.subpath, 'paper.json')).toString('utf8'));
    assert.ok(compatibleSourceManifest(rawManifest, sourceManifest, expectedManifest, {
      readBlob, subpath: e.subpath,
    }), 'Source record no longer matches ' + e.slug);
  }
  for (const f of e.files) {
    if (f.path) {
      const expectedSha = f.source_sha256 || f.sha256;
      assert.equal(digest(tree.readBlob(f.path)), expectedSha, 'Source mismatch ' + f.path);
    }
  }
}
