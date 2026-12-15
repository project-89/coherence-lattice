// Read-only index into the paired time-step sweep. No lookup is used during
// launch or integration. The finer trajectory is clocked independently.
import {cap} from '../matter/physics.js';

const names={exchange:'Exchange',return:'Return',timeout:'Unresolved',boundary:'Off grid'};
export const outcomeName=exit=>names[exit];

export function makeArchive({axes,detector,slices,codebook}) {
  const {incident,vibration,phase}=axes;
  function entry(atom,i,v,j) {
    const row=slices[atom][v][j];
    const steps=row.steps[i], fineSteps=2*steps+row.delta[i];
    return {incident:incident[i],isotope:atom,vibration:vibration[v],phase:phase[j],
      ...codebook[row.codes[i]],time:steps*detector.step_fs,fineTime:fineSteps*detector.fineStep_fs};
  }
  // No phase axis exists at zero vibrational energy. The overview shows one
  // row for each vibration with a 0° launch, including the unique quiet row.
  const slice=p=>p.vibration===0 ? 0 : cap(Math.round(p.vibration*2),1,vibration.length-1);
  const count=v=>v ? phase.length : vibration.length;
  const cell=(atom,i,v,j)=>v ? entry(atom,i,v,j) : entry(atom,i,j,0);
  // Events store a position on the full logical map, even when the user taps
  // the magnifier. Replaying them never depends on CSS dimensions or zoom.
  function pick(p,{x,y}) {
    const v=slice(p);
    return cell(p.isotope,Math.round(x*(incident.length-1)),v,Math.round((1-y)*(count(v)-1)));
  }
  function plane(p) {
    const v=slice(p), rows=count(v), cols=incident.length;
    const counts={return:0,exchange:0,timeout:0,boundary:0};
    const grid=Array.from({length:rows},(_,j)=>incident.map((_,i)=>{
      const sample=cell(p.isotope,i,v,j);
      counts[sample.exit]++;
      return sample;
    }));
    const point=(i,j)=>({x:i/(cols-1),y:1-j/(rows-1)});
    function locate(q) {
      const i=Math.round((q.incident-incident[0])*2);
      const j=v ? Math.round(q.phase/15)%rows : Math.round(q.vibration*2);
      const shot=grid[j][i];
      const exact=q.incident===shot.incident && q.vibration===shot.vibration &&
        (!q.vibration || q.phase%360===shot.phase);
      return {i,j,shot,exact};
    }
    return {atom:p.isotope,vibration:vibration[v],rows,cols,counts,grid,point,locate};
  }
  return {slice,pick,plane};
}

export function prepareSelection(s,p,view) {
  if(view!=='outcomes'||s.probe?.kind!=='outcomes') return null;
  const {incident,isotope,vibration,phase}=s.probe;
  return {incident,isotope,vibration,phase};
}

export function describeShot(q) {
  const {incident,isotope,vibration,phase,exit,time,crossings,fineCrossings,fineTime,fineExit}=q;
  const launch='Archive · '+isotope+' + H₂ at '+incident+' kcal/mol, '+vibration+
    ' kcal/mol vibration'+(vibration?', '+phase+'° launch phase. ':' · phase inactive. ');
  const reading=(kind,t,digits,n)=>outcomeName(kind)+' at '+t.toFixed(digits)+' fs, '+
    n+(n===1?' distance crossing':' distance crossings');
  return launch+reading(exit,time,2,crossings)+' with the 0.01 fs step. '+
    reading(fineExit,fineTime,3,fineCrossings)+' with the 0.005 fs step. The current shot is unchanged.';
}
