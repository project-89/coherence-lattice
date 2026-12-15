// Dimensionless clocks viewed from a common rotating frame.
// The two poles are a temporary external cue. The neighbour graph is fixed.
const WIDTH = 10;
const sqrt3 = Math.sqrt(3);
export const DT = 0.10;
export const RELEASE = 18;
export const END = 74;

function sheet() {
  const sites=[], edges=[], index=new Map();
  for(let r=-12;r<=12;r++) for(let q=-16;q<=16;q++){
    const x=q+0.5*r+0.25, y=r*sqrt3/2;
    if(x*x+y*y>WIDTH**2) continue;
    const i=sites.length;
    sites.push({x,y}); index.set(q+','+r,i);
    for(const [a,b] of [[-1,0],[0,-1],[1,-1]]) {
      const j=index.get((q+a)+','+(r+b));
      if(j!==undefined) edges.push([i,j]);
    }
  }
  return {sites,edges};
}
export const {sites,edges}=sheet();

export function tissue({adaptive=true, feedback=true, angle=0}={}) {
  const z=new Float64Array(sites.length);
  const k=new Float64Array(edges.length).fill(1);
  const cue=new Int8Array(sites.length);
  const a=angle*Math.PI/180;
  const axis=sites.map(({x,y})=>x*Math.cos(a)+y*Math.sin(a));
  for(let i=0;i<z.length;i++) {
    z[i]=Math.PI/2+0.00002*Math.sin(1345.5*(i+1));
    cue[i]=Math.abs(axis[i])>7.7 ? Math.sign(axis[i]) : 0;
  }
  return {adaptive,feedback,angle,z,k,cue,axis,t:0,rate:z.slice(),patch:null};
}

// I₁ / I₀ on [0,1], keeping terms through (k/2)^10 in each series.
function response(k){
  const x=0.25*k*k;
  return 0.5*k*(1+x*(1/2+x*(1/12+x*(1/144+x*(1/2880+x/86400)))))/
    (1+x*(1+x*(1/4+x*(1/36+x*(1/576+x/14400)))));
}
const cost=response(1);

export function step(f,dt=DT) {
  const {z,k,cue,rate}=f;
  for(let i=0;i<z.length;i++) {
    const drive=f.t<RELEASE-1e-6 ? 1.65*cue[i]*Math.sin(z[i]) : 0;
    rate[i]=drive-(f.feedback ? .16 : 0)*Math.sin(2*z[i]);
  }
  for(let e=0;e<edges.length;e++){
    const [i,j]=edges[e];
    const d=z[j]-z[i];
    const pull=.36*k[e]*Math.sin(d);
    rate[i]+=pull; rate[j]-=pull;
    if(f.adaptive) k[e]+=dt*.39*(response(k[e])*Math.cos(d)-cost*k[e]);
  }
  for(let i=0;i<z.length;i++) z[i]+=dt*rate[i];
  f.t+=dt;
}

export function disturb(f, x, y, radius=2.7) {
  const before=f.z.slice(), affected=[];
  sites.forEach((p,i)=>{
    if((p.x-x)**2+(p.y-y)**2<=radius**2) {
      affected.push(i);
      f.z[i]+=Math.PI*.85;
    }
  });
  f.patch={x,y,radius,before,affected};
}

export function measure(f) {
  let left=0,right=0,l=0,r=0, seam=0,n=0;
  for(let i=0;i<f.z.length;i++){
    if(f.axis[i]<0){left+=Math.cos(f.z[i]); l++;}
    else {right+=Math.cos(f.z[i]); r++;}
  }
  for(let e=0;e<edges.length;e++) {
    const [i,j]=edges[e];
    if((f.axis[i]<0)!==(f.axis[j]<0)) {seam+=f.k[e];n++;}
  }
  const patch=f.patch;
  const restored=patch?.affected.filter(i=>Math.cos(f.z[i]-patch.before[i])>Math.cos(Math.PI/8)).length;
  return {contrast:Math.abs(left/l-right/r)/2, seam:seam/n,
    restored, changed:patch?.affected.length};
}

// Store actual integrated frames so that scrubbing never changes the answer.
export const SHOCK_TICK=350;
export const LAST_TICK=Math.round(END/DT);
export const sizes=[0,1.5,2.7,4.5];
export function history({angle=0,feedback=true,adaptive=true,radius=2.7}) {
  const f=tissue({angle,feedback,adaptive});
  const frames=[];
  for(let i=0;i<=LAST_TICK;i++){
    if(i===SHOCK_TICK && radius>0) disturb(f,-4,0,radius);
    frames.push({z:f.z.slice(),k:Float32Array.from(f.k),...measure(f)});
    if(i!==LAST_TICK) step(f);
  }
  return {frames,cue:f.cue,axis:f.axis};
}
