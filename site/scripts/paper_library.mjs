// The archive, reader, contributor brief and machine catalogue all describe
// the same edition, even when the accompanying software has a different pin.
import path from 'node:path';
import fs from 'node:fs';
import { readEditions, editionBytes, sourceKey } from './paper_editions.mjs';
import { TIERS, validatePaper, applyPaperMetadata, isHeld, publicSafeManifest, auditClassification,
  verdictStatus, supportsMeasuredAudit, isHumanJournalApproval, hasBlockingAudit,
  validateDisplayableAudit, publicRolesForPerson, claimsAcceptanceOrPeerReview } from './paper_manifest.mjs';
import { archiveNote, archiveAudits, sourceNote } from '../content/research/archive.mjs';
import { paperSource } from './paper_sources.mjs';

const fileURL = (base, f) => f.public || base + 'files/' + f.file;
const identity = p => {
  const owner = p.repo.split('/').pop();
  const parts = (p.repo_path || '').split('/').filter(Boolean);
  if (parts[0] === owner) parts.shift();
  return sourceKey({repo:p.repo,subpath:parts.join('/')});
};

function readingLinks(e) {
  const base = '/papers/' + e.slug + '/';
  const document = e.files[0];
  const pdf = e.files.find(f => /\.pdf$/i.test(f.file));
  const markdown = /\.md$/i.test(document.file);
  return {
    profile:e.profile,
    record:base+'edition.json',
    read:pdf ? fileURL(base,pdf) : markdown ? base+'read/' : fileURL(base,document),
    reader:markdown ? base+'read/' : null,
    source:fileURL(base,document),
    source_sha256:document.sha256,
    annotation:e.profile==='archive' ? sourceNote(document.sha256) : undefined,
    pdf:pdf ? fileURL(base,pdf) : null,
    typeset:pdf?.role === 'typeset',
    supplements:e.files.filter(f => ['notice','ledger','bibliography','protocol','passive','calibration'].includes(f.role))
      .map(f=>({role:f.role,url:fileURL(base,f),sha256:f.sha256})),
  };
}

// Older cards mix shell setup, links and reading instructions. Only offer a
// runnable command for an actual check, in the matching source checkout.
function archiveCommand(p) {
  const s = p.reproduce_cmd || '';
  if (!s || s.startsWith('#') || /\bcat (?:paper|INDEX|FINDINGS)/.test(s)) return '# See the original document for methods.';
  return s.split('\n').filter(line=>!line.startsWith('git clone ') && !/^cd (?:coherence-lattice\/|geometry-of-consciousness$)/.test(line)).join('\n');
}

function normaliseAudit(a) {
  if (!a || typeof a !== 'object') return a;
  const c = auditClassification(a);
  return { ...a, kind: a.kind ?? c.kind, independence: a.independence ?? c.independence };
}

function verdictCleared(a) {
  const { blocking, cleared, conditional } = verdictStatus(a);
  return cleared && !blocking && !conditional;
}

function auditPassLabelSupported(label, audits) {
  const models = [...String(label).matchAll(/\b(OPUS|FABLE|NEON|COLD NEON|ASTRA)\b/gi)].map(m => m[1].toLowerCase());
  const rounds = [...String(label).matchAll(/\bR(\d+)\b/gi)].map(m => Number(m[1]));
  const candidates = (audits || []).filter(verdictCleared);
  if (!candidates.length) return false;
  if (models.length) {
    const modelOk = candidates.some(a => models.some(model => {
      const hay = `${a.model || ''} ${a.reviewer_model || ''} ${a.reviewer || ''}`.toLowerCase();
      return hay.includes(model);
    }));
    if (!modelOk) return false;
  }
  if (rounds.length) {
    const roundOk = candidates.some(a => {
      const hay = `${a.round || ''} ${a.verdict || ''} ${a.path || ''}`;
      return rounds.some(round => new RegExp(`\\bR${round}\\b`, 'i').test(hay));
    });
    if (!roundOk) return false;
  }
  return true;
}

