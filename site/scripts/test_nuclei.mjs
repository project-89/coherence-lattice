import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stretch,shell,binding} from '../src/js/physics/nuclei-model.js';
const {cells}=JSON.parse(readFileSync(new URL('../public/data/physics/nuclei-results.json',import.meta.url)));
test('Angular stretch is regular at the poles and gives the recorded map degree',()=>{
  for(const {b,angular} of cells) {
    for (const z of [-1,0,1]) assert.ok(Number.isFinite(stretch(b,Math.sqrt(1-z*z),0,z)));
    const points=shell(b);
    assert.ok(Math.abs(points.reduce((s,p)=>s+p.j,0)/points.length-angular.B_quad)<1e-6);
    assert.ok(points.every(({x,y,z})=>Math.abs(stretch(1,x,y,z)-1)<1e-12));
  }
  assert.equal(stretch(2,0,0,1),0);
  assert.equal(stretch(2,1,0,0),4);
});
test('Bright extrema of the three- and four-wrap maps match tetrahedral and cubic symmetry',()=>{
  for(const b of [3,4]) {
    let corners=0;
    const k=Math.sqrt(1/3);
    for(const x of [-k,k]) for (const y of [-k,k]) for(const z of [-k,k]) {
      if (stretch(b,x,y,z)>7.999) corners++;
    }
    assert.equal(corners,b===3?4:8);
  }
});
test('Shape counts and boundary-sensitive shift survive extraction',()=>{
  assert.deepEqual(cells.map(c=>c.shape.living[0]),[7,8,8]);
  assert.deepEqual(cells.map(c=>c.shape.frozen[0]),[7,8,8]);
  const shifts=cells[2].energies.map(e=>binding(4,e.living).deficit-binding(4,e.frozen).deficit);
  assert.deepEqual(shifts.map(Math.sign),[-1,1,-1,-1]);
  assert.ok(Math.abs(shifts[2]+.00065382175052475)<1e-12);
});
