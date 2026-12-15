// Adaptive real ray in a moving, non-orthogonal basis. The isolated H₂
// initialization and exit detector are the same as in Three electrons.
// The nine-state direct diagonalization, if enabled, is a read-only audit.
import {matrixBuilder} from '../molecule/electronic.js';
import {DT,SUBSTEPS,TICKS,finishStep,kinetic,launchState,makeModel,outside,potential,propose} from '../molecule/motion.js';
import {planeSolver,tolerance} from './plane.js';

// A doubly occupied A+B orbital and a spin-up C orbital in the determinant
// order AB,A..C / AC,A..C / BC,A..C. Normalization is in the current metric.
const seed=[0,0,0,.5,.5,0,.5,.5,0];

export function compassModel(data){
  const build=matrixBuilder(data.terms),settle=planeSolver(9);
  function solveAt(x,p,prior){
    const table=build(x);
    if(!table)return null;
    const orbit=settle(table,prior&&!p.cold?prior.c:seed,prior?.k??p.gain,p);
    if(!orbit)return null;
    const f=table.state(orbit.c,orbit.mu);
    if(!(Math.abs(f.count-3)<1e-8))return null;
    return {orbit,f};
  }
  return {...makeModel(data),solveAt};
}

function observe(model,s,p){
  const o=s.orbit;
  s.checks++;
  s.peakBound=Math.max(s.peakBound,o.bound);
  s.peakEnergy=Math.max(s.peakEnergy,o.energy);
  if(o.bound>tolerance[p.grade])s.outside++;
  if(!p.audit)return;
  const exact=model.solve(s.x);
  if(!exact)throw Error('The independent comparison could not resolve this geometry.');
  s.error=Math.max(...s.f.force.map((v,i)=>Math.abs(v-exact.force[i])));
  s.peakError=Math.max(s.peakError,s.error);
  s.energyError=Math.abs(s.f.energy-exact.energy);
  s.peakLoss=Math.max(s.peakLoss,s.energyError);
  if(s.error>tolerance[p.grade])s.misses++;
  if(s.error>o.bound+1e-11||s.energyError>o.energy+1e-11)s.violations++;
}

function record(s){
  s.history.push({time:s.time,x:[...s.x],work:s.work,corrections:s.orbit.steps,
    bound:s.orbit.bound,error:s.error,defect:s.orbit.defect,gain:s.orbit.k});
}

export function start(model,p) {
  let prepared;
  // A pure launch from the isolated dimer, with no added vibration. Avoid
  // even incidental use of the reference H₃ ground state during preparation.
  const s=launchState({...model,solve(x){
    prepared=model.solveAt(x,p,null);
    if(!prepared)throw Error('The initial overlap could not be factored.');
    return prepared.f;
  }},{...p,vibration:0,phase:0});
  Object.assign(s,{orbit:prepared.orbit,work:prepared.orbit.steps,checks:0,outside:0,
    error:null,energyError:null,peakError:null,peakLoss:null,violations:0,misses:0,
    peakBound:0,peakEnergy:0,clearNext:false,erased:0,reading:null,plane:null,refused:null});
  if(s.orbit.reason){s.exit=s.orbit.reason;s.refused=s.orbit;}
  else observe(model,s,p);
  record(s);
  return s;
}

export function advance(model,s,p,dt){
  if(s.exit)return;
  const next=propose(model,s,dt);
  const boundary=outside(next.x);
  let reason=boundary,result;
  if(!boundary){
    const prior=s.clearNext?{k:s.orbit.k,c:seed}:s.orbit;
    if(s.clearNext)s.erased++;
    s.clearNext=false;
    result=model.solveAt(next.x,p,prior);
    s.solves++;
    s.work+=result?.orbit.steps||0;
    reason=result?result.orbit.reason:'solve';
  }
  if(reason){
    s.exit=reason;
    s.tried={x:next.x,time:s.time+dt};
    s.refused=result?.orbit??null;
    return;
  }
  s.orbit=result.orbit;
  finishStep(model,s,dt,next,result.f);
  observe(model,s,p);
}

export function tick(model,s,p){
  if(s.exit)return;
  const refine=p.fine?2:1;
  for(let j=0;j<SUBSTEPS*refine&&!s.exit;j++)advance(model,s,p,DT/refine);
  if(++s.tick===TICKS&&!s.exit)s.exit='timeout';
  record(s);
}

export function readings(s,p){
  const o=s.orbit,a=p.audit&&s.checks>0;
  const sample=s.reading==null?null:s.history[s.reading];
  return {time:s.time,exchange:s.exit==='exchange'?1:s.exit==='return'?0:null,
    angle:s.angle,binding:s.binding,work:s.work,steps:o.steps,checks:s.checks,
    held:s.exit&&s.partner==null?1:0,erased:s.erased,defect:o.defect,gain:o.k,
    weight:s.probe==null?null:o.y[s.probe]**2,choice:s.probe==null?null:s.probe+1,
    bound:s.checks?o.bound:null,peakBound:s.checks?s.peakBound:null,energy:s.checks?o.energy:null,
    peakEnergy:s.checks?s.peakEnergy:null,error:s.error,peakError:s.peakError,
    gapCheck:s.refused?Number(s.refused.gap):s.exit&&s.partner==null?null:1,sampled:sample?.time??null,
    misses:a?s.misses:null,violations:a?s.violations:null,outside:s.outside,
    energyError:s.energyError,peakLoss:s.peakLoss,drift:s.drift,
    A:s.f.r[0],B:s.f.r[1],C:s.f.r[2],kinetic:kinetic(s),potential:potential(s),
    spin:s.f.spin,electrons:s.f.count};
}