function normaliseStatusLabel(label, tiers, audits, auditSupported, humanApproved = false) {
  const base = (tiers || []).join(' · ');
  const original = typeof label === 'string' ? label : '';
  if (!original) return base;
  const claimsAudited = /\bAUDITED\b/i.test(original);
  const claimsModelPass = /\b(?:OPUS|FABLE|NEON|COLD NEON|ASTRA)\b[^·]*\bPASS\b/i.test(original);
  const claimsAccepted = claimsAcceptanceOrPeerReview(original);
  if (auditSupported && /NO PUBLIC AUDIT RECORD/i.test(original)
      && !claimsAudited && !claimsModelPass && !claimsAccepted) return base;
  if (!claimsAudited && !claimsModelPass && !claimsAccepted) return original;
  const supported = auditSupported && (!claimsAudited || audits.some(verdictCleared))
    && (!claimsModelPass || auditPassLabelSupported(original, audits))
    && (!claimsAccepted || humanApproved);
  return supported ? original : base;
}

function cleanFindingText(text) {
  return String(text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function executiveSummaryFindings(markdown) {
  const section = /^##\s+Plain-English Executive Summary[^\n]*\n([\s\S]*?)(?=^##\s)/mi.exec(markdown || '');
  if (!section) return [];
  const items = [];
  let current = null;
  for (const line of section[1].split(/\r?\n/)) {
    const start = /^(\d+)\.\s+(.+)$/.exec(line);
    if (start) {
      if (current) items.push(current);
      current = start[2];
    } else if (current && line.trim()) {
      current += ' ' + line.trim();
    } else if (current && !line.trim()) {
      items.push(current);
      current = null;
    }
  }
  if (current) items.push(current);
  return items.map(cleanFindingText).filter(Boolean);
}

// A submission's public summary should preserve positive findings alongside
// the mandatory honest negatives. Read the archived manuscript's own summary
// when present; fall back to an untruncated manifest abstract.
function submissionFindings(e, dir) {
  const m = e.manifest;
  const document = (e.files || []).find(f => f.role === 'document' && /\.md$/i.test(f.file));
  let text = '';
  if (document) {
    try { text = editionBytes(dir, document).toString('utf8'); } catch { text = ''; }
  }
  const positives = executiveSummaryFindings(text);
  if (!positives.length && typeof m.abstract === 'string' && m.abstract.trim() && !m.abstract.trim().endsWith('…')) {
    positives.push(cleanFindingText(m.abstract));
  }
  const findings = positives.filter(Boolean);
  for (const negative of m.honest_negatives || []) {
    if (!findings.includes(negative)) findings.push(negative);
  }
  return findings;
}

function newSubmission(e, findings) {
  const m = e.manifest;
  const {track} = paperSource(e.repo);
  const number = e.subpath.match(/\/(\d+[a-z]?)_/i)?.[1]?.toUpperCase();
  const label = number === '07' && e.repo === 'project-89/platonic-manifolds'
    ? 'Paper 07 (Manifold)' : number ? 'Paper '+number : 'Research';
  return {
    slug:e.slug,repo:e.repo,number:label,track,order:999,
    auto_discovered:true,subtitle:'',visual_caption:'An illustration of coupled oscillators. See the paper for the experiment.',
    plain_concepts:[
      {heading:'What the researchers asked',body:m.plain_hook},
      {heading:'How to check it',body:'Choose one claim. Find its comparison and the observations that would change the conclusion.'},
      {heading:'Where the result stops',body:m.honest_negatives[0] || 'Check the conditions of the test before applying the result to a different system.'},
    ],
    key_findings:findings?.length ? findings : m.honest_negatives,
  };
}

// Editorial metadata lives on the edition record, never in the preserved source
// bytes. Top-level fields override the archive record; nested `editorial` is
// accepted for editions staged before the schema was flattened.
function applyEditorial(p, e) {
  const nested = e.editorial && typeof e.editorial === 'object' && !Array.isArray(e.editorial)
    ? e.editorial : {};
  const source = { ...nested };
  for (const key of ['status_label','status_class','license','credit']) {
    if (e[key] != null) source[key] = e[key];
  }
  if (Array.isArray(e.contributors)) source.contributors = e.contributors;
  if (Array.isArray(e.notices)) source.notices = e.notices;
  if (typeof e.private_source === 'boolean') source.private_source = e.private_source;

  const editorial = {};
  if (typeof source.status_label === 'string') {
    editorial.status_label = source.status_label;
    p.status_label = source.status_label;
  }
  if (typeof source.status_class === 'string') {
    editorial.status_class = source.status_class;
    p.status_class = source.status_class;
  }
  if (typeof source.license === 'string') {
    editorial.license = source.license;
    p.license = source.license;
  }
  if (typeof source.credit === 'string') {
    editorial.credit = source.credit;
    p.credit = source.credit;
  }
  if (Array.isArray(source.contributors)) {
    editorial.contributors = source.contributors.map(publicRolesForPerson);
    p.contributors = editorial.contributors;
  }
  if (Array.isArray(source.notices)) {
    const notices = source.notices
      .filter(n => n && typeof n.heading === 'string' && typeof n.body === 'string')
      .map(({heading, body}) => ({ heading, body }));
    if (notices.length) {
      editorial.notices = notices;
      p.notices = notices;
    }
  }
  if (source.private_source === true) {
    editorial.private_source = true;
    p.private_source = true;
    // Never publish or infer a GitHub link for a private source repository.
    p.github_url = null;
    if (typeof p.bibtex === 'string') p.bibtex = p.bibtex.replace(/https?:\/\/github\.com\/[^\s}]+/g, '');
  }
  p.editorial = editorial;
}

export function collectLibrary({curated, discoveries, proven, overlay, synthesize}) {
  const snapshots = readEditions(proven,overlay);
  const indexed = new Map();
  for (const d of discoveries) {
    const key = sourceKey(d);
    if (indexed.has(key) || isHeld(d.folder_name) || isHeld(d.slug) || !snapshots.has(key)) {
      throw Error('Unregistered or duplicate source. Preview and stage the approved edition first.');
    }
    if (d.optional_manifest != null) {
      // Discovery manifests reflect pinned source paper.json files; legacy
      // automated audits may predate hash/provenance enrichment. The published
      // edition snapshot is validated strictly by readEditions above.
      const m = validatePaper(d.optional_manifest,{repo:d.repo,subpath:d.subpath,proven,allowUnboundAutomated:true});
      const published = snapshots.get(key).record;
      if (published.profile !== 'submission' || published.slug !== m.slug || m.slug !== d.slug) {
        throw Error('Review the new submission before advancing its software pin');
      }
    }
    indexed.set(key,d);
  }
  const pages = new Map();
  for (const page of curated) {
    const key = identity(page);
    if (pages.has(key) || snapshots.get(key)?.record.slug !== page.slug) throw Error('Conflicting curated source for '+page.slug);
    pages.set(key,page);
  }
  // Preserve the order of earlier discoveries, then add independent repos.
  for (const key of new Set([...indexed.keys(),...snapshots.keys()])) {
    const {record:e,dir} = snapshots.get(key);
    const d = indexed.get(key);
    if (!pages.has(key)) {
      if (e.manifest) pages.set(key,newSubmission(e,submissionFindings(e,dir)));
      else if (d?.slug === e.slug) pages.set(key,synthesize(d,pages.size-curated.length));
      else throw Error('Missing archive description for '+e.slug);
    }
    const p = pages.get(key);
    // `revision` remains the edition revision used by page and source links.
    // The software pin discovered for the repo is recorded separately.
    const sourceRevision = d?.revision || p.source_revision || p.revision || e.revision;
    p.source_revision = sourceRevision;
    p.edition_revision = e.revision;
    p.github_url = ['https://github.com',e.repo,'tree',e.revision,e.subpath].filter(Boolean).join('/');
    p.revision = e.revision;
    if (e.manifest) applyPaperMetadata(p,e.manifest,e.revision);
    else {
      const a = e.archive;
      Object.assign(p,{date:a.date,version:a.version,license:a.license,credit:a.credit,
        honest_negatives:[a.limitation],reproduce_cmd:archiveCommand(p)});
    }
    p.archive = archiveNote(p);
    if (e.archive) p.archive.kind = e.archive.kind;
    p.audits = (p.audits || []).map(normaliseAudit);
    p.archiveAudits = archiveAudits(p.slug).map(a => {
      // Archive audits may declare hash_status: "not-recorded"; validate that
      // they remain displayable without ever synthesizing reviewed bytes.
      validateDisplayableAudit(a);
      return normaliseAudit(a);
    });
    p.reading = readingLinks(e);
    p.pdf_url = p.reading.pdf || '';
    const curatedStatusLabel = p.status_label;
    const curatedStatusClass = p.status_class;

    // Aggregate every recorded paper tier: curated/manifest/discovery tiers,
    // key findings, and archive card evidence. The selected card rows are
    // highlights, not the paper's complete evidence record.
    const found = new Set();
    const addTier = tier => { if (TIERS.has(tier)) found.add(tier); };
    for (const tier of Array.isArray(p.evidence_tiers) ? p.evidence_tiers : []) addTier(tier);
    for (const row of p.archive.evidence) addTier(row.tier);
    for (const finding of p.key_findings || []) {
      const value = String(finding || '').trim();
      for (const tier of TIERS.keys()) {
        if (value === tier || value.startsWith(tier + ' ·') || value.startsWith(tier + ':') || value.startsWith(tier + ' -')) {
          addTier(tier);
          break;
        }
      }
    }
    if (/^\s*PROVEN\b/i.test(String(p.core_equation_badge || '')) || p.core_equation_badge_class === 'proven') {
      addTier('PROVEN (Lean 4)');
    }

    // Separate public audit record availability from tier support. A record
    // only supports MEASURED (Audited) / accepted when it is complete, cleared,
    // non-conditional and hash-bound to the current manuscript bytes. Archive
    // audits with hash_status "not-recorded" stay linked but do not count.
    const currentSha = p.reading.source_sha256;
    const allAudits = [...(p.audits || []), ...(p.archiveAudits || [])];
    const auditRecordsAvailable = allAudits.length > 0;
    const auditSupported = auditRecordsAvailable
      && !hasBlockingAudit(allAudits, { manuscriptSha256: currentSha })
      && allAudits.some(a => {
        try {
          return supportsMeasuredAudit(a, null, { manuscriptSha256: currentSha })
            || isHumanJournalApproval(a, null, { manuscriptSha256: currentSha });
        } catch {
          return false;
        }
      });
    const humanApproved = auditRecordsAvailable
      && !hasBlockingAudit(allAudits, { manuscriptSha256: currentSha })
      && allAudits.some(a => {
        try {
          return isHumanJournalApproval(a, null, { manuscriptSha256: currentSha });
        } catch {
          return false;
        }
      });
    let downgradedMeasured = false;
    let evidence = p.archive.evidence.map(row => {
      if (row.tier === 'MEASURED (Audited)' && !auditSupported) {
        downgradedMeasured = true;
        return {...row, tier: 'PRELIMINARY / EXPLORATORY',
          scope: `${row.scope.replace(/\s*\(public audit record\)\s*$/i, '')} (no hash-bound audit record; downgraded)`};
      }
      return {...row};
    });
    if (found.has('MEASURED (Audited)') && !auditSupported) {
      downgradedMeasured = true;
      found.delete('MEASURED (Audited)');
      addTier('PRELIMINARY / EXPLORATORY');
    }
    for (const row of evidence) addTier(row.tier);
    const present = new Set(evidence.map(row => row.tier));
    const tierScope = tier => ({
      'PROVEN (Lean 4)': 'Lean 4 formal results',
      'ALGEBRAIC IDENTITY': 'Algebraic identity',
      'MEASURED (Audited)': 'Empirical measurements (public audit record)',
      'PRELIMINARY / EXPLORATORY': 'Exploratory findings',
      'HYPOTHESIS': 'Working hypothesis',
      'FALSIFIED / RETIRED': 'Retired or falsified claims',
    })[tier] || 'Paper-wide evidence';
    for (const tier of TIERS.keys()) {
      if (found.has(tier) && !present.has(tier)) {
        evidence.push({scope: tierScope(tier), tier});
        present.add(tier);
      }
    }
    evidence.sort((a, b) => [...TIERS.keys()].indexOf(a.tier) - [...TIERS.keys()].indexOf(b.tier));
    p.archive.evidence = evidence;
    p.evidence_tiers = [...new Set(evidence.map(row => row.tier))];
    if (!auditSupported && Array.isArray(p.key_findings)) {
      p.key_findings = p.key_findings.map(finding => {
        const value = String(finding || '');
        if (!/^MEASURED\s*\(Audited\)\s*[·:–-]\s*/i.test(value)) return finding;
        return value
          .replace(/^MEASURED\s*\(Audited\)\s*[·:–-]\s*/i, 'PRELIMINARY / EXPLORATORY · ')
          .replace(/\s+$/, '') + ' (no hash-bound audit record; downgraded)';
      });
    }

    p.status_label = normaliseStatusLabel(curatedStatusLabel, p.evidence_tiers, allAudits, auditSupported, humanApproved);
    p.status_class = curatedStatusClass || TIERS.get(p.evidence_tiers[0]);
    if (p.status_class === 'measured' && !auditSupported) p.status_class = 'preliminary';
    if (!curatedStatusLabel || (downgradedMeasured && /MEASURED/i.test(curatedStatusLabel))
        || (curatedStatusLabel && p.status_label === p.evidence_tiers.join(' · '))) {
      p.status_label = p.evidence_tiers.join(' · ');
    }
    p.has_reproducer = Boolean(p.reproducer ||
      (typeof p.reproduce_cmd === 'string' && p.reproduce_cmd.trim() && !p.reproduce_cmd.trim().startsWith('#')));
    p.has_receipts = Array.isArray(p.receipts) && p.receipts.length > 0;
    p.audit_records_available = auditRecordsAvailable;
    p.audit_records_support_measured = auditSupported;
    applyEditorial(p, e);
    p.contributors = (p.contributors || []).map(publicRolesForPerson);
    if (p.editorial && Array.isArray(p.editorial.contributors)) {
      p.editorial.contributors = p.editorial.contributors.map(publicRolesForPerson);
    }
    p.status_label = normaliseStatusLabel(p.status_label, p.evidence_tiers, allAudits, auditSupported, humanApproved);
    if (p.status_class === 'measured' && !auditSupported) p.status_class = 'preliminary';
  }
  return {snapshots,papers:[...pages.values()]};
}

export function writeLibrary(dist, papers, snapshots) {
  // The sync file tracks software gitlinks. Public discovery and repository
  // counts must also include editions from independent paper releases.
  const ecosystem = path.join(dist,'data/ecosystem_sync.json');
  const eco = JSON.parse(fs.readFileSync(ecosystem,'utf8'));
  const ecoRepos = new Map();
  for (const repo of eco.repos || []) {
    if (repo.id) ecoRepos.set(repo.id, repo);
    if (repo.name) ecoRepos.set(repo.name, repo);
  }
  const counts = {}, publishedPapers = [];
  for (const p of papers) {
    const {record:e,dir} = snapshots.get(identity(p));
    const owner = paperSource(e.repo);
    const id = owner.id === 'llama.cpp-fold' ? 'llama-cpp-fold' : owner.id;
    counts[id] = (counts[id] || 0) + 1;
    const ecoRepo = ecoRepos.get(id) || ecoRepos.get(e.repo);
    const ecoSha = ecoRepo?.sha || null;
    let sourceRevision = p.source_revision || null;
    if (ecoSha) sourceRevision = sourceRevision && sourceRevision.startsWith(ecoSha) ? sourceRevision : ecoSha;
    sourceRevision = sourceRevision || e.revision;
    const pdf = e.files.find(f => /\.pdf$/i.test(f.file));
    publishedPapers.push({
      repo_id:id, repo:e.repo, revision:e.revision, source_revision:sourceRevision,
      edition_revision:e.revision, folder_name:path.basename(e.subpath) || id,
      subpath:e.subpath,slug:p.slug,title:p.title,github_url:p.github_url,abstract:p.tldr,
      plain_hook:p.plain_hook,theme:p.track,evidence_tiers:p.evidence_tiers,
      pdf_rel:pdf?.path || null,reading:p.reading,
      has_reproducer:Boolean(p.has_reproducer),has_receipts:Boolean(p.has_receipts),
      audit_records_available:Boolean(p.audit_records_available),
      audit_records_support_measured:Boolean(p.audit_records_support_measured),
      optional_manifest:e.manifest ? publicSafeManifest(e.manifest) : null,
    });
    const assets = e.files.map(f => {
      const url = fileURL('/papers/'+e.slug+'/',f);
      if (!f.public) {
        const target = path.join(dist,url);
        fs.mkdirSync(path.dirname(target),{recursive:true});
        fs.writeFileSync(target,editionBytes(dir,f));
      }
      return {...f,url};
    });
    const published = {
      ...e,title:p.title,files:assets,reading:p.reading,question:p.archive.question,
      evidence:p.archive.evidence,evidence_tiers:p.evidence_tiers,
      manifest:e.manifest ? publicSafeManifest(e.manifest) : e.manifest,
      publication_status:p.archive.publication_status,
      limitations:p.honest_negatives,source:p.private_source ? null : p.github_url,
      source_revision:sourceRevision,edition_revision:e.revision,
      has_reproducer:p.has_reproducer,has_receipts:p.has_receipts,
      audit_records_available:p.audit_records_available,
      audit_records_support_measured:p.audit_records_support_measured,
      editorial:p.editorial || {},
      access:p.private_source
        ? 'Local reading copy of a private source repository. No public GitHub source link is provided.'
        : 'Local reading copy. Access to code, reviews and raw data in the source repository may vary.',
      exhibit:p.interactive_exhibit?.href || null,participate:paperTasks(p),
    };
    fs.mkdirSync(path.dirname(path.join(dist,p.reading.record)),{recursive:true});
    fs.writeFileSync(path.join(dist,p.reading.record),JSON.stringify(published,null,2)+'\n');
  }
  eco.papers_by_repo = counts;
  eco.papers_discovered_count = papers.length;
  for (const repo of eco.repos) repo.paper_count = counts[repo.id] || 0;
  const leanPath = path.join(dist, 'data/lean_foundation.json');
  const lean = fs.existsSync(leanPath) ? JSON.parse(fs.readFileSync(leanPath, 'utf8')) : null;
  const priorScope = eco.data_scope && typeof eco.data_scope === 'object' ? eco.data_scope : {};
  eco.data_scope = {
    ...priorScope,
    // Preserve corrected program_map scope text produced by ingest; only fill
    // the default when the field is absent.
    program_map: priorScope.program_map
      || 'Historical summaries from source commits (e.g. 3,022 nodes / 532 files, 2,269 mathematics+unrooted, EXP-LP-001–045); not current Foundation totals.',
    historic_labels: priorScope.historic_labels
      || 'Program Map rows retain historical tier labels; current corrections are reflected in paper evidence tiers and explicit unresolved notices.',
    open_problems: priorScope.open_problems
      || 'Some entries quote archived registry snapshots; check current_foundation below.',
    current_foundation: lean?.meta ? {
      node_count: lean.meta.node_count,
      proven: lean.meta.proven,
      assumed: lean.meta.assumed,
      sorry: lean.meta.sorry,
      file_count: lean.meta.file_count,
      rung2_count: lean.meta.rung2_count,
      rung2_module_count: lean.meta.rung2_module_count,
      sha: lean.meta.sha,
    } : (priorScope.current_foundation ?? null),
  };
  fs.writeFileSync(ecosystem, JSON.stringify(eco)+'\n');
  const index = {schema_version:'papers-discovered/v1',synced_at:eco.synced_at,
    count:papers.length,by_repo:counts,papers:publishedPapers};
  fs.writeFileSync(path.join(dist,'data/papers_discovered.json'),JSON.stringify(index)+'\n');
}

export function paperTasks(p) {
  if (p.slug === 'geometry-of-consciousness' && p.reading?.supplements.some(f=>f.role==='calibration')) {
    return [
      {task:'Understand',prompt:'Explain what an untouched twin lets us measure. Why can the order of two touches seem to matter even in a linear system? Compare the preprint with the later ledger, including the sleep correction.'},
      {task:'Reproduce',prompt:'Check the files against the edition hashes. Recount the four checks from each simulation row. Then omit the order check. Which imitation gets through? Keep these synthetic runs separate from the human sleep results.'},
      {task:'Challenge',prompt:'Can you design a simpler system that would pass all four checks? Read the test protocol and the control runs, describe what would fool each check and name one observation that could prove you wrong.'},
      {task:'Extend',prompt:'Removing the variety check changes no decisions in the recorded runs. Propose a new control that only this check would reject. Specify what would count as failure before any trial.'},
    ];
  }
  const limit = p.honest_negatives?.[0];
  return [
    {task:'Understand',prompt:'Explain the question in plain language. Describe one observation that would answer it.'},
    {task:'Reproduce',prompt:p.has_reproducer
      ? (p.has_receipts
        ? 'Match the source revision and verify the receipt hashes. Inspect the reproducer before running it. Report the first mismatch.'
        : 'Inspect the public reproducer and source revision before running it. Confirm what inputs and outputs are available, then report the first mismatch.')
      : 'No public reproducer or pinned receipt list is recorded in the catalog. Trace one result to its methods and inputs; identify what cannot be repeated from public records.'},
    {task:'Challenge',prompt:limit ? 'Test the boundary of this result. '+limit : 'Which simpler explanation would produce the same result? Design a control for it.'},
    {task:'Extend',prompt:'Change one condition and keep the original comparison. Specify the result that would cause you to abandon your proposal.'},
  ];
}

export function editionPanel(p,esc) {
  const r=p.reading;
  const profile=r.profile==='archive';
  const href = (url,label,download=false) => `<a href="{{ROOT}}${esc(url)}"${download?' download':''}>${esc(label)}</a>`;
  const links = [
    ...(r.reader ? [href(r.reader,'Read online')] : []),
    ...(r.pdf ? [href(r.pdf,r.typeset?'Typeset PDF':'Download PDF',true)] : []),
    ...(r.source!==r.pdf ? [href(r.source,/\.tex$/i.test(r.source)?'TeX source':'Markdown source',true)] : []),
    ...r.supplements.map(f=>href(f.url,({ledger:'Claim ledger',notice:'Copyright notice',bibliography:'Bibliography',protocol:'Test protocol',passive:'Sleep analysis JSON',calibration:'Simulation runs JSON'})[f.role])),
    href(r.record,'Edition JSON'),
  ];
  const credit=profile ? esc(p.credit) : esc(p.authors.map(a=>a.name).join(', '));
  const notices = (p.notices || []).map(n => `<div class="edition-notice" role="note"><strong>${esc(n.heading)}</strong><p>${esc(n.body)}</p></div>`).join('');
  const sourceLine = p.private_source
    ? `<p>Source repository <code>${esc(p.repo)}</code> is private. This local archived copy is the authoritative public edition; no public GitHub blob or tree link is provided.</p>`
    : p.github_url
      ? `<p><a href="${esc(p.github_url)}">${esc(p.repo)} at ${esc(p.revision.slice(0,10))} ↗</a>${p.license==='CC-BY-4.0'?' · <a href="https://creativecommons.org/licenses/by/4.0/">Attribution 4.0 ↗</a>':''}</p>`
      : '';
  return `<section class="edition-panel" aria-labelledby="edition-heading">
    <p class="edition-overline">${profile?'Archive copy':'Author submission'} · ${esc(p.archive.kind)}</p>
    <h2 id="edition-heading">Read the evidence</h2>
    <p class="edition-credit">${credit} · ${esc(p.license)} · ${esc(p.version)}</p>
    ${notices ? `<div class="edition-notices" aria-label="Editorial notices">${notices}</div>` : ''}
    ${p.honest_negatives?.length ? `<p class="edition-boundary">${esc(p.honest_negatives[0])}</p>` : ''}
    <div class="edition-links">${links.join('')}</div>
    <details class="edition-details">
      <summary>Source and permissions</summary>
      <p>${profile?'This copy predates the submission registry. We have kept the original document and its credits. Its archive entry makes no claim of independent peer review.':'The authors supplied this status and audit record. Automated or internal audits are not independent human peer review; reproduction is a separate check.'}</p>
      ${r.typeset?'<p>The portal typeset the PDF from the original TeX. Its source file is preserved alongside it.</p>':''}
      <p>Read the local copy here. The owners may restrict access to their code and raw records.</p>
      ${sourceLine}
      <p>Original document SHA-256 <code>${esc(r.source_sha256)}</code></p>
    </details>
  </section>`;
}

export function participation(p,esc) {
  return `<section class="paper-inquiry" aria-labelledby="paper-inquiry-title" id="participate">
    <p class="edition-overline">For you or your agent</p>
    <h2 id="paper-inquiry-title">Take the next step</h2>
    <p>${esc(p.archive.question)}</p>
    <div class="paper-steps">
      ${paperTasks(p).map(({task,prompt})=>`<details>
        <summary>${task}</summary><p>${esc(prompt)}</p>
        <button type="button" class="copy-code-btn" data-brief="${task}" hidden>Copy agent prompt</button>
      </details>`).join('')}
    </div>
    <a class="study-link" href="{{ROOT}}/contribute/">Share a replication, correction or new question →</a>
  </section>`;
}

// The compact pack travels in one request. Keep every paper at the same
// level of detail. Never truncate a finding or quietly drop the last papers.
export function compactPaperFeed(intro, papers, outro, summarize) {
  const availability = p => [
    p.has_reproducer === undefined ? '' : p.has_reproducer ? 'reproducer: public' : 'reproducer: none public',
    p.has_receipts === undefined ? '' : p.has_receipts ? 'receipts: pinned' : 'receipts: none pinned',
  ].filter(Boolean).join(' · ');
  const tierLabels = p => {
    if (Array.isArray(p.evidence_tiers) && p.evidence_tiers.length) {
      return [...new Set(p.evidence_tiers)].filter(tier => TIERS.has(tier));
    }
    const status = p.status_label || '';
    return [...TIERS.keys()].filter(tier => status.includes(tier));
  };
  // Tier labels stay in their own field; non-tier prose in status_label is
  // rendered as explicit scope text instead of being folded into tiers.
  const scopeProse = p => {
    const status = p.status_label || '';
    const labels = tierLabels(p);
    const labelSet = new Set(labels.map(x => x.toUpperCase()));
    const parts = status.split(/\s*·\s*/).map(x => x.trim()).filter(Boolean);
    const extras = [];
    for (const part of parts) {
      const upper = part.toUpperCase();
      if (labelSet.has(upper)) continue;
      if (labels.some(label => upper === label.split('(')[0].trim().toUpperCase())) continue;
      if (!extras.includes(part)) extras.push(part);
    }
    const noticeText = [
      ...(Array.isArray(p.notices) ? p.notices.map(n => `${n?.heading || ''} ${n?.body || ''}`) : []),
      ...(Array.isArray(p.editorial?.notices) ? p.editorial.notices.map(n => `${n?.heading || ''} ${n?.body || ''}`) : []),
    ].join(' ');
    const combined = `${status} ${noticeText}`;
    const joined = extras.join(' · ');
    const audits = [...(Array.isArray(p.audits) ? p.audits : []),
      ...(Array.isArray(p.archiveAudits) ? p.archiveAudits : [])];
    const historicalReviewedHashes = audits.some(a => a
      && (a.historical === true || String(a.status || '').toLowerCase() === 'superseded')
      && (a.reviewed_manuscript_sha256 || a.reviewed_pdf_sha256 || a.reviewed_sha256));
    for (const [pattern, caveat] of [
      [/\bNO[- ]?GO\b/i, 'NO-GO audit open'],
      [/\bNO\s+R3\b|\bR3\s+(?:closure|audit)\b.*\b(?:absent|missing|not recorded|no)\b|\bno\s+R3\s+closure\b/i, 'no R3 closure'],
      [/\breviewed[- ]?(?:hash(?:es)?|sha256|bytes)\b/i, 'reviewed hashes historical (published bytes postdate audits)'],
    ]) {
      if (!pattern.test(joined) && pattern.test(combined)) extras.push(caveat);
      else if (pattern.source.includes('reviewed') && pattern.test(combined)
          && !/reviewed hashes historical/i.test(joined)) {
        if (!extras.some(item => item === caveat)) extras.push(caveat);
      }
    }
    if (historicalReviewedHashes && !extras.some(item => /reviewed hashes/i.test(item))) {
      extras.push('reviewed hashes historical (published bytes postdate audits)');
    }
    return [...new Set(extras)].join(' · ');
  };
  const evidenceLabel = p => {
    const tiers = tierLabels(p).join(' · ');
    const scope = scopeProse(p);
    return [tiers, scope ? `scope: ${scope}` : ''].filter(Boolean).join(' · ');
  };
  const formats = [
    p => [
      `### ${p.number} · ${p.title}`,
      `- \`/papers/${p.slug}/\` · ${evidenceLabel(p)}${availability(p) ? ' · ' + availability(p) : ''} · ${p.repo} @ ${p.edition_revision?.slice(0,9) || p.revision?.slice(0,9) || p.version}`,
      `- ${summarize(p.archive?.question || p.tldr)}`,
      '',
    ].join('\n'),
    p => {
      const scope = scopeProse(p);
      return `- /papers/${p.slug}/ · ${p.title} · ${tierLabels(p).join(' · ')}${scope ? ` · scope: ${scope}` : ''}`;
    },
    p => `- /papers/${p.slug}/ · ${evidenceLabel(p)}${availability(p) ? ' · ' + availability(p) : ''}`,
  ];
  for (const format of formats) {
    const text = [...intro,...papers.map(format),...outro].join('\n');
    if (Buffer.byteLength(text) <= 40 * 1024) return text;
  }
  // Even a bare list will eventually outgrow the pack. Keep the complete,
  // unabridged indexes in llms.txt and papers_catalog.json at every size.
  return [...intro,'See `/llms.txt` for every paper and its evidence labels.',...outro].join('\n');
}
