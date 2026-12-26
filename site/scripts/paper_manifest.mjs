import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const TIERS = new Map([
  ['PROVEN (Lean 4)', 'proven'],
  ['ALGEBRAIC IDENTITY', 'identity'],
  ['MEASURED (Audited)', 'measured'],
  ['PRELIMINARY / EXPLORATORY', 'preliminary'],
  ['HYPOTHESIS', 'hypothesis'],
  ['FALSIFIED / RETIRED', 'falsified'],
]);

export function isHeld(slug) {
  return /^(?:09[-_])?zero[-_]nn[-_]closed[-_]loop[-_]eeg[-_]language[-_]diffusion$/i.test(slug);
}

// Publication state belongs to the source team. A reference to an explicitly
// draft-only document is a mistake even in an otherwise approved manifest.
export function privatePaperFile(name) {
  return /(?:^|\/)(?:drafts?|private|held|embargoed|unverified)\//i.test(name)
    || /(?:^|[\/_.-])(?:drafts?|private|embargoed|unverified)(?:[\/_.-]|$)/i.test(name)
    || /(?:^|[\/_.-])held\.[^.]+$/i.test(name);
}

export function restricted(m) {
  return isHeld(m?.slug) || ['draft','held','embargoed','private','unverified'].includes(m?.status)
    || (m?.publish !== undefined && m.publish !== true);
}

export const manuscripts = ['MANUSCRIPT.md','main.tex','paper.md','GEOMETRY_OF_CONSCIOUSNESS.md','paper.tex'];

const AI_REVIEWER = /\b(?:Claude|Opus|Fable|Neon|Codex|GPT(?:-[\w.]+)?|Gemini|Astra|LLM|AI\s+model)\b/i;
const HUMAN_AUDIT_KIND = /\b(?:human|journal|editor|peer[\s_-]*review|referee)\b/i;
const NEGATED_REVIEW_KIND = /\b(?:not|non)[\s_-]+(?:human|peer|independent|journal|external)(?:[\s_-]+(?:peer)?[\s_-]*review)?\b|\bnot\s+peer\b/i;
const AUTHOR_COMPILED_KIND = /\bauthor[\s_-]*(?:compiled|summary)\b|\bsummary\b/i;
const AUTOMATED_KIND = /\b(?:automated|ai|model|llm)\b/i;
const JOURNAL_HUMAN_KIND = /\b(?:human[\s_-]*peer[\s_-]*review|human[\s_-]*review|journal[\s_-]*(?:decision|acceptance|review)|editor[\s_-]*(?:decision|acceptance|review)|independent\s+peer[\s_-]*review)\b/i;
const NOT_INDEPENDENT = /\b(?:internal|author[\s_-]+compiled|automated|model|not[\s_-]*independent|ai)\b/i;
const DECLARED_INDEPENDENT = /^\s*(?:independent|external)(?:\s+human(?:\s+peer)?\s+review)?\s*$/i;
const BLOCKING_VERDICT = /\b(?:NO[- ]?GO(?![A-Za-z])|ON\s+HOLD(?![A-Za-z])|HELD(?![A-Za-z-])|REJECT(?:ED)?\b|FAIL(?:ED)?\b|REVISE(?![A-Za-z]))/i;
const CLEARED_VERDICT = /\b(?:PASS|ACCEPT(?:ED)?|APPROVE(?:D)?|CLEAN|SIGN[- ]?OFF|RESOLVED|CLOSED)\b/i;
// A conditional/caveated PASS is not a cleared audit for MEASURED or
// accepted/publication purposes. Same-string "resolved/fixed/closed" wording
// never erases a NO-GO/HELD/REVISE blocker; only a later review can clear it.
const CONDITIONAL_VERDICT = /\b(?:conditional|with\s+(?:minor\s+)?caveats?|pending|unresolved|not\s+resolved)\b/i;

export function texTitle(raw) {
  const start = /\\title(?:\[[^\]]*\])?\s*\{/.exec(raw);
  if (!start) return '';
  const body = raw.slice(start.index + start[0].length);
  let depth = 1;
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\') { i++; continue; }
    if (body[i] === '{') depth++;
    if (body[i] === '}' && --depth === 0) {
      return body.slice(0, i).replace(/\\[vh]space\*?\s*\{[^{}]*\}|\\\\(?:\[[^\]]*\])?/g, ' ').trim();
    }
  }
  return '';
}

