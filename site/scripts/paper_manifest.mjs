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

// Revalidate snapshots on shallow builds. Verify bytes only in a full leaf checkout.
export function validatePaper(m, { repo, subpath, proven, root, readBlob }) {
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
  if (m.manuscript != null) {
    check(/^[\w-][\w.-]*\.(?:md|tex)$/i.test(m.manuscript) && !privatePaperFile(m.manuscript), 'manuscript filename or release status');
    file(m.manuscript, true);
  }
  for (const figure of array(m.figures ?? [], 'figures')) {
    check(/^figures\/[\w-][\w.-]*\.(?:png|jpe?g|webp)$/i.test(figure) && !privatePaperFile(figure), 'figure filename or release status');
    file(figure, true);
  }
  if (m.interactive_lab != null) check(/^\/labs\/[a-z0-9-]+(?:\/|\.html)$/.test(text(m.interactive_lab, 'interactive_lab')), 'interactive_lab');
  for (const a of array(m.audits, 'audits', m.evidence_tiers.includes('MEASURED (Audited)'))) {
    for (const key of ['round','reviewer','verdict']) text(a?.[key], key);
    file(a.path, true);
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
  Object.assign(page, { title, authors, contributors, audits, receipts, evidence_tiers,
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
  const link = (file, label) => `<a href="${esc(base + '/' + file)}">${esc(label)}</a>`;
  const row = (label, values) => values?.length ? `<p><strong>${label}</strong> · ${values.join(' · ')}</p>` : '';
  const credits = list => list?.map(person => esc(`${person.name} (${person.roles.join(', ')})`));
  const subdir = (p.repo_path || '').replace(/\/$/, '');
  const auditLinks = p.audits?.map(a => link([subdir, a.path].filter(Boolean).join('/'), `${a.round} · ${a.reviewer} · ${a.verdict}`));
  const lines = [
    row('Authors', credits(p.authors)), row('Contributors', credits(p.contributors)),
    row('Evidence', p.evidence_tiers?.map(esc)), row('Peer reviews', auditLinks),
    row('License', p.license && [esc(p.license)]),
    row('Reproducer', p.reproducer && [link(p.reproducer, p.reproducer)]),
    row('Receipts', p.receipts?.map(r => link(r.path, r.path) + ` <code style="overflow-wrap:anywhere">${esc(r.sha256)}</code>`)),
    row('Negative results', p.honest_negatives?.map(esc)),
  ];
  if (p.slug === 'the-platonic-manifold') {
    lines.push(row('Verify this edition', [
      link('papers/the_platonic_manifold/reproduce.py', 'Verifier'),
      `<a href="https://github.com/${esc(p.repo)}/tree/${esc(p.revision)}/results">Raw receipts</a>`,
      link('audits/ADVERSARIAL_AUDIT_THE_PLATONIC_MANIFOLD_2026-12-09.md', 'Independent audit'),
      link('audits/AUDIT_THE_PLATONIC_MANIFOLD_V1_1_0_REMEDIATION_2026-12-10.md', 'Follow-up review'),
      link('notebooks/the_platonic_manifold_quickstart.ipynb', 'Notebook'),
    ]));
  }
  return lines.join('\n');
}
