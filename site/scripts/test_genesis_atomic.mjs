import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Trial} from '../src/js/genesis/engine.js';
import {ready} from '../src/js/genesis/atlas.js';
import {volume,archive} from '../src/js/genesis/atomic/fields.js';
import {thomson,trace} from '../src/js/genesis/atomic/flux.js';

test('Signed orbital reconstruction covers every frame and retains the missed lithium tolerance',async()=>{
  const ins=await ready('exclusion');
  const buf=readFileSync('public/data/genesis/atomic.bin');
  assert.equal(createHash('sha256').update(buf).digest('hex'),archive.fields_sha256);
  let offset=0;
  for(const [run,row] of Object.entries(archive.spectra)){
    const a=row.final.a,n=row.grid;
    const trial=new Trial(ins,{initial:{run},cursor:ins.end});
    const m=trial.read(), outer=row.final.alpha_orbitals.at(-1);
    assert.equal(m.node,outer.n_radial_nodes);
    assert.ok(Math.abs(m.radius-outer.mean_r_bohr)<1e-10);
    assert.equal(m.res,row.final.res);
    assert.equal(row.absolute_difference,0);
    assert.equal(m.res>1e-6,run==='Li24prior');
    for(const frame of row.frames)for(const orbital of frame.orbitals){
      assert.equal(orbital.offset,offset);
      const reconstructed=volume(n,orbital);
      offset+=n**3;
      let norm=0;
      for(const v of reconstructed)norm+=(v*orbital.peak)**2*a**3;
      assert.ok(Math.abs(Math.sqrt(norm)-1)<=orbital.l2_error+1e-6);
    }
  }
  assert.equal(offset,buf.byteLength);
  const li=archive.spectra.Li32;
  const signed=volume(li.grid,li.frames.at(-1).orbitals[1]);
  assert.ok(signed.some(v=>v<-.02)&&signed.some(v=>v>.02));
  assert.equal(li.final.alpha_orbitals[1].n_radial_nodes,1);
  assert.equal(archive.spectra.Li32shared.final.alpha_orbitals.length,1);
});

test('Lithium · control the budget on one operator before interpreting the revision',async()=>{
  const i=await ready('exclusion'),t=new Trial(i,{initial:{run:'Li24live'}});
  const point=()=>i.beat(t.state,t.params,'settling');
  const cutoff=point().seek;
  assert.equal(cutoff,132);
  t.seek(cutoff);
  const short=t.read();
  assert.equal(short.step,70);
  assert.ok(short.ratio>968&&short.ratio<969);
  assert.match(point().lead,/968/);
  t.seek(point().seek);
  const settled=t.read();
  assert.equal(settled.step,161);
  assert.equal(point().seek,cutoff);
  assert.ok(settled.ratio<.18&&settled.ratio>.17);
  assert.ok(Math.abs(short.energy-settled.energy)<2e-6&&Math.abs(short.radius-settled.radius)<3e-5);
  assert.equal(settled.budget,450);
  const prior=new Trial(i,{initial:{run:'Li24prior'},cursor:192}).read();
  assert.equal(prior.step,70);
  assert.ok(prior.ratio>935&&prior.ratio<936);
  assert.equal(prior.budget,70);
  assert.notEqual(prior.energy,short.energy);
  assert.notEqual(archive.historical.receipt.driver_sha256,archive.receipts[1].driver_sha256);
  assert.equal(archive.historical.receipt.module_sha256,archive.receipts[1].module_sha256);
  for(const name of ['Li','He']){
    const fixed=archive.spectra[name+'24'],adaptive=archive.spectra[name+'24live'];
    assert.equal(fixed.budget,adaptive.budget);
    assert.equal(archive.smooth[name].res_living,adaptive.final.res);
    assert.equal(archive.smooth[name].res_frozen,fixed.final.res);
    assert.equal(archive.smooth[name].dE_living_minus_frozen_Ha,adaptive.final.E_tot-fixed.final.E_tot);
    for(const a of [fixed,adaptive]){
      assert.equal(a.final.iters,a.frames.at(-1).iteration+1);
      assert.ok(a.final.res<1e-6);
    }
  }
  for(const a of [archive.spectra.Li24,archive.spectra.Li24live])assert.ok(a.final.fd_grad_rel_err<5e-8);
});

test('An independent spectral Poisson calculation matches the control. A shorter broken path fails Gauss balance',async()=>{
  const ins=await ready('flux');
  for(const row of archive.flux.rows){
    const {energy}=thomson(row);
    assert.ok(Math.abs(energy-row.U_frozen_thomson)<1e-10);
    const base=trace(row,0,false);
    assert.equal(base.mismatch,0);
    assert.ok(Math.abs(base.cost-row.U_fil_living)<1e-12);
    assert.ok(Math.abs(base.ceiling-row.U_bag_ceiling)<1e-12);
    for(const x of [-.8,0,.35,.75]){
      const valid=trace(row,x,false);
      assert.ok(valid.dist>=base.dist&&valid.mismatch===0);
      assert.ok(valid.cost<=valid.ceiling+1e-12);
      const invalid=trace(row,x,true);
      assert.ok(invalid.mismatch===1&&invalid.cost<valid.cost);
    }
  }
  const t=new Trial(ins);
  assert.ok(t.read().cost>t.read().control);
  t.seek(ins.end);
  assert.ok(t.read().cost<t.read().control);
  t.apply({id:'break'});
  assert.deepEqual([t.read().mismatch,t.read().cost,t.read().ceiling],[1,null,null]);
});
