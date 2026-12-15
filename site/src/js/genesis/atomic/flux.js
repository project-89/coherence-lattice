import {pixels} from '../gl.js';
import {tables,atomProof,archived,archive} from './fields.js';

const solutions=new Map();
const tau=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// An independent Dirichlet sine transform. We only need the z = midpoint
// plane. Sum over kz analytically in the sense of a direct finite sum.
// phi is the electrical potential times a/(4*pi), so differences are fluxes.
export function thomson(row) {
  const n=row.N, mid=n>>1, start=mid-Math.floor(row.n_edges/2), stop=start+row.n_edges;
  if(solutions.has(n))return solutions.get(n);
  const sine=Array.from({length:n},(_,k)=>Float64Array.from({length:n},
    (_,i)=>Math.sqrt(2/(n+1))*Math.sin((k+1)*(i+1)*Math.PI/(n+1))));
  const eig=sine.map((_,k)=>4*Math.sin(.5*(k+1)*Math.PI/(n+1))**2);
  const V=new Float64Array(n*n), temp=new Float64Array(n*n);
  for(let u=0;u<n;u++)for(let v=0;v<n;v++){
    let m=0;
    for(let w=0;w<n;w++) m+=sine[w][mid]**2/(eig[u]+eig[v]+eig[w]);
    const coeff=m*(sine[u][start]-sine[u][stop])*sine[v][mid];
    for(let i=0;i<n;i++)temp[i+v*n]+=coeff*sine[u][i];
  }
  for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let v=0;v<n;v++)V[x+n*y]+=temp[x+n*v]*sine[v][y];
  const energy=tau/row.a*(V[start+n*mid]-V[stop+n*mid]);
  const r={V,mid,n,start,stop,energy};
  solutions.set(n,r);
  return r;
}

// Only simple paths, one unit of flux on each edge. Every used edge has the
// same strain as in the archived straight run. Bending adds two vertical legs.
// Omitting one edge is the negative control. Check divergence independently.
export function trace(row,deflection,broken) {
  const {mid,n,start,stop,energy}=thomson(row);
  const h=Math.round(deflection*row.n_edges*.5);
  const path=[[start,mid]];
  for(let k=1;k<=Math.abs(h);k++)path.push([start,mid+k*Math.sign(h)]);
  for(let k=start+1;k<=stop;k++)path.push([k,mid+h]);
  for(let k=Math.abs(h)-1;k>=0;k--)path.push([stop,mid+k*Math.sign(h)]);
  const ports=new Int8Array(n*n);
  const edges=[];
  const add=([x,y],v)=>{ports[x+n*y]+=v;};
  add(path[0],-1);add(path.at(-1),1);
  for(let j=1;j<path.length;j++) {
    if(broken&&j===Math.floor(path.length/2))continue;
    add(path[j-1],1);add(path[j],-1);edges.push([path[j-1],path[j]]);
  }
  const mismatch=ports.reduce((m,x)=>Math.max(Math.abs(x),m),0);
  const dist=edges.length*row.a;
  return {edges,mismatch,dist,control:energy,
    ceiling:dist*archive.flux.u_star*archive.bag*row.a**2,
    cost:edges.length*row.U_fil_living/row.n_edges};
}
const trial=(s,p)=>{
  const i=p.grid==='auto'?Math.min(4,Math.floor(s.t/50)):['12','16','24','32','48'].indexOf(p.grid);
  const row=archive.flux.rows[i];
  return {i,row,...trace(row,s.bend??p.bend,p.broken!==s.invert)};
};
const gold='#fbc271', aqua='#65d5ff';

