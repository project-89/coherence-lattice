// A one-step *read* at two resolutions. Keep the full simulation running
// and test every coarse read against its independently calculated fine value.
import {DT,ETA,at,drift,exactResponse,field,integrate,projections,pulse,rnd,seedRow} from '../world/field.js';

export const W=64,H=48;
export function prepare(p,seed,carry){
  const f=field(W,H,1.35), random=rnd(seed);
  for(let i=0;i<f.count;i++){
    const x=i%W,y=Math.floor(i/W);
    const a=x/W,b=y/H,d=Math.hypot(a-.6,b-.43);
    const active= Math.exp(-((d-.19)**2)*620);
    const wobble=p.regime==='patch'?active:p.regime==='rough'?1:0;
    f.phase[i]=p.regime==='edge'?(x===W/2?Math.PI:0):
      .65*Math.cos(5*b+3*a)+.24*Math.sin(7*a-6*b)+wobble*(random()-.5)*4;
    f.speed[i]=p.regime==='edge'?1:.95+.08*Math.sin(a*9+b*7)+wobble*(random()-.5)*.19;
    if(f.east[i])f.east[i]+=(random()-.5)*wobble*.66;
    if(f.south[i])f.south[i]+=(random()-.5)*wobble*.66;
  }
  seedRow(f,carry);
  const state={f,x:.502,y:.48,touched:false};
  audit(state,p);
  return state;
}
export function step(s,p) {
  integrate(s.f,{slow:true}); // direct Bessel series, also used in audit
  audit(s,p);
}
export function action(s,p,e) {
  if(e.id==='point') {
    s.x=e.x;s.y=e.y;s.touched=true;
    if(p.touch) pulse(s.f,e.x,e.y,4.2,2.9);
  }
  if(e.id==='stir') pulse(s.f,s.x,s.y,5,Math.PI);
  if(e.id==='edge') for(let y=0;y<H;y++) s.f.phase[W*y+W/2]+=Math.PI;
  audit(s,p);
}

function block(f,start,b) {
  let x=0,y=0;
  for(let j=0;j<b;j++) for(let l=0;l<b;l++){
    const i=start+j*f.w+l;
    x+=f.x[i]; y+=f.y[i];
  }
  x/=b*b;y/=b*b;
  return {start,x,y,r:Math.hypot(x,y),safe:true};
}

function face(f,A,B,b,right,p) {
  const {x,y}=f, K=right?f.east:f.south;
  const begin=B.start-(right?1:f.w);
  const step=right?f.w:1, hop=right?1:f.w;
  let k=0,c=0,r=0,cr=0,dot=0,va=0,vb=0,ax=0,ay=0,bx=0,by=0,expected=0;
  for(let n=0,i=begin;n<b;n++,i+=step) {
    const j=i+hop, pair=x[i]*x[j]+y[i]*y[j], v=exactResponse(K[i]);
    ax+=x[i];ay+=y[i];bx+=x[j];by+=y[j];
    va+=(x[i]-A.x)**2+(y[i]-A.y)**2;
    vb+=(x[j]-B.x)**2+(y[j]-B.y)**2;
    k+=K[i]; c+=pair; r+=v; cr+=pair*v;
    dot+=K[i]*pair;
    expected+=K[i]+DT*drift(K[i],pair);
  }
  k/=b;c/=b;r/=b;cr/=b;va/=b;vb/=b;expected/=b;
  let variance=0;
  for(let n=0,i=begin;n<b;n++,i+=step) variance+=(K[i]-k)**2;
  variance/=b;
  const tiltA=Math.hypot(ax/b-A.x,ay/b-A.y),tiltB=Math.hypot(bx/b-B.x,by/b-B.y);
  const bulk=A.x*B.x+A.y*B.y; // retain resultant lengths (no normalization)
  const rk=exactResponse(k);
  const covariance=ETA*(cr-c*r);
  const curvature=ETA*c*(r-rk);
  const mismatch=ETA*(c-bulk)*rk;
  const envelope=ETA*(.5*Math.sqrt(2*(va+vb)*variance)+.5*variance+
    (tiltA*B.r+A.r*tiltB+Math.sqrt(va*vb))*rk);
  const forecast=k+DT*drift(k,bulk), defect=Math.abs(expected-forecast);
  const guard=DT*envelope+1e-12; // numerical padding, not interval arithmetic
  const margin=Math.abs(forecast-p.threshold);
  const safe=guard<margin&&guard<p.tolerance;
  const grouped=p.policy==='blind'||(p.policy==='guard'&&safe);
  const chosen=grouped?forecast:expected;
  if(!safe) A.safe=B.safe=false;
  return {right,k,c,bulk,variance,tiltA,tiltB,covariance,curvature,mismatch,guard,margin,
    forecast,expected,defect,safe,grouped,chosen, energy:-dot,
    wrong:(chosen>p.threshold)!==(expected>p.threshold),
    residual:Math.abs(expected-forecast-DT*(covariance+curvature+mismatch))};
}

