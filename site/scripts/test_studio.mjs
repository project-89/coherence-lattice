import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import katex from 'katex';
import {samples} from '../src/js/studio/graph.js';
import {readAnswer,closeEnough} from '../src/js/studio/answer.js';
const read=url=>fs.readFileSync(new URL('../dist'+url,import.meta.url),'utf8');
const json=url=>JSON.parse(read(url));
const studio=json('/data/studio.json');
const eq=(a,b)=>Math.abs(a-b)<1e-6;

test('The immersive lab guides and the notebooks are reachable by an agent',()=>{
  const guide=json('/data/journeys.json');
  assert.deepEqual(guide.immersive.map(l=>l.url).sort(),['/physics/clifford/','/physics/elements/','/physics/ocean/']);
  assert.equal(json('/.well-known/agent.json').endpoints.studio,studio.guide);
  assert.equal(json('/data/curriculum.json').resources.studio,studio.guide);
  for(const file of ['/llms.txt','/llms-full.txt','/agents.txt'])assert.ok(read(file).includes(studio.guide));
  for(const lab of guide.immersive){
    const g=json(lab.guide);
    assert.equal(g.url,lab.url);
    assert.ok(g.activities.length>=3 && g.limits.length>50);
    for(const a of g.activities)assert.ok(a.title&&a.try&&a.notice);
    assert.ok(read(lab.url+'index.html').includes(lab.guide));
  }
});

test('Every proposed topic has its own working example with an independent numeric key and reachable input',async()=>{
  const plans=json('/data/course-plans.json').stages.flatMap(s=>s.courses);
  assert.equal(plans.length,26);
  const ids=studio.courses.map(c=>c.id);
  assert.deepEqual(ids,plans.map(c=>c.id));
  let count=0;
  for(const [k,course] of studio.courses.entries()){
    const b=json(course.guide);
    const rows=(await import('../src'+b.source)).default[b.id];
    assert.equal(rows.length,plans[k].lessons.length);
    assert.equal(b.examples.length,rows.length);
    for(const [i,l] of rows.entries()){
      const sample=b.examples[i],msg=b.id+' #'+(i+1)+' '+l.input;
      assert.equal(sample.title,plans[k].lessons[i].title,msg);
      assert.ok(sample.picture.length>16,msg+' illustration');
      assert.equal(sample.url,course.url+'#lesson-'+(i+1));
      for(const key of ['input','output','rhs','pronounce','idea','ask','correct','misconception','why']){
        assert.ok(l[key]?.length,msg+' '+key);assert.equal(sample[key],l[key],msg);
      }
      assert.notEqual(l.correct,l.misconception,msg);
      assert.ok(['bars','steps','curve'].includes(l.kind),msg);
      assert.ok(l.max>l.min&&l.step>0,msg);
      for(const x of [l.from,l.to,l.max]){
        const n=(x-l.min)/l.step;
        assert.ok(x>=l.min&&x<=l.max&&eq(n,Math.round(n)),msg+' off-grid '+x);
      }
      const n=Math.round((l.max-l.min)/l.step);
      for(let j=0;j<=n;j++)assert.ok(Number.isFinite(l.fn(Number((l.min+j*l.step).toPrecision(12)))),msg);
      assert.ok(Number.isFinite(l.check)&&eq(l.fn(l.to),l.check),msg+' key');
      assert.ok(!eq(l.fn(l.to),l.fn(l.from)),msg+' start');
      const ys=samples(l).map(([,y])=>y);
      assert.ok(ys.every(Number.isFinite)&&Math.min(...ys)<Math.max(...ys),msg+' graph');
      count++;
    }
  }
  assert.equal(count,183);
});
test('Equations, moves, pronunciations and links to Lean agree with the published guides',()=>{
  const declarations=new Set(json('/data/lean_foundation.json').nodes.map(n=>n.decl));
  for(const c of studio.courses){
    const b=json(c.guide),html=read(b.url+'index.html');
    assert.ok(html.includes(b.guide)&&html.includes(b.source));
    assert.ok(b.project&&b.derivation.boundary);
    if(b.proof)assert.ok(declarations.has(b.proof.url.split('node=')[1]),c.id);
    for(const [i,l] of b.derivation.lines.entries()){
      assert.ok(l.lhs&&l.rhs&&l.say&&(!i||(l.move&&l.trap&&l.reason&&l.move!==l.trap)),c.id);
    }
    const math=[...html.matchAll(/\$\$([\s\S]*?)\$\$/g)];
    assert.equal(math.length,b.examples.length+b.derivation.lines.length,c.id);
    for(const [,tex] of math){
      katex.renderToString(tex,{trust:true,strict:code=>code==='htmlExtension'?'ignore':'error',throwOnError:true,displayMode:true});
      const terms=[...tex.matchAll(/\\htmlData\{symbol=([^}]+)\}/g)];
      assert.ok(terms.length>=2,c.id);
      for(const [,key] of terms){
        const t=b.symbols[key];
        assert.ok(t.name&&t.pronounce&&t.description,c.id+' '+key);
      }
    }
  }
});
test('Written predictions accept fractions, exponents and signed decimals, while rejecting incomplete answers',()=>{
  for(const entry of ['1/0','2/','1/2/3','','1.5e309','3+4'])assert.equal(readAnswer(entry),null);
  for(const entry of ['−1/2','-0.5','-5e-1','-0,5'])assert.equal(readAnswer(entry),-.5);
  assert.ok(closeEnough(readAnswer('1/3'),1/3)&&closeEnough(.333,1/3));
  assert.ok(!closeEnough(0,.0003)&&!closeEnough(1,0));
});