function renderer(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  function line(x,y,X,Y,ink,w=1) {
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
  }
  function dot(x,y,r,ink){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=ink;c.fill();
  }
  function label(x,y,t,ink,limit) {
    c.fillStyle=ink;c.fillText(t,x,y,limit);
  }
  let units=1;
  return {
    pick(x,y,{height}) {
      return {x,y:clamp(.5+(y-.5)*height/units,0,1)};
    },
    draw(s,p,info){
      const {width:w,height:h,view}=info;
      const {row,i,edges,control,ceiling,cost,mismatch}=trial(s,p);
      const {V,n,start,stop,mid}=thomson(row);
      const ratio=pixels(canvas,info);
      c.setTransform(ratio,0,0,ratio,0,0);
      const span=Math.min(w*.59,h*1.05);
      const dx=span/row.n_edges;
      const u=x=>(x-(start+stop)/2)*dx+w/2,v=y=>(y-mid)*dx+h/2;
      units=span;
      const bg=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.68);
      bg.addColorStop(0,'#0a1d30');bg.addColorStop(1,'#020812');
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      if(view==='cost'){
        const group=Array.from(archive.flux.rows,r=>trace(r,s.bend??p.bend,false));
        const top=Math.max(13,...group.map(r=>r.cost))*1.08;
        const margin=clamp(w*.15,36,170);
        const X=j=>margin+(w-2*margin)*j/4, Y=a=>h-40-(h-100)*a/top;
        c.font='12px "Inter Variable",sans-serif';c.textAlign='center';
        for(const [j,m] of group.entries()){
          line(X(j),48,X(j),h-32,i===j?'#eefdfc88':'#63849442');
          label(X(j),h-13,archive.flux.rows[j].N+'³',i===j?'#fff':'#889bb2',60);
          for(const [k,ink] of [['control',aqua],['cost',gold]]){
            if(j)line(X(j-1),Y(group[j-1][k]),X(j),Y(m[k]),ink,1.8);
            dot(X(j),Y(m[k]),i===j?6:3,ink);
            const offset=(m[k]>(k==='cost'?m.control:m.cost))?-13:20;
            label(X(j),Y(m[k])+offset,m[k].toFixed(2),ink,53);
          }
        }
        label(w/2,22,'Amber  ·  intact path            Blue  ·  fixed minimum','#e8e7df',w-16);
        return;
      }
      c.save();c.beginPath();c.rect(0,32,w,h-70);c.clip();
      for(let x=0;x<n;x++)for(let y=0;y<n;y++){
        const ax=u(x),ay=v(y);
        if(ax<-dx||ax>w+dx||ay<32-dx||ay>h-36+dx)continue;
        dot(ax,ay,1.05,'#729eb356');
        if(view==='path')continue;
        for(const [di,dj] of [[1,0],[0,1]]){
          if(x+di>=n||y+dj>=n)continue;
          const f=V[x+y*n]-V[x+di+(y+dj)*n];
          const t=Math.abs(f), weight=Math.min(1,Math.pow(t,.36)*4);
          const phase=(s.t*.032+((di*x+dj*y)*.95)+10*(x+y))%1;
          const z=f>0?phase:1-phase;
          c.globalAlpha=.08+.42*weight;
          line(ax,ay,ax+dx*di,ay+dx*dj,aqua,.7+2*weight);
          c.globalAlpha=weight;
          dot(ax+z*dx*di,ay+z*dx*dj,.55+1.25*weight,aqua);
          c.globalAlpha=1;
        }
      }
      if(view!=='fixed'){
        c.save();
        c.shadowColor='#f2974c';c.shadowBlur=12*ratio;
        for(const [[x,y],[xx,yy]] of edges){
          const t=(s.t/16)%1;
          line(u(x),v(y),u(xx),v(yy),'#efa655',Math.min(6,dx*.12));
          line(u(x),v(y),u(xx),v(yy),'#ffeabe',1.25);
          dot(u(x*(1-t)+xx*t),v(y*(1-t)+yy*t),2.45,'#fff9ba');
        }
        c.restore();
      }
      for(const [x,ink,sign] of [[start,gold,'+'],[stop,aqua,'−']]){
        const r=clamp(span*.045,10,19);
        const aura=c.createRadialGradient(u(x),v(mid),0,u(x),v(mid),5*r);
        aura.addColorStop(0,ink+'b5');aura.addColorStop(1,ink+'00');
        dot(u(x),v(mid),r*5,aura);
        dot(u(x),v(mid),r,ink);
        c.fillStyle='#051422';c.font=`500 ${r*1.47}px sans-serif`;c.textAlign='center';
        c.fillText(sign,u(x),v(mid)+r*.5);
      }
      c.restore();
      c.textAlign='center';c.font='12px "Inter Variable",sans-serif';
      label(w/2,21,n+'³ grid    ·    '+row.a.toFixed(3)+' spacing    ·    '+(mismatch?'Broken flux':'Charge balanced'),mismatch?'#ff926e':'#b1c8d9',w-24);
      label(w/2,h-12,view==='fixed'?'Blue · flow on this plane of the fixed grid':mismatch?'The gap creates two extra ends.':view==='path'?'Amber · cost '+cost.toFixed(3)+'    bound '+ceiling.toFixed(3):'Path '+cost.toFixed(3)+'      /      Fixed minimum '+control.toFixed(3),'#c9deec',w-12);
    }
  };
}

