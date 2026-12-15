import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import katex from 'katex';
import {instruments,byId,ready} from '../src/js/genesis/atlas.js';
import {Trial,series,defaults,tapeFor,contact} from '../src/js/genesis/engine.js';
import {Notebook,Session} from '../src/js/genesis/session.js';
import {comparisons,comparison,preparedPair} from '../src/js/genesis/pairs.js';
import {repeat,grid,summarise} from '../src/js/genesis/repeat.js';
import {mathOptions,parseMath} from '../src/js/genesis/symbols.js';
import {walks,walkAt,walkURL,makeRecipe,observation} from '../src/js/genesis/walks.js';

const json=file=>JSON.parse(readFileSync(file));
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const throughFile=x=>JSON.parse(JSON.stringify(x));
const dir='public/data/genesis/';
const site=file=>new URL(file,'https://test.invalid/').pathname;
function live(href){
  const path=site(href);
  if(!href.startsWith('/')) return;
  assert.ok(existsSync('dist'+path+(path.endsWith('/')?'index.html':'')),href);
}

test('Genesis teachers, agents and browser share one executable catalogue',()=>{
  const book=json('dist/data/genesis.json');
  assert.equal(hash(JSON.stringify(book.assets)),book.fingerprint);
  assert.equal(json('dist/data/genesis/build.json').fingerprint,book.fingerprint);
  for(const [name,digest] of Object.entries(book.assets)){
    assert.equal(hash(readFileSync('dist'+name)),digest,name);
    if(name.startsWith('/js/genesis/'))assert.equal(hash(readFileSync('src'+name)),digest,'Rebuild '+name);
  }
  const ids=instruments.map(x=>x.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(Object.keys(book.experiments),ids);
  assert.deepEqual(book.labs.flatMap(l=>l.experiments),ids);
  for(const i of instruments){
    const x=book.experiments[i.id];
    [x.url,x.source,...[...x.science.sources||[],...x.science.links||[]].map(l=>l.url)].forEach(live);
    assert.deepEqual(x.start.initial,defaults(i));
    assert.deepEqual(x.metrics,i.metrics);
    assert.ok(i.steps.length&&i.science.method&&i.science.challenge&&i.science.limits,i.id);
    for(const list of [i.controls,i.actions||[],(i.views||[]).map(v=>({id:v[0]}))]){
      assert.equal(list.length,new Set(list.map(c=>c.id)).size,i.id);
    }
    for(const [index,eq] of i.science.equations.entries()){
      const {tex,lexicon}=parseMath(i.id,index,eq);
      const rendered=katex.renderToString(tex,{...mathOptions,throwOnError:true});
      assert.ok(Object.keys(lexicon).length>0,i.id);
      for(const [key,term] of Object.entries(lexicon)){
        assert.ok(term.name&&term.description&&term.pronounce,key);
        assert.ok(rendered.includes('data-symbol="'+key+'"'),key);
      }
    }
  }
  for(const k of ['essay','url','vision','formal','illustrated_pdf','illustrations'])live(book[k]);
  const all=json('dist/images/genesis/plates.json');
  const essay=readFileSync('dist/genesis/vision/index.html','utf8');
  for(const [key,shot] of Object.entries(all)){
    assert.equal(shot.scene,new URL(shot.url,'https://test.invalid').searchParams.get('scene'));
    live('/images/genesis/'+key+'.jpg');
    assert.ok(essay.includes(shot.url.replaceAll('&','&amp;')),shot.url);
  }
  for(const x of [book.url,'/llms.txt','/.well-known/agent.json','/agents/','/']){
    const data=readFileSync('dist'+x+(x.endsWith('/')?'index.html':''),'utf8');
    assert.match(data,/genesis/i,x);
  }
});

test('Every instrument belongs to an executable field trip. Every stop can be reopened from the guide.',async()=>{
  const guide=json('dist/data/genesis.json'), covered=new Set();
  for(const path of walks){
    const trip=guide.trips.find(t=>t.id===path.id);
    assert.equal(trip.stops.length,path.items.length);
    let present;
    for(const [j,s] of path.items.entries()){
      const i=await ready(s.scene);
      covered.add(i.id);
      const r=makeRecipe(s,true);
      const {url,recipe,ask,title}=trip.stops[j];
      assert.equal(walkURL(walkAt(path.id,j)),url);
      assert.deepEqual(throughFile(r),recipe);
      assert.ok(ask&&title&&s.to>=s.from);
      assert.ok(!r.view||i.views?.some(([k])=>k===r.view),r.view);
      assert.ok(j===0||!path.continuous||present.tick===s.from);
      const trials=path.continuous&&present?[present.seek(s.to)]:[r.reference,r.trial]
        .filter(Boolean).map(t=>new Trial(i,t,{bytes:0}));
      const report=observation(s,trials);
      assert.ok(report.length>30&&!/NaN|Infinity|undefined/.test(report),report);
      if(path.continuous){
        present=trials[0];
        assert.deepEqual(present.snapshot(),r.trial);
      }
      if(path.id==='limits'&&i.id==='passive')assert.equal(trials[0].read().survivors,0);
      if(s.scene==='collision')assert.deepEqual(trials.map(t=>t.read().exchange),[1,0]);
      if(s.scene==='handoff')assert.deepEqual(trials.map(t=>t.read().errors),[0,3]);
      if(s.scene==='return')assert.equal(trials[0].read().all,-18);
    }
  }
  assert.deepEqual(covered,new Set(byId.keys()));
  const replay=JSON.parse(execFileSync(process.execPath,['scripts/genesis_run.mjs','walk','scale','1']));
  assert.equal(replay.readings[0].missed,0);
  assert.equal(replay.readings[0].issued,1481);
});

test('Every proof badge resolves to the exact declaration, source and audited dependencies',()=>{
  const declarations=json(dir+'proofs.json').declarations;
  const asked=new Set();
  for(const i of instruments)for(const p of i.science.proofs||[]){
    asked.add(p.decl);
    const row=declarations[p.decl];
    assert.ok(row?.checked,p.decl);
    assert.equal(row.file,p.file);
    assert.equal(row.repo,p.repo);
    assert.equal(row.rev,p.rev);
    assert.equal(row.statement_sha256,hash(row.statement));
    if(row.repo==='genesis')assert.equal(hash(readFileSync(dir+row.file)),row.sha256);
    for(const ax of row.axioms)assert.ok(['propext','Quot.sound','Classical.choice'].includes(ax),ax);
    if(row.url)live(row.url);
    if(row.explorer)live(row.explorer);
  }
  assert.deepEqual(new Set(Object.keys(declarations)),asked);
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.sha256'))){
    assert.equal(hash(readFileSync(dir+file.replace(/\.sha256$/,''))),readFileSync(dir+file,'utf8').split(/\s/)[0],file);
  }
});

