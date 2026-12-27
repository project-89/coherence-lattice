import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import { digest, openSource, provenDeclarations, readJSON, readEditions, site, submissions,
  validateEdition, verifyEditionSource } from './paper_editions.mjs';
import { paperSources, paperLocation, paperSource } from './paper_sources.mjs';
import { renderDocument } from './paper_reader.mjs';
import { archivedQuote } from '../qa/lib/archived_quote.mjs';
import { SYMBOL_LEXICON } from '../src/js/equations.js';
import { archiveAudits, mindV4 } from '../content/research/archive.mjs';
import { collectLibrary, compactPaperFeed } from './paper_library.mjs';
import { TIERS, supportsMeasuredAudit, validateDisplayableAudit } from './paper_manifest.mjs';

const temp = fs.mkdtempSync(path.join(os.tmpdir(),'publication-'));
after(()=>fs.rmSync(temp,{recursive:true,force:true}));
const source = paperSource('coherence-llm');
const known = provenDeclarations();
const proof = [...known][0];
const output = url => path.join(site,'dist', url.replace(/\/$/,'/index.html'));
const read = url => fs.readFileSync(output(url),'utf8');
const sha = 'b'.repeat(40);
const slug = 'counterexample';
const dir = 'papers/counterexample';
const raw = Buffer.from('{"outcome":"negative"}\n');
const manifest = { schema_version:1,repo:source.repo,subpath:dir,slug,title:'A counterexample',version:'v1.0.0',
  date:'2026-12-06',status:'preprint',license:'CC-BY-4.0',plain_hook:'What changes?',abstract:'The effect disappeared.',
  authors:[{name:'A. Researcher',roles:['author']}], contributors:[{name:'B. Reader',roles:['verifier']}],
  lean_theorems:[proof],evidence_tiers:['PROVEN (Lean 4)','MEASURED (Audited)','FALSIFIED / RETIRED'],
  honest_negatives:['No lift above the matched control.'],reproducer:dir+'/verify.py',
  receipts:[{path:'results/negative.json',sha256:digest(raw)}],
  audits:[{path:'audits/r1.md',round:'R1',reviewer:'C. Reviewer',verdict:'ACCEPT',
    kind:'human-peer-review',independence:'independent',provenance:'fixture review',
    reviewed_manuscript_sha256:'253d574bd1dfabe2605792885a55bddafb155fc22bc1d6bda6dedfb457613219'}],
};
function tree(changes={},omit=[]) {
  const files = new Map([
    [dir+'/paper.json',Buffer.from(JSON.stringify({...manifest,...changes}))],
    [dir+'/MANUSCRIPT.md',Buffer.from('# A counterexample\n\nThe effect disappeared.')],
    [dir+'/verify.py',Buffer.from('raise RuntimeError("never run source code")')],
    [dir+'/audits/r1.md',Buffer.from('reproduced')],
    ['results/negative.json',raw],
    ['papers/held/paper.json',Buffer.from('intentionally unreadable')],
    ['papers/09_zero_nn_closed_loop_eeg_language_diffusion/paper.json',Buffer.from('held')],
    ['papers/team/private/paper.json',Buffer.from('private')],
    [dir+'/PAPER_DRAFT.md',Buffer.from('unpublished')],
  ]);
  omit.forEach(file=>files.delete(file));
  return {paths:new Set(files.keys()),files,revision:sha,readBlob(file){
    assert(files.has(file),'Missing file '+file);
    return files.get(file);
  }};
}
const collect = (...args) => submissions(source,tree(...args),known);
const save = (root,item) => {
  const dir=path.join(root,item.record.slug);
  fs.mkdirSync(dir,{recursive:true});
  for(const [name,bytes] of item.assets) {
    const target=path.join(dir,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,bytes);
  }
  fs.writeFileSync(path.join(dir,'edition.json'),JSON.stringify(item.record));
  return dir;
};
const copyDir = (src,dest) => {
  fs.mkdirSync(dest,{recursive:true});
  for (const entry of fs.readdirSync(src,{withFileTypes:true})) {
    const from=path.join(src,entry.name), to=path.join(dest,entry.name);
    if (entry.isDirectory()) copyDir(from,to);
    else fs.copyFileSync(from,to);
  }
};

