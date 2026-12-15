import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stretchToday,reference,GHz,expand,radiance,stages} from '../src/js/physics/cosmic-dawn-model.js';
const spectrum=JSON.parse(readFileSync(new URL('../public/data/physics/cosmic-dawn.json',import.meta.url)));
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b);

test('from last scattering to today, wavelength and radiation temperature scale inversely',()=>{
  assert.equal(stages.length,6);
  assert.equal(stretchToday,1100);
  assert.equal(expand(stretchToday).temperature,reference);
  assert.equal(expand(stretchToday).redshiftToToday,0);
  assert.equal(expand(2).temperature,expand(1).temperature/2);
  close(expand(1).temperature,2997.5);
  for(let i=0;i<=1000;i++){
    const x=expand(stretchToday**(i/1000));
    close(x.temperature*x.microns,reference*stretchToday);
    close(x.temperature/reference,1+x.redshiftToToday);
  }
  assert.throws(()=>expand(0),RangeError);
});
test('Planck brightness uses frequency units and has the correct peak and scaling',()=>{
  close(GHz(1),29.9792458);
  close(radiance(0,reference),0);
  // Independent cgs evaluation with the exact constants and decimal arithmetic.
  close(radiance(160,reference),383.66502217557);
  for(const f of [20,70,160,380,640])close(radiance(f*2,reference*2),8*radiance(f,reference));
  const peak=Array.from({length:670},(_,i)=>radiance(i,reference));
  assert.equal(peak.indexOf(Math.max(...peak)),160);
});
test('43 increasing frequencies, published residuals and positive uncertainty bars',()=>{
  assert.equal(spectrum.sha256,'df793c3dca09ebfa7dbc5aa0ec1951daa8884431bc30eff28a710d7516cf50fa');
  assert.equal(spectrum.channels.length,43);
  assert.deepEqual(spectrum.channels[7],[5.45,383.478,-10,18]);
  assert.deepEqual(spectrum.channels.at(-1),[21.33,4.523,-432,282]);
  let last=0;
  for(const [cm,intensity,residual,sigma] of spectrum.channels){
    assert.ok(cm>last && sigma>0);last=cm;
    // The source uses rounded tabulation and historic constants. Check
    // the scale but never infer the reported residual by subtracting here.
    close(radiance(GHz(cm),reference),intensity-residual/1000,.01);
  }
});