export function flagshipTotals(tex) {
  const rows = [...tex.matchAll(/^\\texttt\{[\w]+\.lean\}\s*&\s*(\d+)\s*&\s*(\d+)\s*&/gm)];
  const total = tex.match(/\\textbf\{Total \((\d+) Paper Modules\)\}\s*&\s*\\textbf\{(\d+)\}\s*&\s*\\textbf\{(\d+)\}/);
  const sum = col => rows.reduce((n, row) => n + Number(row[col]), 0);
  check(total && rows.length && rows.length === +total[1] && sum(1) === +total[2] && sum(2) === +total[3],
    'Flagship Lean module table missing or inconsistent');
  return { modules: rows.length, theorems: sum(1), nodes: sum(2) };
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}
function text(value, field) {
  check(typeof value === 'string' && value.trim() && !/[\x00-\x08\x0b\x0c\x0e-\x1f]|\{\{/.test(value), field);
  return value;
}
function array(value, field, required = false) {
  check(Array.isArray(value) && (!required || value.length > 0), field);
  return value;
}
function relative(value) {
  check(/^[\w-][\w.-]*(?:\/[\w-][\w.-]*)*$/.test(text(value, 'path')), `unsafe path ${value}`);
  return value;
}
function people(list, field) {
  for (const person of array(list, field, field === 'authors')) {
    text(person?.name, field);
    for (const role of array(person.roles, 'roles', true)) text(role, 'role');
    if (person.github != null && person.github !== '') check(/^[\w-]+$/.test(text(person.github, 'github')), 'github');
    if (person.orcid != null && person.orcid !== '') check(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(text(person.orcid, 'orcid')), 'orcid');
  }
}

// Classify an audit record without ever inferring human peer review from an
// unqualified "reviewer" field. Explicit kind/independence fields are honoured
// and validated; otherwise the reviewer string is inspected.
export function auditClassification(a) {
  const reviewer = String(a?.reviewer || '');
  const explicitKind = typeof a?.kind === 'string' && a.kind.trim() ? a.kind.trim() : '';
  const explicitIndependence = typeof a?.independence === 'string' && a.independence.trim()
    ? a.independence.trim() : '';
  const automatedReviewer = AI_REVIEWER.test(reviewer);
  const authorCompiled = AUTHOR_COMPILED_KIND.test(explicitKind) || AUTHOR_COMPILED_KIND.test(reviewer);
  const negatedHuman = NEGATED_REVIEW_KIND.test(explicitKind) || /\bnot\s+(?:a\s+)?(?:human\s+)?peer\s+review\b/i.test(reviewer);
  const negatedReview = negatedHuman || /\bnot[\s_-]+peer\b/i.test(explicitKind) || /\bnot\s+(?:a\s+)?peer\s+review\b/i.test(reviewer);
  const explicitAutomated = !authorCompiled && AUTOMATED_KIND.test(explicitKind);
  const kind = explicitKind || (authorCompiled ? 'author-compiled summary'
    : automatedReviewer ? 'automated model audit' : 'internal audit record');
  const automated = !authorCompiled && (explicitAutomated || automatedReviewer);
  const human = !authorCompiled && !negatedReview && !explicitAutomated
    && (explicitKind ? HUMAN_AUDIT_KIND.test(explicitKind) : HUMAN_AUDIT_KIND.test(reviewer));
  const independence = explicitIndependence || 'not stated — not independent human peer review';
  return { kind, independence, automated, human, authorCompiled, negatedReview };
}

export function verdictStatus(a) {
  const verdict = String(a?.verdict || '');
  const blocking = BLOCKING_VERDICT.test(verdict);
  const cleared = CLEARED_VERDICT.test(verdict);
  const conditional = CONDITIONAL_VERDICT.test(verdict);
  return { blocking, cleared: cleared && !blocking, conditional };
}

function chronologyKey(a, index) {
  const source = [a?.date, a?.round, a?.path].filter(Boolean).join(' ');
  const dm = /\b(\d{4}-\d{2}-\d{2})\b/.exec(source);
  const rm = /\bR(\d+)\b/i.exec(String(a?.round || ''));
  return { date: dm ? Date.parse(dm[1]) : null, round: rm ? Number(rm[1]) : -1, index };
}

// Sort by explicit date, then ISO date in round/path, then R-number, then
// original array order. Legacy no-date records keep their declared order unless
// another record carries a date.
export function chronologicalAudits(audits) {
  const entries = (audits || []).map((a, index) => ({ a, index, key: chronologyKey(a, index) }));
  const anyDate = entries.some(e => e.key.date != null);
  entries.sort((x, y) => {
    if (anyDate && x.key.date != null && y.key.date != null && x.key.date !== y.key.date) return x.key.date - y.key.date;
    if (anyDate && (x.key.date == null) !== (y.key.date == null)) return x.key.date == null ? -1 : 1;
    if (x.key.round !== -1 && y.key.round !== -1 && x.key.round !== y.key.round) return x.key.round - y.key.round;
    return x.index - y.index;
  });
  return entries.map(e => e.a);
}

function sha256Bytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

// Explicit historical audit support:
// - `historical: true` (or `status: "superseded"`) marks an audit of older
//   manuscript bytes. Its `reviewed_manuscript_sha256` may differ from the
//   current bytes; record the old revision in `reviewed_revision` and any
//   reviewed PDF bytes in `reviewed_pdf_sha256`.
// - `hash_status: "not-recorded"` + `reviewed_artifact` records an archive
//   audit whose reviewed bytes hash was never recorded. It is listed but never
//   counts as hash-bound support for MEASURED or accepted/published.
// - Current governing records (not historical) must bind the current bytes.
export function isHistoricalAudit(a) {
  return Boolean(a && (a.historical === true || String(a.status || '').toLowerCase() === 'superseded'));
}

export function reviewedAuditHash(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.reviewed_manuscript_sha256 != null) return a.reviewed_manuscript_sha256;
  if (a.reviewed_sha256 != null) return a.reviewed_sha256;
  if (a.reviewed_manuscript && typeof a.reviewed_manuscript === 'object') return a.reviewed_manuscript.sha256 ?? null;
  return null;
}

export function auditHashStatus(a) {
  if (!a || typeof a !== 'object') return 'not-recorded';
  const declared = typeof a.hash_status === 'string' ? a.hash_status.trim().toLowerCase() : '';
  if (declared) return declared;
  return reviewedAuditHash(a) != null ? 'recorded' : 'not-recorded';
}

export function auditHashBoundToCurrent(a, currentSha256) {
  if (isHistoricalAudit(a)) return false;
  if (auditHashStatus(a) === 'not-recorded') return false;
  const hash = reviewedAuditHash(a);
  if (!hash || !/^[a-f0-9]{64}$/.test(String(hash))) return false;
  return Boolean(currentSha256) && hash === currentSha256;
}

// A later clean approval can clear an earlier blocking round only when it is
// bound to the current manuscript bytes (when a current hash is supplied). A
// blocking verdict always overrides approvals in the same record; a late
// NO-GO/HELD/REVISE always blocks regardless of same-string "resolved" wording.
export function hasBlockingAudit(audits, { manuscriptBytes = null, manuscriptSha256 = null } = {}) {
  const currentSha = manuscriptSha256 || (manuscriptBytes ? sha256Bytes(manuscriptBytes) : null);
  let open = false;
  for (const a of chronologicalAudits(audits)) {
    const { blocking, cleared, conditional } = verdictStatus(a);
    if (blocking) open = true;
    else if (cleared && !conditional && open) {
      if (!currentSha || auditHashBoundToCurrent(a, currentSha)) open = false;
    }
  }
  return open;
}

function reviewedArtifactOk(a) {
  return typeof a?.reviewed_artifact === 'string' && a.reviewed_artifact.trim().length > 0;
}

export function validateAuditRecord(a, manuscriptBytes, {
  requireMetadata = false,
  requireHash = requireMetadata,
  allowUnboundHash = false,
  resolvePrompt = null,
  manuscriptSha256 = null,
} = {}) {
  for (const key of ['kind', 'independence', 'model', 'reviewer_model', 'prompt', 'prompt_note',
    'reviewed_artifact', 'reviewed_revision', 'hash_status']) {
    if (a[key] != null) text(a[key], 'audit ' + key);
  }
  if (a.reviewed_pdf_sha256 != null) {
    check(/^[a-f0-9]{64}$/.test(text(a.reviewed_pdf_sha256, 'reviewed_pdf_sha256')), 'invalid reviewed PDF sha256');
  }
  const declaredHashStatus = typeof a.hash_status === 'string' ? a.hash_status.trim().toLowerCase() : '';
  if (declaredHashStatus) check(['recorded', 'not-recorded'].includes(declaredHashStatus), 'invalid audit hash_status');
  if (a.prompt_sha256 != null) check(/^[a-f0-9]{64}$/.test(text(a.prompt_sha256, 'audit prompt_sha256')), 'invalid prompt sha256');
  if (a.provenance != null) {
    if (Array.isArray(a.provenance)) {
      check(a.provenance.length > 0, 'audit provenance');
      for (const item of a.provenance) text(item, 'audit provenance');
    } else if (typeof a.provenance === 'object') {
      const entries = Object.entries(a.provenance);
      check(entries.length > 0, 'audit provenance');
      for (const [key, value] of entries) {
        text(key, 'audit provenance key');
        if (Array.isArray(value)) {
          check(value.length > 0, 'audit provenance');
          for (const item of value) text(item, 'audit provenance');
        } else text(value, 'audit provenance');
      }
    } else {
      text(a.provenance, 'audit provenance');
    }
  }
  const currentSha = manuscriptSha256 || (manuscriptBytes ? sha256Bytes(manuscriptBytes) : null);
  const historical = isHistoricalAudit(a);
  const hashStatus = auditHashStatus(a);
  const hash = reviewedAuditHash(a);
  if (declaredHashStatus === 'not-recorded') {
    check(hash == null, 'hash_status not-recorded cannot include a reviewed manuscript hash');
  }
  if (reviewedArtifactOk(a) === false && declaredHashStatus === 'not-recorded') {
    check(false, 'audit with hash_status not-recorded requires reviewed_artifact');
  }
  if (hash != null) {
    check(/^[a-f0-9]{64}$/.test(text(hash, 'reviewed_manuscript_sha256')), 'invalid reviewed manuscript sha256');
    if (currentSha && !historical) {
      check(currentSha === hash, 'audit reviewed manuscript hash does not match manuscript bytes');
    }
  }
  if (a.prompt != null) {
    relative(a.prompt);
    check(a.prompt_sha256 != null, 'audit prompt requires prompt_sha256');
    if (resolvePrompt) {
      const bytes = resolvePrompt(a.prompt);
      check(bytes != null, `audit prompt file not found: ${a.prompt}`);
      check(sha256Bytes(bytes) === String(a.prompt_sha256), 'audit prompt_sha256 does not match prompt bytes');
    }
  } else if (a.prompt_sha256 != null) {
    check(a.prompt_note != null, 'audit prompt_sha256 requires prompt or prompt_note');
  }
  const classification = auditClassification(a);
  const { kind, automated, human, authorCompiled } = classification;
  const explicitIndependence = typeof a.independence === 'string' && a.independence.trim()
    ? a.independence.trim() : null;
  if (human && automated) {
    check(false, 'audit kind cannot claim human peer review for an automated/model reviewer');
  }
  if (human && explicitIndependence && NOT_INDEPENDENT.test(explicitIndependence)
      && !DECLARED_INDEPENDENT.test(explicitIndependence)) {
    check(false, 'audit kind cannot claim human peer review while marked internal/automated');
  }
  if (explicitIndependence && DECLARED_INDEPENDENT.test(explicitIndependence)
      && (automated || authorCompiled || /\b(?:internal|automated|author[- ]compiled|ai)\b/i.test(kind))) {
    check(false, 'automated/internal audit cannot claim independent status');
  }
  if (requireMetadata) {
    check(typeof a.kind === 'string' && a.kind.trim(), 'audit kind is required');
    check(typeof a.independence === 'string' && a.independence.trim(), 'audit independence is required');
    check(a.provenance != null, 'audit provenance is required');
    if (hashStatus === 'not-recorded') {
      if (!allowUnboundHash || declaredHashStatus === 'not-recorded') {
        check(reviewedArtifactOk(a), 'audit with hash_status not-recorded requires reviewed_artifact');
      }
      if (requireHash && !allowUnboundHash) {
        check(false, 'automated-model audit requires reviewed_manuscript_sha256');
      }
    } else if (requireHash) {
      check(hash != null, 'audit reviewed_manuscript_sha256 is required');
    }
    if (automated) {
      check((typeof a.model === 'string' && a.model.trim()) || (typeof a.reviewer_model === 'string' && a.reviewer_model.trim()),
        'automated-model audit requires model or reviewer_model');
      check(typeof a.prompt === 'string' && a.prompt.trim() || typeof a.prompt_note === 'string' && a.prompt_note.trim(),
        'automated-model audit requires prompt or prompt_note');
      check(!(typeof a.prompt === 'string' && a.prompt.trim()) || /^[a-f0-9]{64}$/.test(String(a.prompt_sha256 || '')),
        'automated-model audit with prompt requires prompt_sha256');
      check(!DECLARED_INDEPENDENT.test(explicitIndependence || ''),
        'automated-model audit cannot claim independent status');
      if (hashStatus === 'not-recorded') {
        check(allowUnboundHash, 'automated-model audit requires reviewed_manuscript_sha256');
      }
    } else if (human) {
      check(DECLARED_INDEPENDENT.test(explicitIndependence || ''),
        'human/journal approval audit requires independent independence');
      if (hashStatus === 'not-recorded') check(false, 'human/journal approval audit requires reviewed_manuscript_sha256');
    }
  }
  return { classification, hashStatus, historical, hash };
}

export function auditIsComplete(a, manuscriptBytes, options = {}) {
  try {
    validateAuditRecord(a, manuscriptBytes, { requireMetadata: true, ...options });
    return true;
  } catch {
    return false;
  }
}

export function isHumanJournalApproval(a, manuscriptBytes, options = {}) {
  const c = auditClassification(a);
  if (!c.human || c.automated || c.authorCompiled || c.negatedReview) return false;
  if (!JOURNAL_HUMAN_KIND.test(c.kind)) return false;
  if (isHistoricalAudit(a) || auditHashStatus(a) === 'not-recorded') return false;
  const { blocking, cleared, conditional } = verdictStatus(a);
  if (blocking || !cleared || conditional) return false;
  const currentSha = options.manuscriptSha256
    || (manuscriptBytes ? sha256Bytes(manuscriptBytes) : null);
  if (currentSha ? !auditHashBoundToCurrent(a, currentSha) : !reviewedAuditHash(a)) return false;
  return auditIsComplete(a, manuscriptBytes, { manuscriptSha256: currentSha, resolvePrompt: options.resolvePrompt, allowUnboundHash: false });
}

// MEASURED (Audited) requires a complete, cleared, non-conditional audit record
// from a human or automated reviewer (never author-compiled, never a negated
// "not peer review" record) whose reviewed hash is bound to the current
// manuscript bytes.
export function supportsMeasuredAudit(a, manuscriptBytes, options = {}) {
  const c = auditClassification(a);
  if (c.authorCompiled || c.negatedReview) return false;
  if (!c.automated && !c.human) return false;
  if (isHistoricalAudit(a) || auditHashStatus(a) === 'not-recorded') return false;
  const { blocking, cleared, conditional } = verdictStatus(a);
  if (blocking || !cleared || conditional) return false;
  const currentSha = options.manuscriptSha256
    || (manuscriptBytes ? sha256Bytes(manuscriptBytes) : null);
  if (currentSha ? !auditHashBoundToCurrent(a, currentSha) : !reviewedAuditHash(a)) return false;
  return auditIsComplete(a, manuscriptBytes, { manuscriptSha256: currentSha, resolvePrompt: options.resolvePrompt, allowUnboundHash: false });
}

// Validate an archive/model audit record that may honestly declare
// hash_status: "not-recorded". Such a record can be displayed and validated
// but never supports MEASURED or accepted/published.
export function validateDisplayableAudit(a, { resolvePrompt = null } = {}) {
  return validateAuditRecord(a, null, {
    requireMetadata: true,
    requireHash: false,
    allowUnboundHash: true,
    resolvePrompt,
  });
}

// AI review/verification assistance must never appear under human peer-review
// role names in public records.
function publicRolesForPerson(person) {
  if (!person || typeof person !== 'object' || !Array.isArray(person.roles)) return person;
  if (!AI_REVIEWER.test(String(person.name || ''))) return person;
  return {
    ...person,
    roles: person.roles.map(role => {
      const normalized = String(role).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
      if (
        normalized === 'peer reviewer' || normalized === 'peer review'
        || normalized === 'reviewer' || normalized === 'automated model audit'
        || normalized === 'automated model reviewer' || normalized === 'model audit'
      ) {
        return 'internal AI review assistance (NOT independent peer review)';
      }
      if (
        normalized === 'verifier' || normalized === 'verification'
        || normalized === 'code verifier' || normalized === 'model verifier'
        || normalized === 'automated model verifier' || normalized === 'model verification'
      ) {
        return 'internal AI verification assistance (NOT independent peer review)';
      }
      return role;
    }),
  };
}

// Public-facing copies of source-controlled manifests normalise AI assistant
// roles and attach audit classification metadata without changing source bytes.
export function publicSafeManifest(m) {
  if (!m || typeof m !== 'object') return m;
  const copy = JSON.parse(JSON.stringify(m));
  if (Array.isArray(copy.contributors)) copy.contributors = copy.contributors.map(publicRolesForPerson);
  if (Array.isArray(copy.audits)) {
    copy.audits = copy.audits.map(a => {
      const c = auditClassification(a);
      const next = { ...a, kind: a.kind ?? c.kind, independence: a.independence ?? c.independence };
      if (c.automated) {
        if (!next.model && !next.reviewer_model && AI_REVIEWER.test(String(a.reviewer || ''))) next.model = String(a.reviewer || '');
        if (!next.provenance) next.provenance = a.path ? `source audit record: ${a.path}` : `source audit record: ${a.round || a.reviewer || 'archived audit'}`;
        if (!next.prompt && !next.prompt_sha256 && !next.prompt_note) next.prompt_note = 'Prompt not retained in archived manifest; see source audit record.';
      }
      return next;
    });
  }
  return copy;
}

// Revalidate snapshots on shallow builds. Verify bytes only in a full leaf checkout.
export function validatePaper(m, { repo, subpath, proven, root, readBlob, manuscriptSha256: providedSha = null,
  allowUnboundAutomated = false }) {
  check(m?.schema_version === 1, 'schema_version must be 1');
  check(!/(?:\/(?:Users|home)\/[^/]+\/|[A-Za-z]:[\\/]+Users[\\/])/i.test(JSON.stringify(m)), 'workstation path');
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text(m.slug, 'slug')) && !isHeld(m.slug), 'invalid or held slug');
  check(m.repo === repo && m.subpath === subpath && /^project-89\/[\w.-]+$/.test(repo), 'repo/subpath mismatch');
  if (subpath) relative(subpath);
  check(!restricted(m) && ['preprint', 'published', 'accepted'].includes(m.status), 'draft or unverified status');
  for (const key of ['title','version','license','plain_hook','abstract']) text(m[key], key);
  check(!/[\\{}$<>]|-?\d+(?:\.\d+)?em\b/.test(m.title) && m.abstract.length <= 1920, 'title or abstract');
  check(/^\d{4}-\d\d-\d\d$/.test(text(m.date, 'date')) && new Date(m.date).toISOString().startsWith(m.date), 'date');
  for (const tier of array(m.evidence_tiers, 'evidence_tiers', true)) check(TIERS.has(tier), 'unsupported evidence tier');
  people(m.authors, 'authors');
  people(m.contributors, 'contributors');
  for (const decl of array(m.lean_theorems, 'lean_theorems', m.evidence_tiers.includes('PROVEN (Lean 4)'))) {
    check(proven.has(decl), `unknown or unproven Lean declaration ${decl}`);
  }
  for (const item of array(m.honest_negatives, 'honest_negatives')) text(item, 'honest_negatives');
  const file = (name, local = false) => {
    const rel = [local && subpath, relative(name)].filter(Boolean).join('/');
    if (readBlob) return readBlob(rel);
    if (!root) return;
    const full = path.join(fs.realpathSync(root), rel);
    check(fs.realpathSync(full) === full && fs.statSync(full).isFile(), `invalid or symlinked file ${rel}`);
    return full;
  };
  file(m.reproducer);
  if (m.pdf != null) {
    check(/^[\w-][\w.-]*\.pdf$/i.test(m.pdf) && !privatePaperFile(m.pdf), 'pdf filename or release status');
    file(m.pdf, true);
  }
  let manuscriptBytes = null;
  const manuscriptCandidates = m.manuscript != null ? [m.manuscript] : manuscripts;
  for (const name of manuscriptCandidates) {
    if (m.manuscript != null) {
      check(/^[\w-][\w.-]*\.(?:md|tex)$/i.test(name) && !privatePaperFile(name), 'manuscript filename or release status');
    }
    try {
      const manuscript = file(name, true);
      if (Buffer.isBuffer(manuscript)) { manuscriptBytes = manuscript; break; }
      if (typeof manuscript === 'string') { manuscriptBytes = fs.readFileSync(manuscript); break; }
    } catch (err) {
      if (m.manuscript != null) throw err;
    }
  }
  for (const figure of array(m.figures ?? [], 'figures')) {
    check(/^figures\/[\w-][\w.-]*\.(?:png|jpe?g|webp)$/i.test(figure) && !privatePaperFile(figure), 'figure filename or release status');
    file(figure, true);
  }
  if (m.interactive_lab != null) check(/^\/labs\/[a-z0-9-]+(?:\/|\.html)$/.test(text(m.interactive_lab, 'interactive_lab')), 'interactive_lab');
  const measured = m.evidence_tiers.includes('MEASURED (Audited)');
  const accepted = ['accepted', 'published'].includes(m.status);
  const currentSha = providedSha || (manuscriptBytes ? sha256Bytes(manuscriptBytes) : null);
  const readPrompt = name => {
    const rel = relative(name);
    const tryRead = candidate => {
      try {
        if (readBlob) return readBlob(candidate);
        if (!root) return null;
        const full = path.join(fs.realpathSync(root), candidate);
        if (!fs.existsSync(full) || fs.realpathSync(full) !== full || !fs.statSync(full).isFile()) return null;
        return fs.readFileSync(full);
      } catch {
        return null;
      }
    };
    const local = [subpath, rel].filter(Boolean).join('/');
    const found = tryRead(local);
    if (found != null) return found;
    return tryRead(rel);
  };
  const hasFileAccess = Boolean(root || readBlob);
  const audits = array(m.audits, 'audits', measured);
  for (const a of audits) {
    check(a && typeof a === 'object' && !Array.isArray(a), 'audit record');
    for (const key of ['round','reviewer','verdict']) text(a?.[key], key);
    file(a.path, true);
    const c = auditClassification(a);
    const explicitAutomatedKind = typeof a.kind === 'string' && a.kind.trim()
      && AUTOMATED_KIND.test(a.kind) && !AUTHOR_COMPILED_KIND.test(a.kind);
    const requiresMetadata = Boolean(explicitAutomatedKind || measured || accepted);
    // Legacy records without an explicit kind are classified conservatively and
    // cannot support measured/accepted without completed metadata. New/updated
    // explicit automated audits and all measured/accepted manifests are strict.
    const legacyUnbound = allowUnboundAutomated && c.automated && !measured && !accepted;
    validateAuditRecord(a, manuscriptBytes, {
      requireMetadata: requiresMetadata,
      requireHash: legacyUnbound ? false : requiresMetadata,
      allowUnboundHash: legacyUnbound,
      resolvePrompt: hasFileAccess && a.prompt != null ? readPrompt : null,
      manuscriptSha256: currentSha,
    });
  }
  if (measured) {
    check(audits.length > 0, 'MEASURED (Audited) requires a public audit record');
    check(!hasBlockingAudit(audits, { manuscriptBytes, manuscriptSha256: currentSha }),
      'unresolved NO-GO/HELD/REVISE audit verdict blocks MEASURED (Audited)');
    check(audits.some(a => supportsMeasuredAudit(a, manuscriptBytes, { manuscriptSha256: currentSha, resolvePrompt: hasFileAccess ? readPrompt : null })),
      'MEASURED (Audited) requires a public audit record with kind, independence, provenance, model (for automated audits) and a reviewed_manuscript_sha256 bound to the manuscript');
  }
  if (accepted) {
    check(audits.length > 0, `${m.status} status requires a recorded audit record`);
    check(!hasBlockingAudit(audits, { manuscriptBytes, manuscriptSha256: currentSha }), `unresolved NO-GO/HELD/REVISE audit verdict blocks ${m.status} status`);
    const humanApproval = audits.some(a => isHumanJournalApproval(a, manuscriptBytes, { manuscriptSha256: currentSha, resolvePrompt: hasFileAccess ? readPrompt : null }));
    const automatedOrCompiledApproval = audits.some(a => {
      const c = auditClassification(a);
      const { blocking, cleared } = verdictStatus(a);
      return cleared && !blocking && (c.automated || c.authorCompiled || c.negatedReview);
    });
    if (!humanApproval && automatedOrCompiledApproval) {
      check(false, `${m.status} status requires a human/journal approval audit, not an automated-model or author-compiled approval`);
    }
    check(humanApproval, `${m.status} status requires an independent human/journal approval audit with provenance and the reviewed manuscript hash`);
  }
  for (const r of array(m.receipts, 'receipts', true)) {
    check(/^[a-f0-9]{64}$/.test(text(r?.sha256, 'sha256')), 'invalid receipt sha256');
    const full = file(r.path);
    if (full) check(createHash('sha256').update(readBlob ? full : fs.readFileSync(full)).digest('hex') === r.sha256, `receipt SHA-256 mismatch for ${r.path}`);
  }
  return m;
}

