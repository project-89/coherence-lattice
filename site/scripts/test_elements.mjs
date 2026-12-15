import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import katex from 'katex';
import {value,compare,scale,metrics,period,included,matches,neighbour,challenges,challengeResult,logLayers,radiusFraction,nearestRadius} from '../src/js/physics/elements-model.js';
import {tint} from '../src/js/physics/elements-art.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {elements:rows}=JSON.parse(read('public/data/physics/periodic-table-results.json'));
const {profiles}=JSON.parse(read('public/data/physics/periodic-table-density.json'));
const row=z=>rows[z-1];
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

test('The scales preserve every value, including signed differences and missing references',()=>{
  for (const [key,{bounds:[lo,hi],log}] of Object.entries(metrics)) {
    for (const r of rows) {
      const v=value(r,key), t=scale(v,key);
      if(r.z>108 && (key==='nist'||key==='error')) {
        assert.equal(v,null);assert.equal(t,null);continue;
      }
      assert.ok(Number.isFinite(v)&&t>=0&&t<=1);
      near(log?lo*(hi/lo)**t:lo+t*(hi-lo),v,1e-7);
      assert.ok(tint(t,key).split(',').map(Number).every(x=>x>=0&&x<=255));
    }
  }
  near(value(row(18),'error'),-1.354744749981038);
  near(value(row(19),'shift'),-.001763339,1e-6);
  near(compare(row(18),row(19),'living').difference,10.38261990630161);
  assert.equal(compare(row(118),row(86),'nist').difference,null);
  assert.equal(compare(row(86),row(118),'error').difference,null);
});
test('The two detached rows keep their periods. Searches, filters and directional navigation preserve identity',()=>{
  assert.deepEqual([1,2,3,4,5,6,7].map(p=>rows.filter(r=>period(r)===p).length),[2,8,8,18,18,32,32]);
  for (const [filter,n] of Object.entries({flagged:7,density:20,absent:10,evaluated:10,direct:98})) {
    assert.equal(rows.filter(r=>included(r,filter)).length,n);
  }
  for (const r of rows) for (const text of [r.name,r.symbol,String(r.z)]) assert.equal(matches(rows,text)[0],r);
  assert.equal(matches(rows,'aluminum')[0].z,13);assert.equal(matches(rows,'cesium')[0].z,55);
  assert.equal(neighbour(rows,row(1),'ArrowRight').z,2);
  assert.equal(neighbour(rows,row(2),'ArrowDown').z,10);
  assert.equal(neighbour(rows,row(57),'ArrowDown').z,89);
  assert.equal(neighbour(rows,row(54),'ArrowDown',4).z,58);
  const saved=rows.filter(r=>r.density);
  assert.equal(neighbour(saved,row(4),'ArrowRight').z,6);
});
test('Discovery answers are determined by the records',()=>{
  const answers=challenges.map(q=>challengeResult(q,rows).winner);
  assert.deepEqual(answers.map(q=>q.name),['He → Li','Neon','Rn → Og']);
  near(answers[0].v,row(2).living-row(3).living);
  assert.equal(answers[2].v,null);
});
test('Every radial probe returns the recorded radius and conserves neutral electron count',()=>{
  for(const profile of profiles) {
    for(const [i,r] of profile.radius.entries()) assert.equal(nearestRadius(profile,radiusFraction(r)),i);
    for(const frame of profile.frames) {
      const counts=logLayers(profile,frame);
      near(counts.reduce((s,q,i)=>s+q*profile.weight[i]/profile.radius[i],0),profile.z);
    }
  }
});
test('Equation terms are present in the local glossary and exercises in the agent guide',()=>{
  const page=read('src/physics/elements/lab.html');
  const glossary=JSON.parse(read('src/physics/elements/symbols.json'));
  const terms=page.split('$$').filter((_,i)=>i%2).flatMap(tex=>{
    const html=katex.renderToString(tex,{throwOnError:true,strict:'ignore',trust:true});
    return Array.from(html.matchAll(/data-symbol="([^"]+)"/g),m=>m[1]);
  });
  assert.deepEqual(terms.sort(),Object.keys(glossary).sort());
  const guide=JSON.parse(read('src/physics/elements/guide.json'));
  assert.ok(guide.activities.length>=3&&guide.activities.every(a=>a.title&&a.try&&a.notice));
});
