// A small U(1) garden. This is an executable teaching model, independent of
// the research engines. All data in a garden can cross a structured clone.
export const TAU = 2 * Math.PI, N = 32;
const PI = Math.PI;
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const wrap = a => a - TAU * Math.floor((a + PI) / TAU);
const fill = f => Array.from({length:N}, (_, i) => f(i));
const bearing = fill(i => TAU*i/N);
const spinRate = fill(i => 0.36 + 0.13*Math.sin(bearing[i]*3));
const valid = (v, lo, hi) => Array.isArray(v) && v.length === N &&
  v.every(x => Number.isFinite(x) && lo <= x && x <= hi);

// The pulse adapter sets phase alone. Cross-lab contact never fabricates a lesson.
export function garden(seed, carry) {
  let key = seed >>> 0;
  const sample = () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296;
  const phase = ['pulse','garden'].includes(carry?.family) && valid(carry.profile,-1,1);
  const warm = phase && carry.family === 'garden' && carry.version === 1 &&
    ['ring','left','right'].every(k => valid(carry[k],0,4)) &&
    Number.isSafeInteger(carry.lessons) && carry.lessons >= 0;
  return {
    origin:warm ? 'garden' : phase ? 'pulse' : 'seed',
    theta:phase ? carry.profile.map(a=>a*PI) : fill(i=>wrap(bearing[i]+(sample()-.5)*1.36)),
    ring:warm ? carry.ring.slice() : fill(()=>.55+.52*sample()),
    left:warm ? carry.left.slice() : fill(()=>.8),
    right:warm ? carry.right.slice() : fill(()=>.8),
    lessons:warm ? carry.lessons : 0, flow:warm && Number.isFinite(carry.flow) ? clamp(carry.flow,-1,1) : 0
  };
}

export function contact(g, extra = {}) {
  return {family:'garden', version:1, profile:g.theta.map(a => a/PI),
    order:order(g), ring:g.ring.slice(), left:g.left.slice(), right:g.right.slice(),
    lessons:g.lessons, flow:g.flow, ...extra};
}

export function order(g) {
  let x=0, y=0;
  for (const a of g.theta) {x+=Math.cos(a); y+=Math.sin(a);}
  return clamp(Math.hypot(x,y)/N);
}

// I₁(k) / I₀(k) = k / (2 + k²/(4 + k²/(6 + ...))). Only k in [0,4].
export function besselRatio(k) {
  let y = 0;
  for (let j=32; j>0; j-=2) y = k*k/(j+y);
  return k ? y/k : 0;
}

// Scalar CLR, plus a disclosed supercritical source to let weak links return.
// Contact with an answer port lasts only for the feedback part of a lesson.
export function bond(k,c,dt) {
  return clamp(k + dt*1.4*(c*besselRatio(k)-k/4+.16*Math.max(0,c-.5)),0,4);
}

export function evolve(g, frozen=false, drive=null, teach=0, dt=.06, strength=1) {
  const {theta,ring,left,right} = g;
  const turns = new Array(N);
  for(let i=0;i<N;i++){
    const a=theta[i], j=(i+1)%N;
    turns[i] = ring[i] * Math.sin(theta[j]-a);
    if (!frozen) ring[i]=bond(ring[i],Math.cos(theta[j]-a),dt);
    if (teach && !frozen) {
      const c=teach*Math.cos(a);
      right[i]=bond(right[i], c,dt);
      left[i]=bond(left[i],-c,dt);
    }
  }
  for(let i=0;i<N;i++){
    const a=theta[i];
    const signal=drive === null ? 0 : 6*strength*Math.sin(bearing[i]+drive-a);
    // The last release pulls on the same ring, then its strength decays.
    const outflow = -g.flow*.6*Math.sin(a);
    theta[i]=wrap(a+dt*(spinRate[i]+signal+outflow+.34*(turns[i]-turns[(i+N-1)%N])));
  }
  g.flow*=Math.exp(-dt*.85);
  if(Math.abs(g.flow)<1e-10) g.flow=0;
}

export const flip = cue => cue === 'sr' ? 'rs' : 'sr';
export function inputs(cue, angle) {
  const a=PI*angle/180;
  const x=[1,0], y=[Math.cos(a),Math.sin(a)];
  return cue==='sr' ? [x,y] : [y,x];
}