export function readPaper({ repoId, folderName, entries, ...context }) {
  if (!entries.has('paper.json')) {
    check(legacy.has(`${repoId}/${folderName}`), 'new paper requires paper.json v1');
    return null;
  }
  const full = path.join(fs.realpathSync(context.root), context.subpath, 'paper.json');
  check(fs.realpathSync(full) === full && fs.statSync(full).isFile(), 'invalid paper.json');
  const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
  if (restricted(parsed)) return undefined;
  const manuscript = parsed.manuscript || manuscripts.find(f => entries.has(f));
  check(manuscript && entries.has(manuscript) && fs.lstatSync(path.join(path.dirname(full), manuscript)).isFile(), 'missing manuscript');
  return validatePaper(parsed, context);
}

// Only named pre-v1 manuscripts may fall back to scraping.
export const legacy = new Set([
  'platonic-manifolds/00_platonic_rotation',
  'platonic-manifolds/01_zero_nn_platonic_manifold',
  'platonic-manifolds/02_3d_molecular_resonance',
  'platonic-manifolds/03_living_platonic_dynamics',
  'platonic-manifolds/04_coherence_capital_gauge_atlas',
  'platonic-manifolds/05_geometric_extraction_gauge_capital',
  'platonic-manifolds/06_cross_company_stage_s3_transplant',
  'platonic-manifolds/07_pure_physics_low_ppl_text_geometry',
  'platonic-manifolds/08_zero_nn_neural_language_manifold',
  'platonic-manifolds/the_platonic_manifold',
  'foundation/07_coherence_lattice_physics_cosmology',
  'foundation/07a_living_5d_gauge_flavor_slabs',
  'foundation/07b_living_4d_simplicial_gravity',
  'foundation/07c_living_vacuum_cosmology_axion_leptogenesis',
  'coherence-compression/knife_edge',
  'geometry-of-consciousness/geometry-of-consciousness',
  'foundation/07d_living_coupling_5d_hmc_anisotropy_unification',
]);

