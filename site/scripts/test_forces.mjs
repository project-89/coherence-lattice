import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {destination,extract} from './extract_forces.mjs';
import {field,lines,loop,spread,decay} from '../src/js/physics/forces-model.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b);
const data=JSON.parse(readFileSync(destination));

test('midpoint cancellation, addition and inverse squares',()=>{
  close(field(0,0,'like')[0],0);
  close(field(0,0,'gravity')[0],0);
  close(field(0,0,'opposite')[0],2);
  close(field(.5,0,'like')[0],1/1.5**2-1/.5**2);
  close(field(.5,0,'gravity')[0],-field(.5,0,'like')[0]);
  close(field(0,1,'like')[1],1/Math.sqrt(2));
});
test('every sampled field-line segment points along the local force',()=>{
  for(const kind of ['like','opposite','gravity']){
    for(const line of lines(kind)){
      for(let i=1;i<line.length;++i){
        const [x,y]=line[i-1], [xx,yy]=line[i];
        const [dx,dy]=field((x+xx)/2,(y+yy)/2,kind);
        assert.ok((xx-x)*dx+(yy-y)*dy>0);
      }
    }
  }
});
test('neutron decay respects electric charge and lepton number',()=>{
  assert.deepEqual(decay(false),{particles:['u','d','d'],charge:0,lepton:0});
  assert.deepEqual(decay(true),{particles:['u','d','u','e','n'],charge:0,lepton:0});
});
test('changing the labels preserves the full loop and the two-wave comparison',()=>{
  for(let frame=-120;frame<=120;frame+=8)for(let flux=-180;flux<=180;flux+=5){
    const q=loop(frame,flux);
    close(q.links[0]-20,frame);
    close(q.links[1]-35,-frame);
    close(q.shift,flux);
    const angle=flux*Math.PI/180;
    close(q.brightness,((1+Math.cos(angle))**2+Math.sin(angle)**2)/4);
  }
});
test('three reported gaps recompute and both curves end at their smallest sampled gap',()=>{
  for(const scan of [data.standard,data.extended]){
    const gaps=scan.trace.map(spread);
    close(scan.spread,Math.min(...gaps));close(scan.spread,gaps.at(-1));
    for(let i=1;i<scan.trace.length;i++)assert.ok(scan.trace[i][0]>=scan.trace[i-1][0]*(1-1e-12));
  }
  close(spread(data.alternative.endpoint),data.alternative.spread);
  assert.deepEqual([data.standard,data.extended,data.alternative].map(s=>s.spread.toFixed(2)),['3.14','0.62','2.01']);
});
test('archived inputs match the published data',()=>{
  const missing=data.sources.map(s=>s.path).filter(path=>!existsSync(new URL('../../'+path,import.meta.url)));
  assert.ok(missing.length===0,'Missing pinned Foundation source files: '+missing.join(', ')+'. Run "make init-all" (or "make init-platonic") from the repository root to initialize the foundation submodule, then rerun this test.');
  assert.deepEqual(extract(),data);
});
