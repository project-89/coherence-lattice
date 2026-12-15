import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newField, advance, ripple, traceLoop, defects, WIDTH, HEIGHT, DT, response} from '../src/js/physics/particles-model.js';
import {loopReading, paintField} from '../src/js/physics/particles-renderer.js';

const x=(WIDTH-1)/2, y=(HEIGHT-1)/2;
function near(a,b,eps=1e-11) {assert.ok(Math.abs(a-b)<eps,a+' vs '+b);}
function until(f,t,dt=DT) {while (f.time<t) advance(f,dt);}

test('linear test fields turn once, reverse on reflection and become unreadable through zero',()=>{
  for(const sign of [1,-1]) {
    const f=newField('uniform');
    for(let i=0;i<f.u.length;i++) {
      f.u[i]=i%WIDTH-x;
      f.v[i]=sign*(y-Math.floor(i/WIDTH));
    }
    const loop=traceLoop(f,x,y,9);
    assert.equal(loop.charge,sign);
    near(loopReading(loop,1).turns,sign);
    near(loopReading(loop,.37).turns,sign*.37);
    assert.equal(traceLoop(f,x,y,9,true).charge,-sign);
    assert.equal(traceLoop(f,x-5,y,5).charge,null);
    assert.equal(traceLoop(f,x-10,y,4).charge,0);
    assert.equal(traceLoop(f,1,1,7).charge,null);
    assert.deepEqual(defects(f),[{x,y,charge:sign}]);
  }
});

test('a smooth twist deforms the picture and leaves all magnitudes and signed counts intact',()=>{
  const f=newField(), old=f.u.slice(), v=f.v.slice();
  ripple(f,x-18,y-6);
  assert.ok(Math.max(...f.u.map((a,i)=>Math.abs(a-old[i])))>.3);
  for(let i=0;i<old.length;i++) near(f.u[i]**2+f.v[i]**2,old[i]**2+v[i]**2);
  for(const r of [4,14,23]) {
    assert.equal(traceLoop(f,x-24,y,r).charge,1);
    assert.equal(traceLoop(f,x+24,y,r).charge,-1);
  }
  assert.equal(traceLoop(f,x,y,31).charge,0);
});

test('circular response agrees with direct angular quadrature',()=>{
  for(const k of [0,.2,.75,1]) {
    let n=0,d=0;
    for(let j=0;j<2048;j++) {
      const c=Math.cos(2*Math.PI*j/2048), w=Math.exp(k*c);
      n+=w*c; d+=w;
    }
    near(response(k),n/d,2e-12);
  }
});

test('the uniform rest state remains stationary, and each link exerts equal opposite pulls',()=>{
  const f=newField('uniform');
  until(f,2);
  assert.ok(f.u.every(a=>a===1) && f.kx.every(a=>a===1));
  const i=WIDTH*20+22;
  f.u[i]=-1; f.drag.fill(0); advance(f);
  near(f.du[i],DT*8);
  near(f.du.reduce((a,b)=>a+b,0),0);
  near(f.kx[i],1-DT*.046*2*response(1));
  near(f.ky[i-WIDTH],f.kx[i]);
});

for(const adaptive of [true,false]) {
  test((adaptive?'adaptive':'fixed')+' birth and collision persist on halving the time step',()=>{
    for(const dt of [DT,DT/2]) {
      for(const scene of ['birth','collision']) {
        const f=newField(scene,adaptive);
        assert.equal(defects(f).length,scene==='birth'?0:2);
        until(f,1.5,dt);
        assert.equal(defects(f).length,2);
        until(f,7,dt);
        assert.deepEqual(defects(f).map(c=>c.charge),[1,-1]);
        assert.equal(traceLoop(f,x,y,23).charge,0);
        assert.equal(traceLoop(f,defects(f)[0].x,y,10.5).charge,1);
        until(f,26,dt);
        assert.equal(defects(f).length,0);
        assert.equal(traceLoop(f,x,y,23).charge,0);
        assert.equal(Math.min(...f.kx)<.99,adaptive);
        for(const a of [f.u,f.v,f.kx,f.ky]) assert.ok(a.every(Number.isFinite));
        if (!adaptive) assert.ok(f.kx.every(a=>a===1)&&f.ky.every(a=>a===1));
      }
    }
    const f=newField('pair',adaptive);
    until(f,40); assert.equal(defects(f).length,2);
    until(f,70); assert.equal(defects(f).length,0);
  });
}

test('a wave moves without a defect and observation leaves the simulation untouched',()=>{
  const f=newField('wave'), initial=f.v.slice();
  until(f,13);
  const snapshot=structuredClone(f);
  assert.equal(defects(f).length,0);
  assert.equal(traceLoop(f,x,y,16).charge,0);
  assert.notDeepEqual(f.v,initial);
  const pixels=new Uint8ClampedArray(144*92*4);
  paintField(f,pixels,144,92);
  assert.ok(pixels.some((c,i)=>i%4!==3&&c>105));
  assert.deepEqual(f,snapshot);
});

test('each equation key is unique and explained, with a six-lesson guide',()=>{
  const load=name=>readFileSync(new URL('../src/physics/particles/'+name,import.meta.url),'utf8');
  const symbols=JSON.parse(load('symbols.json'));
  const keys=[...load('lab.html').matchAll(/symbol=(ptcl_\w+)/g)].map(m=>m[1]);
  assert.deepEqual(keys.sort(),Object.keys(symbols).sort());
  assert.equal(JSON.parse(load('chapter.json')).lessons.length,6);
});