// Coherence.Visit.motionTick from rest for two onsets, h = 1. The 21
// entry of the antisymmetric area is the signed turn applied to (1,0).
export function area(samples, a=.75, b=.25) {
  const fast=[0,0], slow=[0,0];
  let turn=0;
  for(const x of samples) {
    turn += (x[1]-fast[1])*(fast[0]-slow[0]) - (x[0]-fast[0])*(fast[1]-slow[1]);
    for(let i=0;i<2;i++) {
      fast[i]+=a*(x[i]-fast[i]);
      slow[i]+=b*(x[i]-slow[i]);
    }
  }
  return turn;
}

export function stimulus(p) {
  const seq=inputs(p.cue,p.angle);
  const mean = p.reader==='mean';
  const turn=mean ? 0 : area(seq);
  const onsets=seq.map(v=>mean ? 0 : Math.atan2(v[1],v[0])-p.angle*PI/360);
  // Fixed geometric transducer. At 90° the two order cues are orthogonal.
  return {turn, onsets, drive:PI*turn/2};
}

function encounter(g, p) {
  const signal=stimulus(p);
  for(const a of signal.onsets) for(let j=0;j<6;j++) evolve(g,p.frozen,a);
  for(let j=0;j<22;j++) evolve(g,p.frozen,signal.drive);
  return signal;
}

export function lesson(g,p,side) {
  const {drive}=encounter(g,p);
  for(let i=0;i<14;i++) evolve(g,p.frozen,drive,side);
  g.lessons++;
}

export function pressure(g) {
  let moment=0, mass=0;
  for(let i=0;i<N;i++){
    moment+=(g.right[i]-g.left[i])*Math.cos(g.theta[i]);
    mass+=g.left[i]+g.right[i];
  }
  return mass>0 ? moment/mass : 0;
}

// Observation uses matched forks. Neither fork can alter the parent's
// contacts, lesson total or geometry. A caller must explicitly release a motor.
export function observe(g,p) {
  const active=structuredClone(g), quiet=structuredClone(g);
  const {turn}=encounter(active,p);
  for(let j=0;j<34;j++) evolve(quiet,p.frozen);
  const score=pressure(active);
  return {score, quiet:pressure(quiet), theta:active.theta, turn, cue:p.cue,
    choice:g.lessons && Math.abs(score)>p.margin ? Math.sign(score) : 0};
}

export const nameOf = sign => sign===1 ? 'Right' : sign===-1 ? 'Left' : 'Hold';
export const nameCue = cue => cue==='sr' ? 'Sun then rain' : 'Rain then sun';
export const cueControl = {id:'cue',label:'Weather',value:'sr',
  options:[['sr','Sun then rain'],['rs','Rain then sun']],
  help:'Both showers end at the same neutral cue. Only the two earlier signals change order.'};
export const angleControl = {id:'angle',label:'Signal angle',min:0,max:90,step:5,value:90,unit:'°',
  help:'At 90° sun and rain are perpendicular. At 0° the two signals are identical.'};
export const readerControl = {id:'reader',label:'Read the pair',value:'turn',
  options:[['turn','Signed turn'],['mean','Average control']],
  help:'The average collapses the pair to the same middle direction in either order.'};
export const marginControl = {id:'margin',label:'Minimum pull',value:.1,min:0,max:.55,step:.01,advanced:true,
  help:'The gate holds when the absolute pull is at or below this margin, or before a first lesson.'};
export const frozenControl = {id:'frozen',label:'Freeze links',value:false,advanced:true,
  help:'Static baseline. Existing links stay in place and every new change to their strength stops.'};
export const carryNote = 'A carried pulse sets the 32 initial phases in half turns. A garden also restores the ring and both sets of gate links, the lesson count and any decaying flow.';
export const proof = (module,decl,note) => ({repo:'foundation',decl:'Foundation.Rung0.'+decl,
  file:'Foundation/Rung0_Substrate/'+module+'.lean',rev:'b107e4a45491b6edac783beb133bed789a19843d',note});
export const coreProof = (file,decl,note) => ({repo:'coherence-core',decl,file,
  rev:'aa1e6c9ffe469645c1b99bc2c5fccf555c99aa0b',note});
export const signedTurn = coreProof('lean/Motion.lean','Coherence.Visit.opposite_order',
  'Swapping the first two arrivals from rest negates the area operator for fixed trace rates and step.');
export const clrProof = proof('CLR','clrDrift_eq_neg_grad_vonMisesPotential',
  'At fixed alignment the scalar CLR drift descends the von Mises potential. The extra source, discrete steps and garden decisions are outside this result.');
export const source = {label:'Study summaries and source hashes',url:'/data/genesis/mind.json'};