export function applyPaperMetadata(page, m, revision) {
  const { title, authors, contributors, audits, receipts, evidence_tiers, honest_negatives,
    date, version, license, plain_hook, abstract, status, reproducer, lean_theorems } = m;
  const base = `https://github.com/${m.repo}/blob/${revision}`;
  const folder = m.subpath ? `${base}/${m.subpath}` : base;
  Object.assign(page, { title, authors, contributors: (contributors || []).map(publicRolesForPerson),
    audits, receipts, evidence_tiers,
    honest_negatives, date, version, license, plain_hook, abstract, status, reproducer, repo_path: m.subpath,
    lean_decls: lean_theorems, status_label: evidence_tiers.join(' · '),
    status_class: TIERS.get(evidence_tiers.at(-1)), tldr: abstract,
    reproduce_cmd: reproducer.endsWith('.py') ? `python3 ${reproducer}` : `# See ${base}/${reproducer}`,
    bibtex: `@misc{${m.slug},\n  title={${title}},\n  author={${authors.map(a => a.name).join(' and ')}},\n  year={${date.slice(0, 4)}},\n  url={${folder}/paper.json}\n}`,
  });
  if (m.pdf) page.pdf_url = `${folder}/${m.pdf}`;
  if (m.interactive_lab) page.interactive_exhibit = { href: m.interactive_lab, label: 'Explore the lab' };
}

