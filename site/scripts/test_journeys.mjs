import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import katex from 'katex';
import {R0} from '../src/js/common.js';
import {SYMBOL_LEXICON} from '../src/js/equations.js';
import {spring,ring,ringStep,ringMeasures,globe,spin,comparison,makePair,pairStep} from '../src/js/physics/first-models.js';
import {field,integrate,pulse,winding,response,bond,stepSize,sibling,deviation} from '../src/js/physics/universe-model.js';

const read=file=>fs.readFileSync(new URL('../dist'+file,import.meta.url),'utf8');
const json=file=>JSON.parse(read(file));
const near=(x,y,eps=1e-10)=>assert.ok(Math.abs(x-y)<eps,`${x} vs ${y}`);
const sum=x=>x.reduce((a,b)=>a+b,0);

test('Three journeys, complete links, active lessons separate from course outlines',()=>{
  const {journeys}=json('/data/journeys.json');
  assert.equal(journeys.length,3);
  assert.equal(json('/data/curriculum.json').resources.journeys,'/data/journeys.json');
  for(const file of ['/llms.txt','/llms-full.txt','/agents.txt','/.well-known/agent.json'])assert.match(read(file),/\/data\/journeys.json/);
  const {lessons}=json('/data/curriculum.json');
  const proofIds=new Set(json('/data/lean_foundation.json').nodes.map(n=>n.decl));
  for(const path of journeys){
    assert.ok(read(path.url+'index.html').includes('data/journeys.json'));
    for(const course of path.courses||[]) for(const url of course.lessons) assert.ok(lessons[url],url);
  }
  const ch=journeys[1].chapters;
  assert.equal(ch.filter(c=>c.part!=='interlude').length,15);
  assert.equal(ch.find(c=>c.part==='interlude').url,'/physics/cosmic-dawn/');
  assert.equal(new Set(ch.map(c=>c.url)).size,16);
  for (const c of ch) {
    const guide=json(c.guide),html=read(c.url+'index.html');
    assert.equal(guide.url,c.url);
    assert.equal(guide.lessons.length,6);
    assert.ok(html.includes(c.guide));
    for(const key of ['known','proposal','evidence'])assert.ok(guide[key].length>40,c.url);
    guide.lessons.forEach((l,i)=>{
      assert.equal(l.url,c.url+'#lesson-'+(i+1));
      assert.ok(html.includes(`id="lesson-${i+1}"`));
      assert.ok(l.notice&&l.idea&&l.try&&l.title);
    });
    for(const [,url] of guide.links){
      const u=new URL(url,'https://example.org');
      if(u.searchParams.has('node'))assert.ok(proofIds.has(u.searchParams.get('node')),url);
      if(!url.startsWith('/'))continue;
      read(u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    }
    const equations=[...html.matchAll(/\$\$([\s\S]*?)\$\$/g)];
    assert.ok(equations.length,c.url);
    for(const block of html.split('<div class="math-block"').slice(1)){
      assert.match(block.split('$$')[0],/class="status-pill (identity|preliminary)"/,c.url);
    }
    for(const [,tex] of equations){
      katex.renderToString(tex,{throwOnError:true,trust:true,strict:false});
      assert.match(tex,/htmlData\{symbol=/);
      for(const [,sym] of tex.matchAll(/htmlData\{symbol=([^}]+)}/g)){
        const term=guide.symbols[sym]||SYMBOL_LEXICON[sym];
        assert.ok(term?.name&&term?.pronounce&&term?.description,c.url+' '+sym);
      }
    }
  }
});

test('Period scaling, parallel transport, double cover and noncommuting turns',()=>{
  const s=spring([1,5,10],0);
  near(spring([4,5,10],0).period,2*s.period);
  near(spring([1,5,10],s.period/4).x,0);
  near(globe([30,360]).angle,-Math.PI);
  near(globe([-30,90]).angle,Math.PI/4);
  near(globe([0,300]).east,1);
  near(spin([360,0]).q[0],-1);
  near(spin([720,0]).q[0],1);
  near(spin([90,90]).axes[0][2],1);
  near(spin([90,90],true).axes[0][2],0);
  for(const reverse of [true,false]){
    const p=spin([20,137],reverse),q=spin([380,137],reverse);
    p.q.forEach((x,i)=>near(x,-q.q[i]));
    p.axes.flat().forEach((x,i)=>near(x,q.axes.flat()[i]));
    p.axes.forEach(x=>near(Math.hypot(...x),1));
  }
});

test('Local relabelling leaves energy and trajectories unchanged',()=>{
  const a=makePair([65,-12,0]),b=makePair([65,-12,137]);
  for(let t=0;t<400;t++) {
    near(comparison(a).energy,comparison(b).energy);near(a.k,b.k);
    pairStep(a,.01,true);pairStep(b,.01,true);
  }
  const g=ring([1,.2]);
  const previous=sum(g.phase);
  ringStep(g,.01,false);
  near(sum(g.phase)-previous,.01*sum(g.base));near(sum(g.k),g.n);
  g.phase.fill(0);near(ringMeasures(g).pr,1);near(ringMeasures(g).order,1);
  g.phase.fill(Math.PI/2,g.n/2);near(ringMeasures(g).pr,2);
});

test('Grid CLR agrees with a direct two-clock calculation, distinct frozen control',()=>{
  for(let i=0;i<2048;i++){const x=(i+.2)/512;near(response(x),R0(x),3e-8);}
  const a=field(2),b=field(2),uncoupled=field(1);
  const gap=a.phase[1]-a.phase[0];
  integrate(a);integrate(b,false);integrate(uncoupled);
  near(a.east[0],1+stepSize*.65*(Math.cos(gap)*R0(1)-.25),1e-9);
  near(b.east[0],1);
  near(a.phase[0],b.phase[0]);
  near(a.phase[0]-uncoupled.phase[0],stepSize*Math.sin(gap));
  integrate(a);integrate(b,false);assert.notEqual(a.phase[1],b.phase[1]);
});

test('A pulse propagates locally. Signs of both elementary windings and all sites verified',()=>{
  const f=field(4);
  integrate(f);
  const control=sibling(f);
  const charges=f.phase.map((_,i)=>winding(f,i));
  assert.equal(sum(charges),0);assert.equal(sum(charges.map(Math.abs)),2);
  pulse(f,0);integrate(f);integrate(control);
  const changed=Array.from(f.phase.keys()).filter(i=>f.phase[i]!==control.phase[i]);
  assert.deepEqual(changed,[0,1,64]);
  assert.ok(deviation(f,control,0)>.1);near(deviation(f,control,2),0);
  assert.equal(bond(f,63).end,63);
  const g=field(5);
  assert.equal(g.count,102400);
  const p=g.phase.slice();integrate(g);
  assert.ok(g.phase.every((v,i)=>Number.isFinite(v)&&p[i]!==v));
  near(sum(g.phase)-sum(p),stepSize*sum(g.speed),1e-6);
});