export const flux={
  id:'flux',title:'A thread of flux',kind:'hybrid',rate:18,end:249,renderer,prepare:tables,
  question:'Can a field take a shortcut?',
  lead:'A single file of links can carry the whole flow. Watch what happens to its cost as the grid gets finer.',
  views:[['overlay','Two fields'],['cost','Refinement'],['path','One filament'],['fixed','Fixed control']],
  controls:[
    {id:'grid',label:'Grid',value:'auto',options:[['auto','Refine in steps'],...['12','16','24','32','48'].map(n=>[n,n+'³'])],help:'Five source grids have nearly the same physical separation. Their lattice spacing shrinks.'},
    {id:'bend',label:'Detour',min:-.75,max:.75,step:.05,value:0,help:'Lift the path halfway across the largest separation. The endpoints are fixed.'},
    {id:'broken',label:'Start with a gap',value:false,help:'Remove a link. Two new unbalanced endpoints invalidate this candidate.'}
  ],
  actions:[{id:'break',label:'Toggle gap',help:'Cut one link or reconnect it.'},{id:'straight',label:'Shortest path',help:'Undo a detour.'}],
  point:'Tap above or below the stream to bend it. Changes are rounded to whole grid steps.',
  init:()=>({t:0,invert:false,bend:null}),step(s){s.t++;},
  event(s,p,e) {
    if(e.id==='point')s.bend=clamp((e.y-.5)*2,-.75,.75);
    if(e.id==='straight')s.bend=0;
    if(e.id==='break')s.invert=!s.invert;
    if(e.key==='bend')s.bend=null;
    if(e.key==='broken')s.invert=false;
  },
  metrics:{
    cost:['One path','',4,'Adaptive equilibrium energy of this candidate. Blank if the flow is broken.'],
    control:['Fixed minimum','',4,'Independent sine-transform calculation for a positive fixed dielectric.'],
    mismatch:['Charge error','',0,'Largest charge mismatch. A gap invalidates the path, however small its energy.'],
    ceiling:['Upper bound','',5,'Length times the squared spacing times the fixed cap on energy per physical volume.'],
    spacing:['Spacing','',4,'Distance between immediate neighbours.'],
    length:['Path length','',4,'Distance traced using the links, in lattice model units.'],
    delta:['Replay error','',12,'Absolute difference from the frozen control energy in the source.']
  },
  measure(s,p){
    const {row,cost,ceiling,control,dist,mismatch}=trial(s,p);
    return {cost:mismatch?null:cost,control,mismatch,ceiling:mismatch?null:ceiling,
      spacing:row.a,length:mismatch?null:dist,delta:Math.abs(control-row.U_frozen_thomson)};
  },
  probe(s,p){
    const x=trial(s,p);
    return x.mismatch?'Two extra ends invalidate the comparison.':x.cost<x.control?
      'Even this one admissible filament beats the fixed-dielectric minimum.':'This path still costs more than the fixed-dielectric minimum.';
  },
  rows(s,p){return {columns:['N','spacing','length','intact_cost','bound','fixed_min','archived_fixed_min'],
    rows:archive.flux.rows.map(row=>{
      const z=trace(row,s.bend??p.bend,false);
      return [row.N,row.a,z.dist,z.cost,z.ceiling,z.control,row.U_frozen_thomson];
    })};},
  steps:[
    {title:'Look for the difference',try:'Watch the blue field spread across many links. The gold field uses one path. Tap above it to take a detour.',notice:'Check the ends. Either field can carry the prescribed charge. Every extra step on the gold path costs energy.'},
    {title:'Open Refinement',try:'Play through all five grids. Find the first point where gold is cheaper.',notice:'The gold cost falls as cells shrink. This problem is a clue to which assumptions the atomic model still needs.'},
    {title:'Cut the thread',try:'Switch to Two fields and Toggle gap. Read the charge error.',notice:'A cheap broken path cannot serve the same two charges. The comparison plot always uses the intact path.'}
  ],
  presets:[
    {title:'Follow a longer route',params:{bend:.65},try:'Open Refinement and inspect the finer grids.',notice:'A bounded detour still gives a decreasing upper bound as the spacing tends to zero.'},
    {title:'A failed shortcut',params:{broken:true},try:'Find the unbalanced ends. Toggle gap to repair the flow.',notice:'The two extra ends violate the prescribed charges.'}
  ],
  science:{
    principle:'The new physics has to explain why a field stays spread out. In one proposed adaptive model, a concentrated flow softens its own path. Each edge can cost only so much. On finer grids that makes the narrowest possible route surprisingly cheap.',
    equations:[{
      tex:String.raw`[[cost|U]]\leq [[length|L]][[cap|\,u_* B]][[a|\,a^2]]`,
      terms:{
        cost:['Path energy','U','The cost of this permissible filament at unrestricted equilibrium.','state'],
        length:['Physical path length','L','The number of edges times the spacing. Keep this bounded.','struct'],
        cap:['Cost ceiling','u star times B','An upper bound on the equilibrium energy per unit volume in this law.','param'],
        a:['Squared spacing','a squared','A three-dimensional cell contributes a cubed. The path uses about one over a cells per unit distance.','param']
      },note:'Even the upper bound tends to zero with spacing. This one construction rules out recovering the usual finite field cost by unrestricted minimization alone.'}],
    method:'EXP-LP-097B1. Each grid uses the recorded spacing and unit flux. In the browser, the fixed control solves the grounded 3D Poisson problem by a discrete sine expansion evaluated on the central plane. The animated dots show in-plane directions, with relative flux magnitude encoded by brightness. The admissible adaptive path uses the archived single-edge cost at each spacing. Detours and the divergence check are recalculated locally. Each grid is a separate comparison.',
    limits:'The gold path is a possible equilibrium competitor. It does not describe the time evolution of the material. Atoms use a restricted smooth branch. Finding a dynamical reason or an independently supported small-scale modification that protects it remains open.',
    challenge:'Can one prevent concentration while preserving the smooth-field predictions without fitting a new parameter to each case?',
    sources:[archived],links:[{label:'See the affected atomic calculation',url:'/genesis/?scene=exclusion'}],
    proofs:[
      atomProof('fixed_dielectric_thomson_principle','For strictly positive resistances and a potential solving the stated equation, the associated flux uniquely minimizes quadratic energy.'),
      atomProof('living_electric_flux_concentration_no_go','A valid path satisfies the charge law and the adaptive energy bound with bounded physical length.')
    ]
  }
};
