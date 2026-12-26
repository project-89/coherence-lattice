// The archive, reader, contributor brief and machine catalogue all describe
// the same edition, even when the accompanying software has a different pin.
import path from 'node:path';
import fs from 'node:fs';
import { readEditions, editionBytes, sourceKey } from './paper_editions.mjs';
import { TIERS, validatePaper, applyPaperMetadata, isHeld } from './paper_manifest.mjs';
import { archiveNote, sourceNote } from '../content/research/archive.mjs';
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

function newSubmission(e) {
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
    key_findings:m.honest_negatives,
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
    editorial.contributors = source.contributors;
    p.contributors = source.contributors;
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
      const m = validatePaper(d.optional_manifest,{repo:d.repo,subpath:d.subpath,proven});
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
    const {record:e} = snapshots.get(key);
    const d = indexed.get(key);
    if (!pages.has(key)) {
      if (e.manifest) pages.set(key,newSubmission(e));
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
    p.reading = readingLinks(e);
    p.pdf_url = p.reading.pdf || '';
    // Every public summary quotes the *selected claim* on the human card.
    // The detailed paper still has its own mathematical and empirical labels.
    p.evidence_tiers = [...new Set(p.archive.evidence.map(h=>h.tier))];
    p.status_label = p.archive.evidence.map(h=>h.scope+' · '+h.tier).join(' / ');
    p.status_class = TIERS.get(p.evidence_tiers[0]);
    applyEditorial(p, e);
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
      repo_id:id, repo:e.repo, revision:sourceRevision, source_revision:sourceRevision,
      edition_revision:e.revision, folder_name:path.basename(e.subpath) || id,
      subpath:e.subpath,slug:p.slug,title:p.title,github_url:p.github_url,abstract:p.tldr,
      plain_hook:p.plain_hook,theme:p.track,evidence_tiers:p.evidence_tiers,
      pdf_rel:pdf?.path || null,reading:p.reading,has_reproducer:!!p.reproducer || !p.reproduce_cmd.startsWith('#'),
      optional_manifest:e.manifest ?? null,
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
      evidence:p.archive.evidence,publication_status:p.archive.publication_status,
      limitations:p.honest_negatives,source:p.private_source ? null : p.github_url,
      source_revision:sourceRevision,edition_revision:e.revision,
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
    {task:'Reproduce',prompt:p.receipts?.length
      ? 'Match the source revision and verify the receipt hashes. Inspect the reproducer before running it. Report the first mismatch.'
      : 'Trace one result to its methods and inputs. Identify any missing files before attempting a repeat.'},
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
      <p>${profile?'This copy predates the submission registry. We have kept the original document and its credits. Its archive entry makes no claim of independent peer review.':'The authors supplied this status and review record. Reproduction is a separate check.'}</p>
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
  const formats = [
    p => [
      `### ${p.number} · ${p.title}`,
      `- \`/papers/${p.slug}/\` · ${p.status_label} · ${p.repo} @ ${p.edition_revision?.slice(0,9) || p.revision?.slice(0,9) || p.version}`,
      `- ${summarize(p.archive?.question || p.tldr)}`,
      '',
    ].join('\n'),
    p => `- /papers/${p.slug}/ · ${p.title} · ${p.status_label}`,
    p => `- /papers/${p.slug}/ · ${p.evidence_tiers.join(' · ')}`,
  ];
  for (const format of formats) {
    const text = [...intro,...papers.map(format),...outro].join('\n');
    if (Buffer.byteLength(text) <= 40 * 1024) return text;
  }
  // Even a bare list will eventually outgrow the pack. Keep the complete,
  // unabridged indexes in llms.txt and papers_catalog.json at every size.
  return [...intro,'See `/llms.txt` for every paper and its evidence labels.',...outro].join('\n');
}
