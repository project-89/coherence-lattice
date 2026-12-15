// Compare directions for a positive test charge or a test mass. Length unit
// = half the source separation. All constants and source magnitudes are one.
export const sources={like:[1,1],opposite:[1,-1],gravity:[-1,-1]};
export function field(x,y,kind) {
  let u=0,v=0;
  for(let i=0;i<2;++i){
    const dx=x-(2*i-1), r=Math.hypot(dx,y);
    if(!r)throw new RangeError('The idealised field is singular at a point source');
    const scale=sources[kind][i]/(r*r*r);
    u+=dx*scale; v+=y*scale;
  }
  return [u,v];
}
// Uniform arc-length streamlines. Step both backwards and forwards from a
// source according to its sign, then orient the final trace with the field.
// These are force directions, never trajectories of massive particles.
export function lines(kind) {
  const traces=[];
  for(let i=0;i<2;i++){
    if(kind==='opposite' && i===1)continue;
    const sign=sources[kind][i], count=kind==='opposite'?44:28;
    for(let j=0;j<count;j++){
      const a=(j+.5)*2*Math.PI/count;
      let x=2*i-1+.065*Math.cos(a),y=.065*Math.sin(a);
      const row=[];
      const step=.026*sign;
      for(let k=0;k<410;k++){
        row.push([x,y]);
        const [u,v]=field(x,y,kind),len=Math.hypot(u,v);
        if(len<1e-6)break;
        const [mx,my]=field(x+step*.5*u/len,y+step*.5*v/len,kind), mag=Math.hypot(mx,my);
        if(mag<1e-6)break;
        x+=step*mx/mag; y+=step*my/mag;
        if(Math.abs(x)>5 || Math.abs(y)>3 || Math.hypot(Math.abs(x)-1,y)<.055)break;
      }
      traces.push(sign<0?row.reverse():row);
    }
  }
  return traces;
}
// Phase coordinates change by a local additive offset at vertex B.
// Link angles transform by the offset at the destination minus the source.
export function loop(frame,flux) {
  const links=[20+frame,35-frame,-15,-40+flux];
  const turns=links.reduce((sum,increment)=>[...sum,sum.at(-1)+increment],[0]);
  const shift=turns.at(-1);
  return {links,turns,shift,brightness:(1+Math.cos(shift*Math.PI/180))/2};
}
// Electric charges in thirds and net lepton numbers. The valence account
// omits sea quarks, gluons and kinematics, which add no net electric charge.
const charge={u:2,d:-1,e:-3,n:0};
const lepton={u:0,d:0,e:1,n:-1};
export function decay(after) {
  const particles=after?['u','d','u','e','n']:['u','d','d'];
  return {particles,charge:particles.reduce((s,p)=>s+charge[p],0)/3,
    lepton:particles.reduce((s,p)=>s+lepton[p],0)};
}
export function spread([,a,b,c]) { return Math.max(a,b,c)-Math.min(a,b,c); }