// The partition is exact over the reals. Compensating each independent sum
// keeps the diagnostic sensitive to omitted edges even on a uniform sheet.
function energySum() {
  let value=0,carry=0;
  return {
    add(v){const y=v-carry, total=value+y;carry=(total-value)-y;value=total;},
    value:()=>value
  };
}

export function audit(s,p) {
  const {f}=s,b=+p.block,cols=f.w/b,rows=f.h/b;
  projections(f);
  const blocks=Array.from({length:cols*rows},(_,j)=>
    block(f,(j%cols)*b+Math.floor(j/cols)*b*f.w,b));
  const faces=[];
  const external=energySum(),internal=energySum(),total=energySum();
  let area=0,maxError=0,maxBudget=0,tilt=0,errors=0,residual=0,violations=0;
  let picked=0,best=Infinity;
  function add(i,j,right) {
    const detail=face(f,blocks[i],blocks[j],b,right,p);
    const x=i%cols+(right?1:.5),y=Math.floor(i/cols)+(right?.5:1);
    const d=(x/cols-s.x)**2+(y/rows-s.y)**2;
    if(d<best){best=d;picked=faces.length;}
    faces.push({...detail,i,j,x,y});
    if(detail.grouped)area++;
    if(detail.wrong)errors++;
    if(detail.defect>detail.guard) violations++;
    maxError=Math.max(Math.abs(detail.expected-detail.chosen),maxError);
    maxBudget=Math.max(maxBudget,detail.guard);
    residual=Math.max(residual,detail.residual);
    tilt=Math.max(tilt,detail.tiltA,detail.tiltB);
    external.add(detail.energy);
  }
  for(let i=0;i<blocks.length;i++) {
    if((i+1)%cols) add(i,i+1,true);
    if(i+cols<blocks.length) add(i,i+cols,false);
  }
  const edge=(i,j,k,inside)=>{
    const energy=-k*(f.x[i]*f.x[j]+f.y[i]*f.y[j]);
    total.add(energy);
    if(inside)internal.add(energy);
  };
  for(let i=0;i<f.count;i++) {
    if(f.east[i]) edge(i,i+1,f.east[i],(i+1)%b!==0);
    if(f.south[i]) edge(i,i+f.w,f.south[i],(Math.floor(i/f.w)+1)%b!==0);
  }
  const m=faces[picked];
  s.map={blocks,faces,cols,rows,picked};
  s.out={coverage:100*area/faces.length,errors,maxError,violations,residual,
    energy:Math.abs(total.value()-(internal.value()+external.value())),tilt,maxBudget,
    selectedError:m.defect,allowed:m.guard,margin:m.margin,
    selectedFine:m.expected,selectedFold:m.forecast,
    selectedCov:m.covariance*DT,selectedCurve:m.curvature*DT,selectedShape:m.mismatch*DT};
}
