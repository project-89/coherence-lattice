import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { destination, extract } from './extract_black_holes.mjs';
import { collapse, traceRay, critical, photonRadius, beacon, crossingTime, encode, limit90 } from '../src/js/physics/black-holes-model.js';

const read = path => JSON.parse(readFileSync(path,'utf8'));
const data = read(destination);
const near = (a,b,tolerance=1e-12) => assert.ok(Math.abs(a-b)<tolerance, a+' differs from '+b);

test('capture, escape and the photon sphere satisfy the first integral',()=>{
  for (const b of [1.4,2,2.598,critical,2.599,2.612,3,4]) {
    const ray=traceRay(b);
    assert.equal(ray.outcome,b===critical?'critical':b<critical?'capture':'escape');
    for (const {u,v} of ray.points) near(v*v+u*u*(1-u),1/(b*b),1e-10);
    if (b<critical) {
      near(ray.points.at(-1).u,1,1e-10);
      assert.equal(ray.deflection,null);
    } else if (b>critical) {
      assert.ok(ray.closest>photonRadius);
      near(ray.closest/Math.sqrt(1-1/ray.closest),b,1e-8);
      near(traceRay(b,.003).deflection,ray.deflection,1e-6);
    } else {
      near(ray.points.at(-1).u,2/3,1e-6);
      assert.ok(ray.points.every(p=>p.u<2/3 && p.v>0));
    }
  }
});
test('weak deflection approaches the GR result 2/b, with the 15π/16b² correction',()=>{
  const b=100;
  const angle=traceRay(b).deflection;
  near(angle,2/b+15*Math.PI/(16*b*b),6e-6);
  assert.ok(traceRay(2.599).deflection>2*Math.PI);
  assert.ok(traceRay(2.598).phi>2*Math.PI);
});
test('outgoing pulses obey the free-fall redshift via independent finite differences',()=>{
  assert.deepEqual(beacon(0),{proper:0,radius:4,arrival:0,ratio:0.5});
  const h=1e-6;
  for(const t of [.02,.5,.9,.99,.999]) {
    const q=beacon(t), next=beacon(t+h), prev=beacon(t-h);
    near((next.radius-prev.radius)/(next.proper-prev.proper),-1/Math.sqrt(q.radius),1e-8);
    near((next.proper-prev.proper)/(next.arrival-prev.arrival),q.ratio,2e-8);
  }
  assert.equal(beacon(1).proper,crossingTime);
  assert.equal(beacon(1).arrival,Infinity);
  assert.equal(beacon(1).radius,1);
  assert.ok(beacon(.999).arrival>beacon(.99).arrival);
});
test('each single strip permits either bit equally often, joint comparison recovers it',()=>{
  for (const bit of [0,1]) {
    const strip = [0,1].map(mask=>encode([bit],[mask])[0]);
    assert.deepEqual([...strip].sort(),[0,1]);
    assert.deepEqual(encode(strip,[0,1]),[bit,bit]);
  }
});
test('interpolate the logged injection curves and compare the same amplitude at the stated delay',()=>{
  assert.equal(data.events.length,16);
  assert.equal(new Set(data.events).size,data.nEvents);
  for(const scan of [data.flat,data.thermal]) {
    assert.equal(scan.trialsPerPoint,500);
    assert.deepEqual(scan.delayWindow,[.97,1.03]);
    near(limit90(scan.curve),scan.limit90,.00005);
    for(const [,f] of scan.curve) near(f*500,Math.round(f*500),1e-7);
    assert.ok(scan.localP>.5);
  }
  assert.ok(data.flat.limit90<data.comparison && data.comparison<data.thermal.limit90);
  assert.equal(data.thermal.limit90,.1832);
  assert.equal(data.flat.limit90,.059);
  near(data.coreAmplitude**2,data.coreEnergyFraction,.00005);
  near(data.comparison,data.coreAmplitude,.0005);
});
test('checked-in public data matches archived Foundation files',()=>{
  const missing=data.sources.map(({path})=>path).filter(path=>!existsSync(new URL('../../'+path,import.meta.url)));
  assert.ok(missing.length===0,'Missing pinned Foundation source files: '+missing.join(', ')+'. Run "make init-all" (or "make init-platonic") from the repository root to initialize the foundation submodule, then rerun this test.');
  assert.deepEqual(extract(),data);
});

test('dust horizon originates inside, meets the surface at 2M and stays there',()=>{
  const {birth,crossing}=collapse(0);
  near(birth, Math.PI/2);near(crossing,2*Math.PI/3);
  assert.equal(collapse(0).horizon,null);near(collapse(0).radius,4);
  near(collapse(birth).horizon,0);near(collapse(crossing).horizon,1);
  near(collapse(crossing).radius,1);
  const mid=collapse((birth+crossing)/2);
  assert.ok(mid.horizon>0 && mid.horizon<mid.radius);
  assert.ok(collapse(2.6).radius<1);near(collapse(2.6).horizon,1);
});