test('All presets, live readings, paired starts and reversible recipes work headlessly',async()=>{
  for(const ins of instruments){
    const i=await ready(ins.id);
    for(const preset of [{},...i.presets||[]]){
      const t=new Trial(i,{initial:preset.params,events:preset.events,seed:preset.seed});
      for(const c of i.controls){
        if(!c.step)continue;
        const u=(t.params[c.id]-c.min)/c.step;
        assert.ok(Math.abs(Math.round(u)-u)<1e-6,i.id+'/'+c.id);
      }
      t.read();
      t.seek(Math.min(7,t.end)); const values=throughFile(t.read());
      const read=new Trial(i,throughFile(t.snapshot())).read();
      assert.deepEqual(throughFile(read),values,i.id+' '+preset.title);
      if(i.views&&preset.view)assert.ok(i.views.some(([id])=>id===preset.view),i.id);
    }
    const choice=comparisons[i.id];
    assert.ok(i.metrics[choice.metric],i.id);
    const prepared=comparison(i,89,Math.min(23,i.end??23));
    const s=new Session(new Notebook());
    assert.ok(await s.open(throughFile(prepared)));
    assert.equal(s.pair,i.id);
    assert.equal(s.ref.tick,s.run.tick);
    assert.deepEqual(s.run.tape.events,s.ref.tape.events);
    assert.equal(s.run.tape.seed,s.ref.tape.seed);
    assert.deepEqual(Object.keys(s.run.tape.initial).filter(k=>s.run.tape.initial[k]!==s.ref.tape.initial[k]).sort(),
      Object.keys(choice.change).sort(),i.id);
    assert.equal(preparedPair(i,throughFile(s.record('Test'))),i.id);
    const invalid=throughFile(s.record('Edited'));
    invalid.trial.seed++;
    assert.equal(preparedPair(i,invalid),null);
  }
});

test('A carried phase or garden actually fits every advertised listening port',async()=>{
  const ports=new Map();
  for(const i of instruments.filter(x=>x.contact)){
    await ready(i.id);
    const s=new Session(new Notebook());
    await s.enter(i.id,{initial:i.id==='origin'?{start:'ear'}:{},cursor:3});
    for(const x of s.outputs()){
      const target=instruments.find(t=>t.accepts?.includes(x.family));
      assert.deepEqual(contact(target,x),x,i.id);
      ports.set(x.family,x);
    }
  }
  for(const i of instruments){
    for(const family of i.accepts||[]){
      await ready(i.id);
      const carry=ports.get(family);
      assert.ok(carry,family);
      const s=new Trial(i,{carry,cursor:4});
      assert.deepEqual(s.tape.carry,carry);
      s.read();
    }
  }
});

