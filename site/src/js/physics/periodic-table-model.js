// Pure functions shared by the chapter and its offline checks.
export const models = {
  living: ['Adaptive', 'Electrons interact and the dielectric couplings can adjust. The calculation starts without a supplied filling order.'],
  frozen: ['Screened', 'Electrons still interact. The dielectric background stays fixed. Compare this curve with Adaptive to isolate the effect of that change.'],
  unscreened: ['Exclusion alone', 'Each electron needs its own state, but the electrons ignore one another. Can you spot the fall after 28 instead of 18?'],
  shared: ['Shared state', 'Independent particles can all occupy the lowest state. The cost climbs as the nucleus gains charge.'],
};
export const controls = ['shared', 'unscreened'];
export const isDirect = row => row.kind === 'direct';
export function errorSummary(rows) {
  const sample = rows.filter(isDirect);
  const mae = key => sample.reduce((sum,row)=>sum + Math.abs(row[key]-row.nist),0)/sample.length;
  return {count:sample.length, living:mae('living'), frozen:mae('frozen')};
}

// One-based coordinates in the familiar long table. Separate rows show
// the complete La–Lu and Ac–Lr series without deciding group 3 membership.
export function location(z) {
  if (z <= 2) return [1, z === 1 ? 1 : 18];
  if (z <= 18) {
    const column = (z-3)%8+1;
    return [z<=10 ? 2 : 3, column > 2 ? column+10 : column];
  }
  if (z <= 54) return [z<=36 ? 4 : 5, (z-19)%18+1];
  const n = (z-55)%32+1;
  const row = z<=86 ? 6 : 7;
  if (n>=3 && n<=17) return [row+2,n];
  return [row,n<=2 ? n : n-14];
}
export function findElement(elements, query) {
  const text = query.trim().toLowerCase();
  const key = ({aluminum:'aluminium',cesium:'caesium'})[text] || text;
  return elements.find(r=>[String(r.z), r.symbol.toLowerCase(), r.name.toLowerCase()].includes(key));
}

export function yScale(model, rows) {
  // Large controls span several powers of ten. The two screened models always
  // share a linear axis. Allow space for the NIST markers on both scales.
  if (controls.includes(model)) {
    const high = Math.ceil(Math.log10(Math.max(...rows.map(r=>r[model]),25)));
    const ticks = Array.from({length:high+1},(_,i)=>10**i);
    return {ticks, fraction:v=>Math.log10(v)/high, log:true};
  }
  return {ticks:[0,5,10,15,20,25], fraction:v=>v/25, log:false};
}

export function electronCount(profile, frame) {
  return profile.weight.reduce((sum,w,i)=>sum+w*frame.radial[i],0);
}

// Three-dimensional spherical average from the recorded radial distribution.
// Interpolate only between neighbouring quadrature radii. Pixels outside the
// recorded domain have no value, including the point at the exact centre.
export function volumeSamples(radius, frame) {
  return frame.radial.map((q,i)=>q/(4*Math.PI*radius[i]**2));
}
export function interpolate(radius, samples, r) {
  if (r < radius[0] || r > radius.at(-1)) return null;
  let i = 0, j = radius.length-1;
  while (j-i>1) {
    const mid = (i+j)>>1;
    if (radius[mid] < r) i=mid;
    else j=mid;
  }
  return samples[i]+(samples[j]-samples[i])*(r-radius[i])/(radius[j]-radius[i]);
}

// A discovery frame contains only atoms through the selected neutral atom.
// Reserve a small stretch of axis ahead so the first steps are easy to compare.
const windows=[
  [1,2,3,4,5],
  [1,3,5,7,9,11],
  [1,4,8,12,16,20],
  [1,6,12,18,24,30,36],
  [1,20,40,60,80,100,118]
];
export function chartFrame(rows,key,z,limit=0) {
  const visible=rows.slice(0,limit || z);
  const ticks=windows.find(t=>t.at(-1)>=visible.length);
  const extent=ticks.at(-1);
  const fraction=n=>(n-1)/(extent-1);
  const pick=f=>Math.min(visible.length,Math.max(1,1+Math.round(f*(extent-1))));
  const change=z===1 ? null : visible[z-1][key]-visible[z-2][key];
  return {visible,ticks,extent,fraction,pick,change};
}

// Playback pauses longer where the learner is asked to predict the next result.
// These are presentation times, independent of the solver's own iterations.
export function dwell(z) {
  if (z===1) return 420;
  if (z<=3) return 1700;
  if ([10,11,18,19].includes(z)) return 1250;
  return z<20 ? 530 : z<37 ? 290 : 145;
}
