import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {anchors, getCue, picture, write, recall, agreement, STEPS, COUNT} from '../src/js/physics/intelligence-model.js';

const tree=picture('tree'),boat=picture('boat');
const final=frames=>frames[STEPS];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,a+' vs '+b);

test('the two histories and controls share identical eight-site prompts and read pose',()=>{
  assert.equal(tree.length,COUNT);
  assert.equal(boat.length,COUNT);
  assert.equal(anchors.filter(v=>v===1).length,4);
  assert.equal(anchors.filter(v=>v===-1).length,4);
  assert.ok(anchors.every((v,i)=>v===0 || (tree[i]===v&&boat[i]===v)));
  assert.notDeepEqual(tree,boat);
  const t=recall(write(tree)), b=recall(write(boat));
  assert.deepEqual(t[0],b[0]);
  assert.notDeepEqual(final(t),final(b));
  assert.ok(agreement(final(t),tree)>agreement(final(b),tree)+.15);
  assert.ok(agreement(final(b),boat)>agreement(final(t),boat)+.15);
});

test('an independent angular quadrature predicts decay of an opposing bond under clamping',()=>{
  function response(k){
    let num=0,den=0;
    for(let i=0;i<256;i++) {
      const c=Math.cos(2*Math.PI*i/256),p=Math.exp(k*c);
      num+=c*p; den+=p;
    }
    return num/den;
  }
  let k=1;
  for(let i=0;i<80;i++) k+=.024*(-response(k)-k*response(1));
  const matrix=write(tree,80);
  assert.ok(Math.abs(k-matrix[tree.indexOf(1)])<1e-8);
  for(let i=0;i<COUNT;i++) for(let j=0;j<COUNT;j++) assert.equal(matrix[i*COUNT+j],matrix[j*COUNT+i]);
});

test('the probe never receives a target or mutates a stored matrix, and anchor sites earn no credit',()=>{
  const m=write(tree), before=m.slice(), frames=recall(m);
  assert.deepEqual(m,before);
  const z=final(frames), bad=z.slice();
  for(let i=0;i<COUNT;i++) if(anchors[i]) bad[i]+=Math.PI;
  near(agreement(z,tree),agreement(bad,tree));
  const exact=Float64Array.from(tree,x=>x===1?0:Math.PI);
  near(agreement(exact,tree),1);
  near(agreement(exact.map(x=>x+Math.PI),tree),-1);
});

for(const [name,input] of [['tree',tree],['boat',boat]]) {
  test(name+' recall needs the exposure and the cue, and inverts when the cue does',()=>{
    const matrix=write(input);
    const upright=recall(matrix,getCue('blank'));
    assert.deepEqual(upright[0],final(upright));
    const t=recall(matrix);
    const score=agreement(final(t),input);
    assert.ok(score>.75 && score<.8);
    near(agreement(final(recall(matrix,getCue('reverse'))),input),-score);
    near(agreement(final(recall(write(input,0))),input),0);
    const fixed=recall(write(input,300,true),anchors,false);
    assert.deepEqual(fixed[0],final(fixed));
    const short=recall(write(input,80));
    assert.ok(agreement(short[40],input)>agreement(final(short),input));
  });
}

test('each equation symbol has an entry and there are six lessons',()=>{
  const load=name=>readFileSync(new URL('../src/physics/intelligence/'+name,import.meta.url),'utf8');
  const keys=[...load('lab.html').matchAll(/symbol=(intel_\w+)/g)].map(m=>m[1]);
  assert.deepEqual(keys.sort(),Object.keys(JSON.parse(load('symbols.json'))).sort());
  assert.equal(JSON.parse(load('chapter.json')).lessons.length,6);
});
