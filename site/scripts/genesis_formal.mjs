// Build the stand-alone proof reader from exact Git objects, committed registry
// records and Lean kernel dependency reports. Run from site/. Nothing is written
// in companion checkouts. This is optional for site builds from a release.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,readdirSync as ls,existsSync,mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {instruments} from '../src/js/genesis/atlas.js';

const digest=b=>createHash('sha256').update(b).digest('hex');
const toolchain='leanprover/lean4:v4.31.0-rc1';
const registry=JSON.parse(read('src/data/lean_foundation.json'));
const dest='public/data/genesis';
const roots={
  foundation:resolve(process.env.FOUNDATION_RESEARCH||'../foundation'),
  'coherence-core':resolve(process.env.COHERENCE_CORE||'../coherence-core'),
  atomic:resolve(process.env.FOUNDATION_ATOMIC||'../foundation'),
  genesis:resolve(dest)
};
const coreBase=resolve(process.env.FOUNDATION_CORE||'../foundation');
const cache=mkdtempSync(join(tmpdir(),'genesis-lean-'));
const list=new Map();
for(const i of instruments)for(const p of i.science.proofs||[]){
  if(list.has(p.decl)) {
    assert.equal(list.get(p.decl).file,p.file);
    assert.equal(list.get(p.decl).rev,p.rev);
  }
  list.set(p.decl,p);
}

const declarations={};
const requests={atomic:new Set(),genesis:new Set(),foundation:new Set(),'coherence-core':new Set()};
for(const {decl,repo,file,rev} of list.values()){
  const local=repo==='genesis';
  const checkout=repo==='foundation'&&rev==='83b6086d8d4b16d8005a2027c0d23bb059f1eedd'?'atomic':repo;
  const root=roots[checkout];
  const source=(local?read(join(root,file)):execFileSync('git',['-C',root,'show',rev+':'+file])).toString();
  const name=decl.split('.').at(-1);
  const at=source.search(new RegExp('^theorem '+name+'(?=\\s|\\()','m'));
  assert.ok(at>=0,'Declaration missing '+decl);
  const body=source.slice(at);
  const cut=body.search(/:= *(?:by\b|\n)/);
  assert.ok(cut>0&&cut<15000,'Statement end missing '+decl);
  const statement=body.slice(0,cut).trim();
  assert.ok(!/\n(?:theorem|def|end|namespace)\b/.test(statement),'Wrong boundary '+decl);
  const start=source.slice(0,at).split('\n').length;
  const row=declarations[decl]={repo,file,rev,sha256:digest(source),
    start,end:start+statement.split('\n').length-1,statement,statement_sha256:digest(statement)};
  if(local)row.url='/data/genesis/'+file;
  const indexed=registry.nodes.find(n=>n.decl===decl);
  if(repo==='foundation'&&registry.meta.sha===rev&&indexed?.kind==='proven'&&!indexed.sorry) {
    row.explorer='/lean/explorer.html?node='+encodeURIComponent(decl);
    row.axioms=indexed.axiom_basis;
    row.check='pinned Foundation registry';
  }else{
    assert.equal(row.sha256,digest(read(join(root,file))),'Dirty or different source '+file);
    requests[checkout].add(file);
    row.check='standalone Lean check';
  }
}
function leanPath(root) {
  const pkgs=join(root,'.lake/packages');
  return [join(root,'.lake/build/lib/lean'),...ls(pkgs).map(p=>join(pkgs,p,'.lake/build/lib/lean'))].filter(existsSync);
}
function lean(file,paths,extra=[]) {
  const text=execFileSync('elan',['run',toolchain,'lean','-j2','-R',cache,...extra,file],{
    encoding:'utf8',maxBuffer:10e6,env:{...process.env,LEAN_PATH:[cache,...paths].join(':')}});
  assert(!/(?:warning:|error:)/.test(text),text.slice(0,200));
  return text;
}
function recover(output) {
  const messages=output.matchAll(/'([^']+)' (?:depends on axioms:\s*\[([^\]]*)\]|does not depend on any axioms)/g);
  for(const [,name,axioms] of messages) {
    const row=declarations[name];
    if(!row)continue;
    row.axioms=axioms?axioms.split(',').map(x=>x.trim()):[];
  }
}
function runBundle(repo,mods,paths) {
  const modules=[...mods].map(f=>repo==='foundation'?f.slice(0,-5).replaceAll('/','.'):f.split('/').at(-1).slice(0,-5));
  if(!modules.length)return;
  const queries=[...list.values()].filter(p=>repo===p.repo&&mods.has(p.file)).map(p=>'#print axioms '+p.decl);
  const filename=join(cache,repo+'Audit.lean');
  write(filename,[...modules.map(m=>'import '+m),'',...queries,''].join('\n'));
  console.log('Checking imports and dependencies in '+repo);
  recover(lean(filename,paths));
}
const fullPath=leanPath(roots.foundation);
// Response imports Cone. Each run writes the compiled local modules to
// its own empty directory, ahead of the checked Foundation dependencies.
for(const file of [...requests.genesis].sort()){
  console.log('Elaborating '+file);
  write(join(cache,file),read(join(dest,file)));
  recover(lean(join(cache,file),fullPath,['-o',join(cache,file.replace(/\.lean$/,'.olean'))]));
  for(const p of list.values())if(p.repo==='genesis'&&p.file===file)
    assert.ok(declarations[p.decl].axioms,'Add #print axioms '+p.decl+' to '+file);
}
runBundle('foundation',requests.foundation,fullPath);
if(requests.atomic.size)runBundle('foundation',requests.atomic,leanPath(roots.atomic));
const corePaths=[join(roots['coherence-core'],'target/lean'),...leanPath(coreBase)];
if(requests['coherence-core'].has('reflection/d8/D8Proof.lean')){
  for(const name of ['D8','D8Proof']){
    const src=join(cache,name+'.lean');
    write(src,read(join(roots['coherence-core'],'reflection/d8/'+name+'.lean')));
    lean(src,corePaths,['-o',join(cache,name+'.olean')]);
  }
}
runBundle('coherence-core',requests['coherence-core'],corePaths);
for(const [decl,row] of Object.entries(declarations)){
  assert.ok(Array.isArray(row.axioms),'No dependency report for '+decl);
  for(const name of row.axioms)assert.ok(['propext','Classical.choice','Quot.sound'].includes(name),name);
  row.checked=true;
}
const blob=JSON.stringify({
  schema:'genesis.proofs/1',toolchain,
  attribution:'Lean source extracts © 2026 Michael Sharpe / Project 89 and contributors. Apache-2.0. Line ranges include statement only.',
  scope:'Checked real or discrete mathematics under the stated hypotheses. Registry rows use the named registry revision. Companion rows use #print axioms on compiled modules. Local exhibit files are elaborated from source. These checks do not verify the numerical implementations.',
  declarations
},null,2)+'\n';
write(dest+'/proofs.json',blob);
write(dest+'/proofs.json.sha256',digest(blob)+'  proofs.json\n');
console.log(list.size+' statements · SHA256 '+digest(blob));