export function paperCredits(p, esc) {
  const base = `https://github.com/${p.repo}/blob/${p.revision}`;
  const sourceBase = `https://github.com/${p.repo}/blob/${p.source_revision || p.revision}`;
  const link = (file, label) => `<a href="${esc(base + '/' + file)}">${esc(label)}</a>`;
  const sourceLink = (file, label) => `<a href="${esc(sourceBase + '/' + file)}">${esc(label)}</a>`;
  const row = (label, values) => values?.length ? `<p><strong>${label}</strong> · ${values.join(' · ')}</p>` : '';
  const credits = list => list?.map(person => esc(`${person.name} (${person.roles.join(', ')})`));
  const subdir = (p.repo_path || '').replace(/\/$/, '');
  const auditLabel = a => {
    const c = auditClassification(a);
    return `${a.round} · ${a.reviewer} · ${a.verdict} [${c.kind}; independence: ${c.independence}]`;
  };
  const auditLinks = p.audits?.map(a => link([subdir, a.path].filter(Boolean).join('/'), auditLabel(a)));
  const archiveAuditLinks = (p.archiveAudits || []).map(a => {
    const c = auditClassification(a);
    return sourceLink(a.path, `${a.round} · ${a.reviewer} · ${a.verdict} [${c.kind}; independence: ${c.independence}]`);
  });
  const allAudits = [...(auditLinks || []), ...archiveAuditLinks];
  const automatedAudits = (p.audits || []).concat(p.archiveAudits || []).some(a => auditClassification(a).automated);
  const lines = [
    row('Authors', credits(p.authors)), row('Contributors', credits(p.contributors)),
    row('Evidence', p.evidence_tiers?.map(esc)),
    row(automatedAudits ? 'Automated / internal audits (not human peer review)' : 'Automated / internal audit records', allAudits),
    row('License', p.license && [esc(p.license)]),
    row('Reproducer', p.reproducer && [link(p.reproducer, p.reproducer)]),
    row('Receipts', p.receipts?.map(r => link(r.path, r.path) + ` <code style="overflow-wrap:anywhere">${esc(r.sha256)}</code>`)),
    row('Negative results', p.honest_negatives?.map(esc)),
  ];
  if (p.slug === 'the-platonic-manifold') {
    lines.push(row('Verify this edition', [
      link('papers/the_platonic_manifold/reproduce.py', 'Verifier'),
      `<a href="https://github.com/${esc(p.repo)}/tree/${esc(p.revision)}/results">Raw receipts</a>`,
      sourceLink('audits/ADVERSARIAL_AUDIT_THE_PLATONIC_MANIFOLD_2026-12-09.md', 'Adversarial audit record (automated, not human peer review)'),
      sourceLink('audits/AUDIT_THE_PLATONIC_MANIFOLD_V1_1_0_REMEDIATION_2026-12-10.md', 'Audit & remediation log (v1.1.0)'),
      link('notebooks/the_platonic_manifold_quickstart.ipynb', 'Notebook'),
    ]));
  }
  return lines.join('\n');
}