test('every active repository can propose a paper without changing a software pin',()=>{
  for (const owner of paperSources) {
    const record=tree({repo:owner.repo});
    assert.equal(submissions(owner,record,known).length,owner.frozen?0:1);
    assert.equal(!!paperLocation(owner,'paper.json'),!!owner.rootPaper);
  }
  assert.throws(()=>paperSource('somebody/else'),/Unregistered/);
});
test('preprint, accepted and published states keep credit and exact negative evidence',()=>{
  for (const status of ['preprint','accepted','published']) {
    const [item] = collect({status,internal_note:'private field'});
    assert.deepEqual([...item.assets.keys()],['MANUSCRIPT.md']);
    assert.equal(item.record.manifest.status,status);
    assert(!JSON.stringify(item.record).includes('private field'));
    assert.deepEqual(item.record.manifest.honest_negatives,manifest.honest_negatives);
    const overlay=fs.mkdtempSync(path.join(temp,'overlay-'));
    const stage=save(overlay,item);
    validateEdition(item.record,stage,known);
    const curated=fs.readdirSync(path.join(site,'content/papers')).filter(f=>f.endsWith('.json')).map(f=>readJSON(path.join(site,'content/papers',f)));
    const {papers}=collectLibrary({curated,discoveries:readJSON(path.join(site,'src/data/papers_discovered.json')).papers,
      proven:known,overlay,synthesize:d=>({slug:d.slug,repo:d.repo,repo_path:d.subpath,title:d.title})});
    const p=papers.find(p=>p.slug===slug);
    assert.equal(p.authors[0].name,'A. Researcher');
    assert.equal(p.archive.publication_status,status);
    assert.deepEqual(p.evidence_tiers,manifest.evidence_tiers);
    assert.deepEqual(p.audits,manifest.audits);
    assert.equal(p.reading.reader,'/papers/'+slug+'/read/');
    fs.writeFileSync(path.join(stage,'MANUSCRIPT.md'),'changed');
    assert.throws(()=>validateEdition(item.record,stage,known),/mismatch/);
  }
});
test('edition validation allows historical audit records while current records bind current bytes',()=>{
  const currentHash=digest(Buffer.from('# A counterexample\n\nThe effect disappeared.'));
  const historical={round:'R1',date:'2026-12-01',reviewer:'C. Reviewer',verdict:'PASS',path:'audits/r1.md',
    kind:'human-peer-review',independence:'independent',provenance:'fixture review',
    reviewed_manuscript_sha256:'a'.repeat(64),reviewed_revision:'R1 old bytes',historical:true};
  const current={round:'R2',date:'2026-12-02',reviewer:'C. Reviewer',verdict:'ACCEPT',path:'audits/r1.md',
    kind:'human-peer-review',independence:'independent',provenance:'fixture review',
    reviewed_manuscript_sha256:currentHash};
  const [item]=collect({status:'preprint',evidence_tiers:['PROVEN (Lean 4)','MEASURED (Audited)'],
    audits:[historical,current]});
  const overlay=fs.mkdtempSync(path.join(temp,'historical-'));
  const stage=save(overlay,item);
  validateEdition(item.record,stage,known);
  assert.throws(()=>collect({status:'preprint',evidence_tiers:['PROVEN (Lean 4)','MEASURED (Audited)'],
    audits:[{...historical,historical:undefined,reviewed_revision:undefined}]}),/does not match manuscript bytes/);
});
test('archive audit records keep honest hash-not-recorded metadata and never claim measured support',()=>{
  const slugs=['the-platonic-manifold','zero-nn-platonic-manifold','living-platonic-dynamics',
    'coherence-capital-gauge-atlas','geometric-extraction-gauge-capital',
    'cross-company-stage-s3-transplant','zero-nn-neural-language-manifold','3d-molecular-resonance'];
  for(const slug of slugs){
    const audits=archiveAudits(slug);
    assert.ok(audits.length,slug);
    const edition=readJSON(path.join(site,'content/editions',slug,'edition.json'));
    const documentSha=edition.files.find(f=>f.role==='document').sha256;
    for(const audit of audits){
      assert.equal(audit.reviewed_manuscript_sha256,undefined,slug);
      assert.equal(audit.hash_status,'not-recorded',slug);
      assert.ok(audit.reviewed_artifact,slug);
      validateDisplayableAudit(audit);
      assert.equal(supportsMeasuredAudit(audit,null,{manuscriptSha256:documentSha}),false,slug);
    }
  }
  const paper1=archiveAudits('zero-nn-platonic-manifold');
  assert.match(paper1[0].verdict,/Round-4.*PASS/);
  assert.ok(paper1.some(a=>a.path==='audits/OPUS_ADVERSARIAL_VERIFICATION_E6_v4_2026-11-27.md'));
  assert.ok(paper1.some(a=>a.path==='audits/OPUS_ADVERSARIAL_VERIFICATION_E7_2026-11-27.md'));
  assert.ok(archiveAudits('the-platonic-manifold').some(a=>/25-page/.test(a.reviewed_artifact)));
  const paper2=archiveAudits('3d-molecular-resonance');
  assert.ok(paper2.some(a=>a.path==='audits/FABLE_ADVERSARIAL_AUDIT_R3D_v3_2026-11-28.md'));
  assert.ok(paper2.some(a=>/NEEDS REVISION/.test(a.verdict)));
  assert.ok(paper2.some(a=>a.path==='audits/FABLE_VERIFICATION_AUDIT_R3D_v3_1_2026-11-28.md'));
  assert.ok(paper2.every(a=>a.revision==='f9992cb00b1ab94b81915a81be7fa46c788b536b'));
});
test('the release boundary excludes private work, misattribution and incomplete evidence',()=>{
  for (const status of ['draft','private','held','embargoed','unverified']) assert.equal(collect({status}).length,0);
  assert.equal(collect({publish:false}).length,0);
  assert.equal(collect({publish:'false'}).length,0);
  assert.throws(()=>collect({manuscript:'PAPER_DRAFT.md'}),/release status/);
  assert.throws(()=>collect({pdf:'notes.private.pdf'}),/release status/);
  assert.throws(()=>collect({figures:['figures/plot-draft.png']}),/release status/);
  assert.equal(paperLocation(source,'papers/team-draft/paper.json'),null);
  assert.equal(paperLocation(source,'papers/held-out-study/paper.json').folder,'held-out-study');
  for (const proposal of [
    {repo:'project-89/Foundation'},{subpath:'papers/other'},{status:'ready'},{lean_theorems:['unproved']},
    {receipts:[{path:'results/negative.json',sha256:'0'.repeat(64)}]},{pdf:'../private.pdf'},
    {audits:[]},{figures:['figures/test.svg']},{reproducer:'../program.py'},
  ]) assert.throws(()=>collect(proposal));
  assert.throws(()=>collect({},[dir+'/MANUSCRIPT.md']),/Missing manuscript/);
  assert.throws(()=>collect({pdf:'main.pdf'}),/Missing/);
  assert.throws(()=>collect({},[dir+'/audits/r1.md']),/Missing/);
  const overlay=path.join(temp,'collision');
  save(overlay,collect({slug:'knife-edge'})[0]);
  assert.throws(()=>readEditions(known,overlay),/owns/);
});
test('a real Git import reads committed source and refuses symlinked evidence',()=>{
  const work=path.join(temp,'leaf');
  fs.mkdirSync(work);
  const git=(...args)=>execFileSync('git',['-C',work,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid',
    '-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...args],{encoding:'utf8'}).trim();
  git('init','-q');
  for (const [file,data] of tree().files) {
    fs.mkdirSync(path.dirname(path.join(work,file)),{recursive:true});
    fs.writeFileSync(path.join(work,file),data);
  }
  git('add','.');git('commit','-qm','Approved');
  const original=git('rev-parse','HEAD');
  const name=path.join(work,dir,'MANUSCRIPT.md');
  fs.writeFileSync(name,'UNCOMMITTED');
  const committed=openSource(work);
  const [item]=submissions(source,committed,known);
  assert.equal(item.record.revision,original);
  assert(!item.assets.get('MANUSCRIPT.md').toString().includes('UNCOMMITTED'));
  verifyEditionSource(item.record,committed,known);
  fs.unlinkSync(name);
  fs.symlinkSync('PAPER_DRAFT.md',name);
  git('add','.');git('commit','-qm','Invalid link');
  assert.throws(()=>submissions(source,openSource(work),known),/linked/);
  verifyEditionSource(item.record,openSource(work,original),known);
});
test('reading copies display contributors’ math without inserting scripts, remote images or raw HTML',()=>{
  const example = '# A sample\n\n$$a+b=c$$\n\n<script>bad()</script>\n\n![figure](figures/plot.png) ![external](https://example.org/x.jpg)\n\n[x](javascript:foo)\n\n{{ROOT}}';
  const {html}=renderDocument(example,new Set(['figures/plot.png']),s=>s);
  assert.match(html,/data-symbol="readEquals"/);
  assert.match(html,/src="\.\.\/files\/figures\/plot.png"/);
  assert.doesNotMatch(html,/<script|src="https|href="javascript|\{\{ROOT/);
});
test('an evaluation bar or a code literal never costs a table its final condition',()=>{
  const table='| Claim | Rule | Condition |\n|---|---|---|\n| A | $x|_0$ | finite only |\n| B | `x|y` | test only |';
  const {html}=renderDocument(table,new Set(),s=>s);
  assert.equal((html.match(/<td>/g)||[]).length,6);
  assert.match(html,/class="katex"/);
  assert.match(html,/<td>finite only<\/td>/);
  assert.match(html,/<td><code>x\|y<\/code><\/td>\s*<td>test only<\/td>/);
  const example=renderDocument('```\n'+table+'\n```',new Set(),s=>s);
  assert.ok(example.html.replaceAll('&#36;','$').includes(table));
});
test('the five definitions use only their edition’s symbols and distinguish the two letters I',()=>{
  const r=readJSON(output('/papers/geometry-of-consciousness/edition.json')).reading;
  assert.equal(r.source_sha256,mindV4,
    'geometry-of-consciousness edition must read the archived mind v4 source; review the edition before changing its source');
  const page=read(r.reader);
  const displays=[...page.matchAll(/class="math-block reading-equation" id="([^"]+)">([\s\S]+?)<a href="#reading-scope"/g)];
  assert.deepEqual(displays.map(d=>d[1]),['shape','motion','coupling','flux','capacity']);
  const keys = d=>[...d[2].matchAll(/data-symbol="(mindRead\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(keys(displays[0]),['mindReadShape','mindReadSystem','mindReadManifold','mindReadMetric','mindReadConnection','mindReadResponse','mindReadSelfModel']);
  assert.ok(keys(displays[2]).includes('mindReadBessel'));
  assert.ok(keys(displays[4]).includes('mindReadCapacity'));
  const used=new Set(displays.flatMap(keys));
  assert.deepEqual(used,new Set(Object.keys(SYMBOL_LEXICON).filter(k=>k.startsWith('mindRead'))));
  for(const key of used) {
    const term=SYMBOL_LEXICON[key];
    assert.ok(term.name && term.pronounce && term.description);
    if(term.link) assert.ok(fs.existsSync(output(term.link.split('#')[0])),key);
  }
  const other=renderDocument('$$I(K)=M$$',new Set(),s=>s);
  assert.ok(!other.html.includes('mindRead'));
});
test('only a reviewed historical source plus its exact scope note can count as a quotation',()=>{
  const {papers}=readJSON(output('/data/papers_catalog.json'));
  for(const p of papers.filter(p=>p.reading.reader)) {
    const route=p.reading.reader+'index.html', page=read(route);
    const quote=archivedQuote(route,page);
    if (p.reading.profile!=='archive') {
      assert.equal(quote,null);
      continue;
    }
    assert.ok(quote && p.reading.annotation,p.slug);
    assert.ok(page.includes('id="reading-scope"'));
    assert.equal(archivedQuote(route,page.replace(p.reading.annotation,'Changed note')),null);
    assert.equal(archivedQuote(route,page.replace('</article></div>','Changed statement</article></div>')),null);
    assert.equal(archivedQuote('/papers/'+p.slug+'/index.html',page),null);
    assert.ok(page.includes('class="edition-overline">'+p.archive.kind+' · '),p.slug+' reading label');
    assert.ok(!quote.includes('reading-annotation'));
    assert.ok(!quote.includes('class="source-math"'),p.slug);
  }
});
test('every public copy, card, agent record and source byte agrees',()=>{
  const {papers} = readJSON(output('/data/papers_catalog.json'));
  const discovered = readJSON(output('/data/papers_discovered.json'));
  const ecosystem = readJSON(output('/data/ecosystem_sync.json'));
  assert.deepEqual(discovered.by_repo,ecosystem.papers_by_repo);
  assert.equal(discovered.count,papers.length);
  assert.equal(new Set(papers.map(p=>p.slug)).size,papers.length);
  for (const p of papers) {
    const e = readJSON(output(p.reading.record));
    const page = read('/papers/'+p.slug+'/');
    assert.equal(e.revision,p.revision);
    assert.equal(e.publication_status,p.status ?? null);
    assert.deepEqual(e.evidence,p.archive.evidence);
    assert.deepEqual(discovered.papers.find(d=>d.slug===p.slug).evidence_tiers,p.evidence_tiers);
    assert.deepEqual(p.evidence_tiers,[...new Set(e.evidence.map(row=>row.tier))]);
    assert(p.evidence_tiers.every(t=>TIERS.has(t)));
    assert((p.lean_decls||[]).every(name=>known.has(name)),p.slug);
    assert(page.includes('id="participate"') && page.includes('title="Paper edition"'),p.slug);
    assert.equal(e.participate.length,4);
    assert(fs.existsSync(output(p.reading.read)));
    if(p.reading.reader) assert(read(p.reading.reader).includes('class="reading-source"'));
    for (const f of e.files) assert.equal(digest(fs.readFileSync(output(f.url))),f.sha256);
    assert.equal(digest(fs.readFileSync(output(p.reading.source))),p.reading.source_sha256);
  }
  for(const slug of ['the-platonic-manifold','zero-nn-platonic-manifold','living-platonic-dynamics',
    'coherence-capital-gauge-atlas','geometric-extraction-gauge-capital',
    'cross-company-stage-s3-transplant','zero-nn-neural-language-manifold']){
    const p=papers.find(item=>item.slug===slug);
    assert.ok(p,slug);
    assert.ok(!p.evidence_tiers.includes('MEASURED (Audited)'),slug);
    assert.ok((p.archiveAudits?.length||0)>0,slug);
    assert.equal(p.audit_records_available,true,slug);
    assert.equal(p.audit_records_support_measured,false,slug);
  }
  const chemistry=papers.find(p=>p.slug==='3d-molecular-resonance');
  if(chemistry.reading.profile==='archive') {
    assert(chemistry.reading.source.endsWith('FINDINGS_R3D_v3.md'));
    assert.equal(chemistry.archive.kind,'Findings report');
    assert.ok(chemistry.bibtex.includes('version = {'+chemistry.version.replace(/^v/,'')+'}'));
    assert.ok(chemistry.lean_decls.some(d=>d.includes('chiral_tetrahedron_debye_blind_witness')));
  }
  for (const f of ['/data/papers_catalog.json','/data/papers_discovered.json','/data/search_index.json',
    '/PAPER_PUBLISHING_PROTOCOL.md','/llms.txt','/llms-full.txt','/papers/','/routes.json','/.well-known/agent.json']) {
    assert.doesNotMatch(read(f),/09[-_]zero[-_]nn[-_]closed|PAPER_DRAFT\.md/,f);
  }
});

test('edition acceptance labels require human approval and do not misread negations',()=>{
  const auto={
    path:'audits/r1.md',round:'R1',date:'2026-12-01',reviewer:'Claude Opus 5.5',verdict:'PASS',
    kind:'automated-model-audit',
    independence:'author-commissioned / internal — NOT independent human peer review',
    model:'Claude Opus 5.5',provenance:'fixture automated audit',prompt_note:'Prompt not retained',
    reviewed_manuscript_sha256:'253d574bd1dfabe2605792885a55bddafb155fc22bc1d6bda6dedfb457613219',
  };
  const [item]=collect({status:'preprint',evidence_tiers:['PROVEN (Lean 4)'],audits:[auto]});
  const accepted={...item.record,editorial:{status_label:'Peer reviewed and accepted',status_class:'preliminary'}};
  const acceptedDir=save(fs.mkdtempSync(path.join(temp,'accepted-label-')),{record:accepted,assets:item.assets});
  assert.throws(()=>validateEdition(accepted,acceptedDir,known),/human\/journal approval/);
  const negated={...item.record,editorial:{status_label:'NOT INDEPENDENTLY PEER REVIEWED',status_class:'preliminary'}};
  const negatedDir=save(fs.mkdtempSync(path.join(temp,'negated-label-')),{record:negated,assets:item.assets});
  assert.doesNotThrow(()=>validateEdition(negated,negatedDir,known));
  const human={...item.record,manifest:{...item.record.manifest,audits:[manifest.audits[0]]},
    editorial:{status_label:'Peer reviewed and accepted',status_class:'preliminary'}};
  const humanDir=save(fs.mkdtempSync(path.join(temp,'human-label-')),{record:human,assets:item.assets});
  assert.doesNotThrow(()=>validateEdition(human,humanDir,known));
});

test('edition enrichment rejects invented prompts and fabricated human metadata',()=>{
  const p11Dir=path.join(site,'content/editions/11-past-future-hankel-living-hippocampus');
  const p11=readJSON(path.join(p11Dir,'edition.json'));
  assert.doesNotThrow(()=>validateEdition(p11,p11Dir,known));
  const fakePrompt=structuredClone(p11);
  fakePrompt.manifest.audits[1]={...fakePrompt.manifest.audits[1],
    prompt:'audits/FAKE_PROMPT_NOT_IN_SOURCE.txt',prompt_sha256:'0'.repeat(64)};
  const fakeDir=path.join(fs.mkdtempSync(path.join(temp,'fake-prompt-')),p11.slug);
  copyDir(p11Dir,fakeDir);
  fs.writeFileSync(path.join(fakeDir,'edition.json'),JSON.stringify(fakePrompt));
  assert.throws(()=>validateEdition(fakePrompt,fakeDir,known),/prompt file not found/);

  const legacyAudit={path:'audits/r1.md',round:'R1',reviewer:'Legacy Reviewer',verdict:'ACCEPT'};
  const [legacyItem]=collect({status:'preprint',evidence_tiers:['PROVEN (Lean 4)'],audits:[legacyAudit]});
  const legacyTree=tree({evidence_tiers:['PROVEN (Lean 4)'],audits:[legacyAudit]});
  assert.doesNotThrow(()=>verifyEditionSource(legacyItem.record,legacyTree,known));
  const enriched=structuredClone(legacyItem.record);
  enriched.manifest.audits[0]={...enriched.manifest.audits[0],
    kind:'human-peer-review',independence:'independent',provenance:'fabricated provenance',
    reviewed_manuscript_sha256:'253d574bd1dfabe2605792885a55bddafb155fc22bc1d6bda6dedfb457613219'};
  assert.throws(()=>verifyEditionSource(enriched,legacyTree,known),/Source record no longer matches/);
  const promptEnriched=structuredClone(legacyItem.record);
  promptEnriched.manifest.audits[0]={...promptEnriched.manifest.audits[0],
    prompt:'audits/FAKE_PROMPT_NOT_IN_SOURCE.txt',prompt_sha256:'0'.repeat(64)};
  assert.throws(()=>verifyEditionSource(promptEnriched,legacyTree,known),/prompt file not found/);

  const promptText='Audit prompt fixture\n';
  const promptSha=digest(Buffer.from(promptText));
  const promptTree=tree({evidence_tiers:['PROVEN (Lean 4)'],audits:[{
    ...legacyAudit,reviewer:'Claude Opus 5.5',kind:'automated-model-audit',
    independence:'author-commissioned / internal — NOT independent human peer review',
    model:'Claude Opus 5.5',provenance:'source audit record',
    prompt:'audits/prompt.md',prompt_sha256:promptSha,
    reviewed_manuscript_sha256:'253d574bd1dfabe2605792885a55bddafb155fc22bc1d6bda6dedfb457613219',
  }]});
  promptTree.files.set(dir+'/audits/prompt.md',Buffer.from(promptText));
  promptTree.paths.add(dir+'/audits/prompt.md');
  const [promptItem]=submissions(source,promptTree,known);
  const promptDir=save(fs.mkdtempSync(path.join(temp,'prompt-ok-')),promptItem);
  validateEdition(promptItem.record,promptDir,known,{readBlob:promptTree.readBlob});
  assert.throws(()=>validateEdition(promptItem.record,promptDir,known),/prompt file not found/);
});

test('GoC derived reading copies keep source hashes and verify against original blobs',()=>{
  const gocDir=path.join(site,'content/editions/geometry-of-consciousness');
  const goc=readJSON(path.join(gocDir,'edition.json'));
  const edited=goc.files.filter(f=>f.derived);
  assert.deepEqual(edited.map(f=>f.file).sort(),['GEOMETRY_OF_CONSCIOUSNESS.md','nhd_rem_summary.json']);
  for (const f of edited) {
    assert.match(f.source_sha256,/^[a-f0-9]{64}$/);
    assert.notEqual(f.source_sha256,f.sha256);
  }
  assert.equal(edited.find(f=>f.file==='GEOMETRY_OF_CONSCIOUSNESS.md').source_sha256,
    'd88b1bb4dfcaf2ec5a971eca2f7447bcf56c0fb41a82d383b4a0ecc1aa312205');
  const revision='c'.repeat(40);
  const derivedBytes=Buffer.from('derived bytes');
  const sourceBytes=Buffer.from('original source bytes');
  const record={edition_schema:1,profile:'archive',slug:'geometry-of-consciousness',
    repo:'project-89/geometry-of-consciousness',subpath:'',revision,
    files:[{role:'document',file:'note.md',path:'note.md',bytes:derivedBytes.length,
      sha256:digest(derivedBytes),derived:true,source_sha256:digest(sourceBytes)}],
    archive:{limitation:'fixture'}};
  const sourceTree={revision,paths:new Set(['note.md']),readBlob:file=>{
    assert.equal(file,'note.md'); return sourceBytes;
  }};
  assert.doesNotThrow(()=>verifyEditionSource(record,sourceTree,known));
  assert.throws(()=>verifyEditionSource(record,{...sourceTree,readBlob:()=>derivedBytes},known),
    /Source mismatch note\.md/);
  const broken=structuredClone(goc);
  delete broken.files.find(f=>f.file==='GEOMETRY_OF_CONSCIOUSNESS.md').derived;
  assert.throws(()=>validateEdition(broken,gocDir,known),/derived/);
});

test('Paper 11 roles normalize in the library and compact feeds preserve caveats',()=>{
  const curated=fs.readdirSync(path.join(site,'content/papers')).filter(f=>f.endsWith('.json'))
    .map(f=>readJSON(path.join(site,'content/papers',f)));
  const discoveries=readJSON(path.join(site,'src/data/papers_discovered.json')).papers;
  const {papers}=collectLibrary({curated,discoveries,proven:known,
    synthesize:d=>({slug:d.slug,repo:d.repo,repo_path:d.subpath,title:d.title})});
  const p=papers.find(item=>item.slug==='11-past-future-hankel-living-hippocampus');
  assert.ok(p);
  const roles=['internal AI review assistance (NOT independent peer review)',
    'internal AI verification assistance (NOT independent peer review)'];
  assert.deepEqual(p.contributors[0].roles,roles);
  assert.deepEqual(p.editorial.contributors[0].roles,roles);
  assert.equal(p.status_label,'PREPRINT — R1/R2 NO-GO OPEN · NO R3 CLOSURE · NOT PEER REVIEWED');
  const entry={number:'Paper 11',title:p.title,slug:p.slug,status_label:p.status_label,
    evidence_tiers:p.evidence_tiers,repo:p.repo,revision:p.revision,tldr:p.tldr,notices:p.notices};
  const fillers=Array.from({length:400},(_,i)=>({number:'Paper '+i,
    title:'A moderately long test title number '+i,slug:'release-'+i,
    status_label:'FALSIFIED / RETIRED',evidence_tiers:['FALSIFIED / RETIRED'],
    repo:source.repo,revision:sha,tldr:'Summary text '.repeat(4)}));
  const pack=compactPaperFeed(['Begin'],[entry,...fillers],['End'],text=>text);
  assert(Buffer.byteLength(pack)<=40*1024);
  const line=pack.split('\n').find(item=>item.includes(p.slug));
  assert.ok(line);
  assert.match(line,/NO-GO/);
  assert.match(line,/NO R3/);
  assert.match(line,/scope:/);
  assert.match(line,/reviewed hashes/i);
});

test('the compact agent pack scales without preferentially discarding late papers or negative results',()=>{
  const entries=Array.from({length:1500},(_,i)=>({
    number:'Paper '+i,title:'How might we test this? '.repeat(5),
    slug:'release-'+i,status_label:'FALSIFIED / RETIRED',evidence_tiers:['FALSIFIED / RETIRED'],
    repo:source.repo,revision:sha,tldr:'Unchanged on the new sample. ☾'.repeat(6),
  }));
  const pack=n=>compactPaperFeed(['Begin','/data/papers_catalog.json'],entries.slice(0,n),['End'],text=>text);
  const small=pack(20),middle=pack(140),large=pack(1500);
  for (const text of [small,middle,large]) {
    assert(Buffer.byteLength(text)<=40*1024);
    assert.match(text,/^Begin\n\/data\/papers_catalog.json/);
    assert.match(text,/End$/);
  }
  assert.ok(small.includes(entries[0].tldr));
  assert.equal(middle.match(/FALSIFIED \/ RETIRED/g)?.length,140);
  assert.ok(middle.includes('/papers/release-139/'));
  assert.ok(!middle.includes(entries[0].tldr));
  assert.ok(large.includes('/llms.txt') && !large.includes('/papers/release-0/'));
  const anchored=compactPaperFeed(['Begin'],[{
    ...entries[0],evidence_tiers:['PROVEN (Lean 4)'],
    status_label:'PROVEN (Lean 4) · AI-ASSISTED MODEL AUDITS (NOT HUMAN PEER REVIEW) · PRELIMINARY / EXPLORATORY',
  }],['End'],text=>text);
  assert.match(anchored,/PROVEN \(Lean 4\) · scope: AI-ASSISTED MODEL AUDITS/);
  assert.doesNotMatch(anchored,/PROVEN \(Lean 4\) · AI-ASSISTED/);
});
