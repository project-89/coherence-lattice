// Two prepared exposures. The input array is used at writing and scoring
// only. All free hands start the read in the same vertical direction.
export const N=15, COUNT=N*N;
const images={
  tree:[
    '...............',
    '......###......',
    '....#######....',
    '...#########...',
    '..###########..',
    '...#########...',
    '..###########..',
    '.#############.',
    '..###########..',
    '....#.###.#....',
    '......###......',
    '......###......',
    '......###......',
    '.....#####.....',
    '...............'
  ],
  boat:[
    '...............',
    '.......#.......',
    '......##.......',
    '.....###.#.....',
    '....####.##....',
    '...#####.###...',
    '..######.####..',
    '.#######.#####.',
    '.......#.......',
    '.......#.......',
    '.#############.',
    '..###########..',
    '...#########...',
    '...............',
    '...............'
  ]
};
export function picture(name) {
  return Int8Array.from(images[name].join(''),s=>s==='#'?1:-1);
}

// These sites and signs are identical across the two histories.
export const anchors=new Int8Array(COUNT);
for(const [x,y] of [[7,3],[6,6],[7,7],[7,11]]) anchors[x+N*y]=1;
for(const [x,y] of [[2,2],[12,2],[1,12],[13,12]]) anchors[x+N*y]=-1;
export const STEPS=160;
const RATE=.24, DT=.1, GAIN=6;
function response(k) {
  const x=.25*k*k;
  return .5*k*(1+x*(1/2+x*(1/12+x*(1/144+x*(1/2880+x/86400)))))/
    (1+x*(1+x*(1/4+x*(1/36+x*(1/576+x/14400)))));
}
const cost=response(1);
function update(k,c) {
  return k+DT*RATE*(response(k)*c-cost*k);
}

// The prepared hands remain clamped during exposure. Every unlike pair
// follows the same scalar trajectory, and like pairs stay exactly at one.
export function write(input, steps=300, fixed=false) {
  const matrix=new Float64Array(COUNT*COUNT);
  let cross=1;
  if(!fixed) for(let s=0;s<steps;s++) cross=update(cross,-1);
  for(let i=0;i<COUNT;i++) for(let j=0;j<i;j++) {
    matrix[i*COUNT+j]=matrix[j*COUNT+i]=input[i]===input[j]?1:cross;
  }
  return matrix;
}

// Reset all phases. Readout takes a link matrix and a cue only. Never
// accept a picture, membership labels or a target array in the dynamics.
export function recall(matrix,cue=anchors,adaptive=true) {
  const k=matrix.slice();
  const z=new Float64Array(COUNT);
  const x=z.slice(), y=z.slice(), force=z.slice();
  for(let i=0;i<COUNT;i++) z[i]=cue[i]===0?Math.PI/2:cue[i]>0?0:Math.PI;
  const frames=[z.slice()];
  for(let t=0;t<STEPS;t++){
    force.fill(0);
    for(let i=0;i<COUNT;i++){
      x[i]=Math.cos(z[i]); y[i]=Math.sin(z[i]);
    }
    for(let i=0;i<COUNT;i++) for(let j=0;j<i;j++) {
      const p=i*COUNT+j;
      const pull=k[p]*(x[i]*y[j]-x[j]*y[i]);
      force[i]+=pull; force[j]-=pull;
      if(adaptive) k[p]=update(k[p],x[i]*x[j]+y[i]*y[j]);
    }
    for(let i=0;i<COUNT;i++) if(cue[i]===0) z[i]+=DT*GAIN*force[i]/(COUNT-1);
    frames.push(z.slice());
  }
  return frames;
}

// Object and background contribute equally. Always exclude the reserved
// anchor locations, even in the blank run, so comparisons use the same sites.
export function agreement(z,target){
  let fg=0,bg=0,nf=0,nb=0;
  for(let i=0;i<COUNT;i++){
    if(anchors[i]) continue;
    if(target[i]>0){fg+=Math.cos(z[i]);nf++;}
    else {bg+=Math.cos(z[i]);nb++;}
  }
  return (fg/nf-bg/nb)/2;
}
export function getCue(mode='same'){
  return anchors.map(a=>mode==='blank'?0:mode==='reverse'?-a:a);
}
