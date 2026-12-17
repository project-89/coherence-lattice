// Collect proposed editions without ever writing to a source repository.
// No arguments scans locally available participants at their committed HEAD.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseArgs, isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';
import { paperSources, paperSource } from './paper_sources.mjs';
import {
  site, editions, preview, readEditions, provenDeclarations, sourceKey, openSource,
  submissions, verifyEditionSource, validateEdition,
} from './paper_editions.mjs';

const {values:opts} = parseArgs({options:{
  repo:{type:'string'}, source:{type:'string'}, revision:{type:'string'},
  verify:{type:'boolean'}, stage:{type:'boolean'}, list:{type:'boolean'},
  'branch-tip':{type:'boolean'},
}});
assert(!(opts.stage && opts.verify), 'Choose one operation');
assert(!(opts.source || opts.revision || opts.stage || opts['branch-tip']) || opts.repo, 'Specify --repo');
assert(!opts.stage || /^[a-f0-9]{40}$/.test(opts.revision || ''), 'Stage an exact, reviewed --revision');
const sources = opts.repo ? [paperSource(opts.repo)] : paperSources;
if (opts.list) {
  for (const s of sources) console.log([s.id,s.repo,s.branch,s.frozen ? 'archive' : 'active'].join('\t'));
  process.exit(0);
}

const proven = provenDeclarations();
const existing = readEditions(proven);
const reviewed = new Set();
const proposals = [];
const report = { sources:[], changes:[] };
const slugs = new Map([...existing.entries()].map(([k,v]) => [v.record.slug,k]));
const overlay = path.join(preview,'editions');
const build = () => execFileSync(process.execPath, ['scripts/build.mjs','--paper-preview'],
  {cwd:site, stdio:'inherit'});

if (!opts.verify) {
  // Preview artifacts live outside both the public dist and source trees.
  fs.rmSync(preview,{recursive:true,force:true});
  fs.mkdirSync(overlay,{recursive:true});
}
for (const source of sources) {
  const dir = opts.source ? path.resolve(opts.source) : path.resolve(site,'..',source.id);
  if (opts.verify) {
    const records = [...existing.values()].filter(v => v.record.repo === source.repo &&
      (!opts.revision || opts.revision === v.record.revision));
    const trees = new Map();
    for (const {record:e} of records) {
      if (!trees.has(e.revision)) trees.set(e.revision,openSource(dir,e.revision));
      verifyEditionSource(e, trees.get(e.revision),proven);
      reviewed.add(e.slug);
    }
    if (records.length) console.log(source.repo + ' · ' + records.length + ' editions matched their source revisions');
    continue;
  }
  if (source.frozen) {
    assert(!opts.repo, 'Frozen archive. New FoldCore work belongs in coherence-llm.');
    continue;
  }
  if (!fs.existsSync(path.join(dir,'.git')) && !opts.repo) {
    console.log('Skipping unavailable checkout ' + source.repo);
    continue;
  }
  const tree = openSource(dir,opts.revision);
  if (opts['branch-tip']) {
    const ref = 'refs/remotes/origin/' + source.branch;
    const tip = execFileSync('git',['-C',dir,'rev-parse','--verify',ref],{encoding:'utf8'}).trim();
    assert.equal(tip,tree.revision,'Submission must be the current approved branch tip');
  }
  const candidates = submissions(source,tree,proven);
  report.sources.push({repo:source.repo,revision:tree.revision,eligible:candidates.length});
  for (const proposal of candidates) {
    const {record:e} = proposal;
    const key = sourceKey(e);
    const prior = existing.get(key)?.record;
    assert(!reviewed.has(key) && (!slugs.has(e.slug) || slugs.get(e.slug) === key), 'Conflicting paper slug or source');
    assert(!prior || prior.slug === e.slug, 'Existing paper URLs must be preserved');
    reviewed.add(key);
    slugs.set(e.slug,key);
    // A change elsewhere in a repository never silently repins a paper.
    if (prior && isDeepStrictEqual({...prior,revision:e.revision},e)) continue;
    proposals.push(proposal);
    report.changes.push({slug:e.slug,repo:e.repo,revision:e.revision,prior:prior?.revision || null,
      page:'/papers/'+e.slug+'/', status:e.manifest.status});
  }
  console.log(source.repo + ' @ ' + tree.revision + ' · ' + candidates.length + ' eligible');
}
if (opts.verify) {
  assert(reviewed.size, 'No editions matched the requested source and revision');
  console.log('Checked all selected edition bytes, manifests and evidence references.');
  process.exit(0);
}
assert(report.sources.length,'No participating source checkouts found');
for (const {record,assets} of proposals) {
  const dir = path.join(overlay,record.slug);
  fs.mkdirSync(dir);
  for (const [file,bytes] of assets) {
    fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});
    fs.writeFileSync(path.join(dir,file),bytes);
  }
  fs.writeFileSync(path.join(dir,'edition.json'),JSON.stringify(record,null,2)+'\n');
  validateEdition(record,dir,proven);
}
readEditions(proven,overlay);
if (proposals.length) {
  build(); // Includes every unchanged page. A candidate must compose with the whole portal.
  if (opts.stage) {
    for (const {record,assets} of proposals) {
      const dir = path.join(editions,record.slug);
      const copy = file => {
        const target = path.join(dir,file);
        fs.mkdirSync(path.dirname(target),{recursive:true});
        assert(fs.realpathSync(path.dirname(target)) === path.dirname(target) && !fs.lstatSync(target,{throwIfNoEntry:false})?.isSymbolicLink());
        fs.copyFileSync(path.join(overlay,record.slug,file),target);
      };
      for (const name of assets.keys()) copy(name);
      copy('edition.json');
    }
  }
}
fs.writeFileSync(path.join(preview,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(report.changes.map(c => '  '+c.status+'  '+c.page).join('\n'));
console.log(proposals.length ? (opts.stage ? 'Staged locally in content/editions. Review the diff.' :
  'Review qa/artifacts/paper-preview/dist and report.json. The public build is unchanged.') :
  'No new or changed editions. Existing papers remain available.');
