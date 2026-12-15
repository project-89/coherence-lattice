import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import katex from 'katex';
import {models,chartFrame,dwell,errorSummary,location,findElement,yScale,electronCount,volumeSamples,interpolate} from '../src/js/physics/periodic-table-model.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const {elements:rows,provenance,finalProfiles}=JSON.parse(read('public/data/physics/periodic-table-results.json'));
const {profiles,provenance:source}=JSON.parse(read('public/data/physics/periodic-table-density.json'));
const close=(a,b,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b);

test('Two extracts of the same pinned Foundation run. Complete long table and searchable cells',()=>{
  assert.deepEqual(provenance,source);
  assert.equal(provenance.revision,'360151131d255ecb98a6bd3ebff3663c61b453ef');
  assert.equal(rows.length,118);
  assert.equal(new Set(rows.map(r=>location(r.z).join(','))).size,118);
  for (const [i,r] of rows.entries()) {
    assert.equal(r.z,i+1);
    for(const term of [r.name,r.symbol,' '+r.z]) assert.equal(findElement(rows,term),r);
    close(r.occupations.reduce((a,b)=>a+b),r.z,.00002);
  }
  assert.equal(findElement(rows,'cesium').z,55);
  assert.equal(findElement(rows,'119'),undefined);
  for (const [z,site] of [[1,[1,1]],[2,[1,18]],[18,[3,18]],[19,[4,1]],[57,[8,3]],[72,[6,4]],[103,[9,17]],[118,[7,18]]]) assert.deepEqual(location(z),site);
});
test('The drops and absolute energies survive scale changes',()=>{
  for (const model of Object.keys(models)) for (const n of [36,118]) {
    const sample=rows.slice(0,n), axis=yScale(model,sample);
    for(const row of sample) for(const energy of [row[model],row.nist].filter(x=>x!==null)) {
      const f=axis.fraction(energy);
      assert.ok(f>=0 && f<=1);
      close(axis.log ? axis.ticks.at(-1)**f : 25*f, energy,1e-8);
    }
  }
  assert.ok(rows.every((r,i)=>!i||r.shared>rows[i-1].shared));
  assert.deepEqual(rows.slice(0,35).filter((r,i)=>r.unscreened>rows[i+1].unscreened).map(r=>r.z),[2,10,28]);
  close(rows[17].unscreened-rows[18].unscreened,-56.088521831176);
  close(rows[17].living-rows[18].living,10.382619906302);
  for(const z of [2,10,18,36,54,86]) assert.ok(rows[z-1].frozen>rows[z].frozen);
});
test('Direct references alone define the error. The seven convergence flags remain visible',()=>{
  assert.equal(rows.filter(r=>r.kind==='evaluated').length,10);
  assert.equal(rows.filter(r=>r.nist===null).length,10);
  assert.ok(rows.slice(108).every(r=>r.kind==='absent'));
  assert.deepEqual(rows.filter(r=>!r.converged).map(r=>r.symbol),['Eu','Tb','Ho','Tm','Yb','Pa','No']);
  const stats=errorSummary(rows);
  assert.equal(stats.count,98);
  close(stats.frozen,1.0321587804462438);
  close(stats.living,1.0321592551818946);
});
test('Each recorded neutral snapshot integrates to the atomic number. No image extrapolation',()=>{
  assert.equal(profiles.length,20);
  assert.deepEqual(profiles.map(p=>p.z),rows.filter(r=>r.density).map(r=>r.z));
  assert.equal(profiles.flatMap(p=>p.frames).length,182);
  for (const p of profiles) {
    const radii=p.radius;
    assert.ok(radii.every((r,i)=>r>0&&(!i||r>radii[i-1])));
    assert.equal(radii.length,p.weight.length);
    for (const [i,f] of p.frames.entries()) {
      assert.ok(i ? f.step>p.frames[i-1].step : f.step===0);
      close(electronCount(p,f),p.z,1e-8);
      const samples=volumeSamples(radii,f);
      assert.equal(samples.length,radii.length);
      assert.ok(samples.every(v=>v>=0 && v<1e14));
      close(samples.reduce((t,v,j)=>t+p.weight[j]*4*Math.PI*radii[j]**2*v,0),p.z,1e-8);
      assert.equal(interpolate(radii,samples,0),null);
      assert.equal(interpolate(radii,samples,42),null);
      close(interpolate(radii,samples,radii[40]),samples[40],1e-5);
    }
  }
  close(interpolate([1,3],[6,10],2),8);
});
test('Every equation term has an accessible glossary entry',()=>{
  const lab=read('src/physics/periodic-table/lab.html'), glossary=JSON.parse(read('src/physics/periodic-table/symbols.json'));
  const html=katex.renderToString(lab.split('$$')[1],{displayMode:true,throwOnError:true,trust:true,strict:'ignore'});
  for(const key of Object.keys(glossary)) assert.ok(html.includes('data-symbol="'+key+'"'));
});

test('Discovery exposes exactly the atoms built so far, even at the rightmost click target',()=>{
  for (const key of Object.keys(models)) for(let z=1; z<=118; z++) {
    const frame=chartFrame(rows,key,z);
    assert.equal(frame.visible.length,z);
    assert.equal(frame.visible.at(-1).z,z);
    assert.ok(frame.fraction(z)>=0&&frame.fraction(z)<=1);
    assert.equal(frame.pick(1),z);
    assert.equal(frame.pick(-.1),1);
    assert.equal(frame.pick(frame.fraction(z)),z);
    assert.equal(frame.change,z===1?null:rows[z-1][key]-rows[z-2][key]);
  }
  assert.ok(chartFrame(rows,'living',2).change>0);
  assert.ok(chartFrame(rows,'living',3).change < -18);
  assert.ok(chartFrame(rows,'living',11).change < -14);
  assert.ok(chartFrame(rows,'living',19).change < -10);
  for (const limit of [36,118]) {
    const jump=chartFrame(rows,'living',18,limit);
    assert.equal(jump.visible.length,limit);
    assert.equal(jump.pick(1),limit);
  }
});
test('Each small cloud is the saved neutral atom at the final solver checkpoint',()=>{
  assert.equal(finalProfiles.length,20);
  assert.deepEqual(finalProfiles,profiles.map(p=>({z:p.z,radius:p.radius,radial:p.frames.at(-1).radial})));
  assert.deepEqual(finalProfiles.slice(0,3).map(p=>p.z),[1,2,3]);
  assert.equal(finalProfiles.find(p=>p.z===5),undefined);
});
test('The sequence pauses at the first cliffs and completes in under 45 seconds',()=>{
  assert.ok(dwell(2)>dwell(8) && dwell(11)>dwell(12) && dwell(19)>dwell(20));
  const ms=rows.slice(0,-1).reduce((sum,r)=>sum+dwell(r.z),0);
  assert.ok(ms>20000 && ms<45000);
});
