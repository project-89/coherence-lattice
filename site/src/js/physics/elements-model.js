import {location,findElement} from './periodic-table-model.js';

// Each view keeps the same numeric scale while searching, pinning or filtering.
// The value and the mark are deliberately separate. A missing value has no mark.
export const metrics={
  living:{label:'First ionisation',unit:'eV',bounds:[0,25],note:'How much energy frees one electron from a neutral atom? Explore the adaptive calculation.'},
  nist:{label:'NIST reference',unit:'eV',bounds:[0,25],note:'Direct and evaluated NIST entries. A hatched cell has no value in this snapshot.'},
  error:{label:'Model − NIST',unit:'eV',bounds:[-2.5,2.5],signed:true,note:'Adaptive minus NIST. Below zero means the model underestimates the cost.'},
  frozen:{label:'Fixed background',unit:'eV',bounds:[0,25],note:'Screened control. Electrons still interact, with the dielectric background held fixed.'},
  shift:{label:'Effect of adaptation',unit:'µeV',bounds:[-150,150],signed:true,note:'Adaptive minus fixed, in millionths of an electronvolt. A positive change need not improve accuracy.'},
  unscreened:{label:'Exclusion alone',unit:'eV',bounds:[10,10000],log:true,note:'Each electron needs a separate state. Mutual interactions are absent. The scale is logarithmic.'},
  shared:{label:'Shared state',unit:'eV',bounds:[10,1000000],log:true,note:'Independent particles can share the lowest state. The scale is logarithmic.'},
  f:{label:'Electrons in f states',unit:'electrons',bounds:[0,30],note:'Adaptive neutral atom. Projected f population summed across shells. Mixing can produce fractional counts.'}
};
export function value(row,key) {
  if(key==='error') return row.nist===null?null:row.living-row.nist;
  if(key==='shift') return 1e6*(row.living-row.frozen);
  if(key==='f') return row.occupations[3];
  return row[key];
}
export function compare(a,b,key) {
  const left=value(a,key),right=value(b,key);
  return {left,right,difference:left===null||right===null?null:left-right};
}
export function scale(number,key) {
  if(number===null) return null;
  const {bounds:[lo,hi],log}=metrics[key];
  return log?Math.log(number/lo)/Math.log(hi/lo):(number-lo)/(hi-lo);
}
export function format(n,precise=false,positive=false) {
  if(n===null) return 'No entry';
  if(n!==0 && Math.abs(n)<(precise?.0005:.005)) return (n<0?'−':positive?'+':'')+Math.abs(n).toExponential(1);
  const digits=precise?3:Math.abs(n)>1000?0:2;
  return (n<0?'−':positive&&n>0?'+':'')+Math.abs(n).toLocaleString('en-GB',{minimumFractionDigits:digits,maximumFractionDigits:digits});
}
export const filterNames={
  all:'All elements',density:'Saved clouds',direct:'Direct NIST',evaluated:'Evaluated NIST',absent:'Missing NIST',flagged:'Convergence flags',
  ...Object.fromEntries(Array.from({length:7},(_,i)=>['period'+(i+1),'Period '+(i+1)]))
};
export function period(row) {
  const n=location(row.z)[0];
  return n>7?n-2:n;
}
export function included(row,filter) {
  return filter==='all'||(filter==='density'&&row.density)||(filter==='flagged'&&!row.converged)||row.kind===filter||filter==='period'+period(row);
}
export function matches(rows,text) {
  const query=text.trim().toLowerCase();
  if(!query) return [];
  const exact=findElement(rows,query);
  const contains=r=>r.name.toLowerCase().includes(query)||r.symbol.toLowerCase().includes(query)||String(r.z).startsWith(query);
  return [exact,...rows.filter(r=>r!==exact&&contains(r))].filter(Boolean);
}
// Spatial keyboard navigation skips unoccupied positions and filtered atoms.
// The detached series occupy rows 8 and 9. Cards use physical row-major order.
export function neighbour(rows,selected,key,columns=0) {
  if(key==='Home') return rows[0];
  if(key==='End') return rows.at(-1);
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[key];
  if(!step) return selected;
  const vertical=key==='ArrowUp'||key==='ArrowDown';
  if(columns) return rows[rows.indexOf(selected)+step*(vertical?columns:1)]||selected;
  const [i,j]=location(selected.z);
  const candidates=rows.filter(r=>{
    const [a,b]=location(r.z);
    return vertical?j===b&&(a-i)*step>0:i===a&&(b-j)*step>0;
  });
  const coord=r=>location(r.z)[vertical?0:1];
  return candidates.sort((a,b)=>step*(coord(a)-coord(b)))[0]||selected;
}

export const challenges=[
  {question:'Which step has the steepest fall?',explain:'Compare the cost of freeing an electron just before and just after each step.',
    key:'living',pairs:[[18,19],[2,3],[10,11]],why:'The next electron begins a new shell. Look for another steep fall where the table wraps to a fresh row.'},
  {question:'Which atom does the model miss by most?',explain:'Judge the size of the difference from NIST. The sign does not matter for this test.',
    key:'error',atoms:[18,54,10],why:'The main peaks can be in the right places while the predicted heights are wrong.'},
  {question:'Where is the evidence missing?',explain:'Which comparison needs a NIST entry that this snapshot does not contain?',
    key:'nist',pairs:[[54,86],[86,118],[18,36]],why:'The model goes through 118. A blank reference leaves the difference unknown. Treating it as zero would invent a measurement.'}
];
export function challengeResult(challenge,rows) {
  const {pairs,atoms,key}=challenge;
  const options=(pairs||atoms.map(z=>[z])).map(numbers=>{
    const [a,b]=numbers.map(z=>rows[z-1]);
    const v=b?compare(a,b,key).difference:value(a,key);
    return {a,b,v,name:b?a.symbol+' → '+b.symbol:a.name};
  });
  const score=o=>key==='nist'?Number(o.v===null):key==='error'?Math.abs(o.v):o.v;
  return {options,winner:options.reduce((a,b)=>score(a)>score(b)?a:b)};
}

export function logLayers(profile,frame) {
  return frame.radial.map((q,i)=>q*profile.radius[i]);
}
export function radiusFraction(radius) {
  return (Math.log10(radius)+6)/8;
}
export function nearestRadius(profile,coordinate) {
  const difference=r=>Math.abs(radiusFraction(r)-coordinate);
  return profile.radius.reduce((nearest,r,i)=>difference(r)<difference(profile.radius[nearest])?i:nearest,0);
}