test('Paired edits retain both scheduled signals. Rewind and cancel publish whole clocks only',async()=>{
  const s=new Session(new Notebook());
  const events=[{tick:4,id:'pulse'},{tick:30,id:'pulse'},{tick:160,id:'pulse'}];
  await s.enter('origin',{initial:{start:'two'},cursor:10,events});
  s.compare();
  s.apply({id:'pulse'});
  assert.deepEqual(s.ref.tape.events,events);
  assert.deepEqual(s.run.tape.events.map(e=>e.tick),[4,10,30,160]);
  await s.seek(220);
  const held=s.runs().map(t=>t.snapshot());
  const abort=new AbortController();
  assert.equal(await s.seek(50,{signal:abort.signal,yieldAfter:0,progress:()=>abort.abort()}),false);
  assert.deepEqual(s.runs().map(t=>t.snapshot()),held);
  await s.seek(100);
  s.selection='both';
  s.apply({id:'param',key:'angle',value:-1});
  await s.seek(240);
  for(const t of s.runs()){
    assert.equal(t.tape.events.at(-1).tick,160);
    assert.deepEqual(t.state,new Trial(s.instrument,t.snapshot(),{bytes:0}).state);
  }
  const row=throughFile(s.record('Trial'));
  const saved=s.runs().map(t=>t.read());
  const copy=new Session(new Notebook());
  await copy.open(row);
  assert.deepEqual(copy.runs().map(t=>t.read()),saved);
  await copy.seek(42);
  copy.keep('A');
  copy.apply({id:'pulse'});
  assert.equal(copy.tick,42);
  assert.equal(copy.run.tape.events.at(-1).tick,42);
  assert.equal(copy.run.tape.horizon,42);
  assert.equal(held[0].horizon,220);
  assert.ok(copy.book.items.size);
});

test('Preparation controls replay scheduled inputs from the same start in both arms',async()=>{
  const s=new Session(new Notebook());
  await s.enter('witness',{events:[{tick:19,id:'point',x:.35,y:.35}],cursor:90});
  s.compare();
  assert.equal(s.apply({id:'param',key:'erase',value:true}),'restart');
  assert.equal(s.ref.tick,0);
  assert.equal(s.run.tick,0);
  assert.deepEqual(s.ref.tape.events,s.run.tape.events);
  await s.seek(73);
  assert.equal(s.run.read().phase,0);
  assert.ok(s.ref.read().phase>.005);
  const csv=[...repeat(s.instrument,{...s.record('paired'),every:42})];
  assert.deepEqual(csv.map(x=>x.tick),[0,0,19,19,42,42,73,73]);
  assert.deepEqual(csv.slice(-2).map(x=>x.side),['A','B']);
});

test('Sweep preserves common seeds, intervention instants, and rejects conflicting settings',()=>{
  const i=byId.get('origin');
  const t=tapeFor(i,{seed:4294967295,initial:{start:'two'},events:[
    {tick:4,id:'param',key:'angle',value:.22},{tick:5,id:'pulse'}]});
  const sweep={key:'fixed',values:[true,false],steps:14,repeats:2};
  const rows=[...grid(i,t,sweep)];
  assert.deepEqual(rows.map(x=>x.seed),[4294967295,4294967295,0,0]);
  assert.equal(summarise(rows,'link')[0].mean,t.initial.strength);
  assert.deepEqual([...series(i,{...t,cursor:15,horizon:15},10)].map(r=>r.tick),[0,4,5,10,15]);
  assert.throws(()=>[...grid(i,t,{...sweep,key:'angle',values:[1,2]})],/changes/);
  assert.throws(()=>[...grid(i,t,{...sweep,values:[true,true]})],/distinct/);
  assert.throws(()=>tapeFor(byId.get('sequence'),{initial:{lag:2.3}}),/whole/);
  assert.throws(()=>tapeFor(i,{initial:{angle:NaN}}));
  assert.throws(()=>tapeFor(i,{events:[{tick:4,id:'pulse'},{tick:3,id:'grow'}]}));
});

test('The command line reproduces the two preparation arms without a browser',()=>{
  const run=(...args)=>execFileSync(process.execPath,['scripts/genesis_run.mjs',...args]).toString();
  const p=JSON.parse(run('pair','collision','--tick','600'));
  assert.equal(p.reference.readings.exchange,1);
  assert.equal(p.trial.readings.exchange,0);
  const csv=run('pair','witness','--tick','73','--csv','--every','72').trim().split('\n');
  assert.equal(csv.length,7);
  assert.match(csv.at(-1),/^"B",73,/);
});
