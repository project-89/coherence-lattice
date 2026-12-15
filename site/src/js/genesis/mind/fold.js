import {N,TAU,garden,evolve,contact,clamp,proof,source,carryNote} from './garden.js';
import {layer,mint,lilac,moon,faint,rain,sun,label,path,glow,bead,dot,softPath} from './ink.js';
import {bloom} from './bloom.js';

const id = [1,0,0,0,1,0,0,0,1];
const transpose = R=>[R[0],R[3],R[6],R[1],R[4],R[7],R[2],R[5],R[8]];
const dotRow = (R,i,v)=>R[i]*v[0]+R[i+1]*v[1]+R[i+2]*v[2];
const mul = (R,v)=>[dotRow(R,0,v),dotRow(R,3,v),dotRow(R,6,v)];
const add = (u,v)=>[u[0]+v[0],u[1]+v[1],u[2]+v[2]];
const sub = (u,v)=>[u[0]-v[0],u[1]-v[1],u[2]-v[2]];
const distance = (u,v)=>Math.hypot(...sub(u,v));
export const apply = (T,x)=>add(mul(T.R,x),T.b);

export function combine(first,second){
  const cols=transpose(first.R);
  const R=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++) {
    R.push(second.R[i*3]*cols[j*3]+second.R[i*3+1]*cols[j*3+1]+second.R[i*3+2]*cols[j*3+2]);
  }
  return {R,b:apply(second,first.b)};
}

export function packet(axis,angle,t=1) {
  const s=Math.sin(angle*t), c=Math.cos(angle*t);
  const R=axis==='xy' ? [c,-s,0,s,c,0,0,0,1] : axis==='yz' ? [1,0,0,0,c,-s,0,s,c] : [c,0,s,0,1,0,-s,0,c];
  return {R,b:[0,t,0]};
}

export function sequence(angle,swap) {
  const a=angle*Math.PI/180;
  return [...(swap?['yz','xy']:['xy','yz']).map(axis=>[axis,a]),['zx',a/2],['zx',a/2]];
}

function reflected(T){
  const Q=[-1,0,0,0,1,0,0,0,1];
  const mirror={R:Q,b:[0,0,0]};
  return combine(combine(mirror,T),mirror);
}

function site(a){return [.335*Math.cos(a),0,.335*Math.sin(a)];}

export function summarize(p,swap,packing) {
  const seq=sequence(p.angle,swap).map(([axis,a])=>packet(axis,a));
  const other=sequence(p.angle,!swap).map(([axis,a])=>packet(axis,a));
  const steps=p.frame==='mirror' ? seq.map(reflected) : seq;
  const blocks=[];
  for(let i=0;i<steps.length;i+=packing)blocks.push(steps.slice(i,i+packing).reduce(combine));
  const packed=blocks.reduce(combine);
  // Express the packet in the original chart for comparison.
  const unpacked=p.frame==='native' ? packed : reflected(packed);
  const direct=seq.reduce(combine);
  const alternate=other.reduce(combine);
  const witnesses=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]];
  const residual=Math.max(...witnesses.map(x=>
    distance(seq.reduce((v,T)=>apply(T,v),x),apply(unpacked,x))));
  const orderGap=distance(direct.b,alternate.b);
  return {direct,unpacked,alternate,orderGap,residual};
}

const quantize=k=>Math.round(255*k/4)*4/255;

// Continue a reference and its restored copy from the same moment. The
// encoder and decoder agree only if the whole packet changed chart.
function wake(s,p) {
  const g=s.reference;
  const {direct,unpacked}=s.summary=summarize(p,s.swap,s.packing);
  const decoder=transpose(direct.R);
  s.awake=structuredClone(g);
  s.awake.theta=g.theta.map(a=>{
    const decoded=mul(decoder,sub(apply(unpacked,site(a)),direct.b));
    return Math.atan2(decoded[2],decoded[0]);
  });
  if(p.codec==='byte'){
    for(const key of ['left','right','ring'])s.awake[key]=g[key].map(quantize);
  }
  if(p.codec==='clear'){
    s.awake.left.fill(.8);s.awake.right.fill(.8);
    s.awake.lessons=0;
  }
  s.age=0;
}

function next(s) {
  evolve(s.reference); evolve(s.awake);
  s.age++;
}

export function drift(s){
  let phase=0,link=0;
  for(let i=0;i<N;i++){
    phase=Math.max(phase,2*Math.abs(Math.sin(.5*(s.reference.theta[i]-s.awake.theta[i]))));
    for(const k of ['left','right','ring'])link=Math.max(link,Math.abs(s.reference[k][i]-s.awake[k][i]));
  }
  return {phase,link};
}

// The path between two saved endpoints uses a fractional turn and translation.
// It is a geometric display convention and does not enter the exact fold.
function sweep(sequence,detail) {
  let start={R:id,b:[0,0,0]};
  const out=[start];
  for(const [axis,a] of sequence){
    for(let j=1;j<=detail;j++)out.push(combine(start,packet(axis,a,j/detail)));
    start=out.at(-1);
  }
  return out;
}

function sculpture(c,w,h,s,p,info) {
  const detail=w<580?10:18;
  const paths=[sweep(sequence(p.angle,s.swap),detail),sweep(sequence(p.angle,!s.swap),detail)];
  const ox=info.yaw-.13, oy=info.pitch-.21;
  const ca=Math.cos(ox),sa=Math.sin(ox),cb=Math.cos(oy),sb=Math.sin(oy);
  const project=([x,y,z])=>[y*cb+sb*(x*sa+z*ca),x*ca-z*sa,cb*(x*sa+z*ca)-y*sb];
  const points=paths.flatMap(a=>a.map(T=>project(T.b)));
  const shift=project(s.summary.unpacked.b);
  points.push(shift);
  const marg=.55, xMin=Math.min(...points.map(v=>v[0]))-marg, xMax=Math.max(...points.map(v=>v[0]))+marg;
  const yMin=Math.min(...points.map(v=>v[1]))-marg, yMax=Math.max(...points.map(v=>v[1]))+marg;
  const k=Math.min(w*.93/(xMax-xMin),h*.85/(yMax-yMin))*info.zoom;
  const screen=point=> {
    const [x,y,z]=project(point);
    return [w*.5+(x-(xMin+xMax)/2)*k,h*.53-(y-(yMin+yMax)/2)*k,z];
  };
  const f=clamp(w*.018,10,14);
  const probes=s.reference.theta.map(site);
  const size=clamp(k*.018,1.45,3.4);
  const ref=paths[0];
  // Dark silhouettes of the four rotation planes give depth to the trails.
  const az=screen([0,0,0]);
  glow(c,az[0],az[1],k*.91,mint,.17);
  for(let j=-3;j<=3;j++){
    const x=j*.4;
    const a=screen([x,0,0]),b=screen([x,3,0]);
    path(c,[a,b],faint,.1,.64);
  }
  for(let branch=1;branch>=0;branch--){
    const turns=paths[branch],color=branch?lilac:mint;
    const route=turns.map(T=>screen(T.b));
    const [tx,ty]=route.at(-1);
    glow(c,tx,ty,k*.84,color,.22);
    c.save(); c.globalCompositeOperation='lighter';
    const wires=probes.map(v=>turns.map(T=>screen(apply(T,v))));
    for(const wire of wires){
      path(c,wire,color,.19,1.1);
      path(c,wire,color,.046,3.35);
    }
    for(let j=0;j<turns.length;j++){
      if(j%2 && j%detail!==0)continue;
      const phase=wires.map(wire=>wire[j]);
      const knot=j%detail===0;
      const highlighted=knot && (j/detail)%s.packing===0;
      path(c,[...phase,phase[0]],color,highlighted?.72:knot?.16:.07,highlighted?1.45:.76);
      if(highlighted)for(const [x,y] of phase) dot(c,x,y,size*.41,color,.69);
    }
    softPath(c,route,color,1.11);
    c.restore();
    for(let j=detail;j<route.length;j+=detail){
      const [x,y]=route[j];
      if((j/detail)%s.packing===0)bead(c,x,y,size*1.32,color);
    }
  }
  const [a,b]=screen(s.summary.unpacked.b);
  if(s.summary.residual>1e-10){
    c.save(); c.setLineDash([4,5]);
    path(c,[screen(s.summary.direct.b),[a,b]],sun,.87,1.4);c.restore();
    bead(c,a,b,3.6,sun);
  }
  bead(c,az[0],az[1],size*1.48,moon);
  const last=screen(ref.at(-1).b);
  const alt=screen(paths[1].at(-1).b);
  c.save(); c.setLineDash([2,4]); path(c,[last,alt],moon,.49); c.restore();
  label(c,s.swap?'Rain → Sun':'Sun → Rain',w*.055,h*.067,mint,f,'left');
  label(c,s.swap?'Sun → Rain':'Rain → Sun',w*.945,h*.067,lilac,f,'right');
}

function restartView(c,w,h,s) {
  const r=Math.min(w*.185,h*.319),y=h*.47;
  const f=clamp(w*.018,10,14);
  const arm=[s.reference,s.awake];
  const x=[w*.263,w*.737];
  for(let j=0;j<2;j++){
    bloom(c,x[j],y,r,arm[j],0,-1,w<600);
    label(c,j?'Restored':'Uninterrupted',x[j],y+r*1.31,j?rain:mint,f);
  }
}

export default {
  id:'fold',title:'An ordered memory',question:'Can a journey fit in one move?',
  lead:'Fold four moves into one, swap the first two, then wake a copy in a mirror.',
  kind:'model',rate:20,accent:rain,camera:true,accepts:['garden','pulse'],
  controls:[
    {id:'angle',label:'Turn',min:0,max:180,step:5,value:90,unit:'°',help:'Set both initial rotations. Their axes differ. The two common closing turns take half this angle.'},
    {id:'frame',label:'Coordinate frame',value:'mirror',options:[['mirror','Mirror everything'],['native','Original frame'],['partial','Mirror input only']],
      help:'A consistent reflection transforms the input, rotations and displacements. Reflecting the input alone is a broken control.'},
    {id:'codec',label:'Stored links',value:'exact',options:[['exact','Full precision'],['byte','Eight bits'],['clear','Clear gate links']],
      advanced:true,help:'Full precision keeps all links. Eight bits rounds each strength to one of 256 levels. Clear removes lessons and restores equal gates.'}
  ],
  actions:[
    {id:'fold',label:'Group moves',help:'Cycle between four single moves, two pairs and one packet. Start a fresh wake at each change.'},
    {id:'swap',label:'Swap the pair',help:'Switch which sequence will be stored. The alternate route stays visible.'},
    {id:'wake',label:'Wake again',help:'Restore the current reference through the selected packet and link settings.'},
    {id:'eight',label:'Run 8 steps',help:'Advance both bodies by eight more living steps.'}
  ],
  views:[['path','Paths'],['wake','Wake']],
  presets:[
    {title:'Pure translations',params:{angle:0},try:'Group and swap the moves.',notice:'The order gap vanishes. Every packet moves along the same axis.'},
    {title:'A complete mirror',params:{frame:'mirror',angle:90},try:'Group all four moves and compare with the pictured route.',notice:'The two orders differ while grouping error stays near roundoff.'},
    {title:'The missing reflection',params:{frame:'partial'},try:'Inspect Wake and then switch to Mirror everything.',notice:'A fresh, consistently expressed packet recovers the starting shape.'},
    {title:'A small lossy copy',params:{codec:'byte'},try:'Wake again and run eight steps.',notice:'Even similar-looking gardens can have different link strengths.'}
  ],
  steps:[
    {title:'Follow both colors',try:'Drag to orbit. The teal route is stored. Purple reverses only the first pair.',notice:'Each ring is a cross-section of the same 32 phases. The dotted line joins the final centers.'},
    {title:'Change the grouping',try:'Choose Group moves twice.',notice:'Intermediate bright rings disappear. The underlying path remains available here as a reference.'},
    {title:'Change the order',try:'Swap the pair and compare with Turn at zero.',notice:'Rotations about different axes can carry an earlier displacement in different directions.'},
    {title:'Test the wake',try:'Mirror only the input, then restore the full reflection. Inspect Wake.',notice:'Reference and restored rings continue together. The next transfer carries the restored branch.'}
  ],
  science:{
    principle:'Suppose every visit turns a packet and shifts it. Two visits can be replaced by one if the second turn also acts on the first shift. Moving the parentheses preserves the final transform. Trading visits can change it.',
    equations:[
      {tex:'[[pair|T_2\\circ T_1]](x)=[[turn|R_2 R_1]]x+[[carried|R_2 b_1]]+[[last|b_2]]',
        terms:{pair:['Composed moves','T two after T one','Apply the first affine map before the second.','op'],
          turn:['Composed rotation','R two R one','A product of orthogonal matrices.','struct'],
          carried:['Transported shift','R two b one','The earlier translation turns with the moving frame.','state'],
          last:['Final shift','b two','The last translation acts in the destination frame.','param']},
        note:'The exact affine identity preserves the final map. Recovering every intervening visit needs more information.'},
      {tex:'[[chart|x^{\\prime}]]=Qx,\\quad [[mirror|R^{\\prime}]]=QRQ^\\top,\\quad [[offset|b^{\\prime}]]=Qb',
        terms:{chart:['Changed coordinates','x prime','Q reflects the first coordinate.','state'],
          mirror:['Changed rotation','R prime','Transform both the input and output bases.','struct'],
          offset:['Changed offset','b prime','Transform the displacement too.','param']},
        note:'The amber marker appears at a misplaced center when the reflection is incomplete.'}
    ],
    method:'ALGEBRAIC IDENTITY · Two rotations in the xy and yz planes share a unit y shift. Two closing zx rotations also shift along y. Intermediate curves use fractional turns and shifts. PRELIMINARY / EXPLORATORY · On waking, the direct inverse decodes the 32 phases from an xz circle. The links travel separately. The reference and restored rings then evolve independently. '+carryNote,
    limits:'A teaching model of the affine law. It omits the FoldCore vault and its archive format. The separate reflected-wake study preserved 80 of 80 chiral choices at full precision, including mistakes. Only 71 of those choices identified the correct visit at wake. Eight-bit bonds preserved the choices in that test with measurable state drift.',
    challenge:'When do small restart errors alter a later action? Compare full precision, rounded contacts and erased contacts on the same history, then test a new cue.',
    proofs:[proof('FoldCoreGaugeCapitalBridge','FoldCoreGaugeCapitalBridge.noncommutative_affine_gauge_fold_monoid_and_parity',
      'Affine composition has an identity and is associative. Orthogonal maps stay orthogonal under composition. A dimension-three witness distinguishes orders.')],
    sources:[source],links:[{label:'Explore FoldCore',url:'/curriculum/studio/foldcore/'},
      {label:'Limits of lossy memory',url:'/papers/knife-edge/'}]
  },
  init(p,seed,carry) {
    const s={reference:garden(seed,carry),packing:1,swap:false};
    wake(s,p);return s;
  },
  step:next,
  event(s,p,e){
    if(e.id==='eight'){for(let j=0;j<8;j++)next(s);return;}
    if(e.id==='fold')s.packing=s.packing===4 ? 1 : 2*s.packing;
    if(e.id==='swap')s.swap=!s.swap;
    wake(s,p);
  },
  measure(s){
    return {packets:4/s.packing,order:s.summary.orderGap,residual:s.summary.residual,...drift(s),elapsed:s.age};
  },
  metrics:{
    packets:['Packets','',0,'Stored affine packets for the current grouping. Original intermediate shapes are retained for display only.'],
    order:['Order gap','',4,'Distance between the final centers of the two orderings.'],
    residual:['Map error','',8,'Largest endpoint error over the origin and three basis vectors, comparing stored map and sequential execution.'],
    phase:['Phase drift','',8,'Largest chord distance between reference and restored unit phases.'],
    link:['Link drift','',8,'Largest absolute difference across all ring and gate links.'],
    elapsed:['Since wake',' steps',0,'Number of live steps elapsed on both copies since the last restoration.']
  },
  probe(s,p){
    if(p.codec==='clear' && !s.reference.lessons)return 'Both gates began equal. Carry a taught garden here to test erasure.';
    const mode=p.frame==='partial'?'Incomplete mirror.':p.codec==='byte'?'Rounded links.':p.codec==='clear'?'Gate memory cleared.':'Complete frame.';
    return mode+' Stored '+(s.swap?'rain then sun':'sun then rain')+'. Wake drift '+drift(s).phase.toExponential(2)+'.';
  },
  contact:s=>contact(s.awake),
  rows(s){return {columns:['Site','Direct phase','Restored phase','Direct ring K','Restored ring K','Direct L','Restored L','Direct R','Restored R'],
    rows:Array.from({length:N},(_,i)=>[i+1,...['theta','ring','left','right'].flatMap(k=>[s.reference[k][i],s.awake[k][i]])])};},
  renderer:canvas=>layer(canvas,(c,w,h,s,p,info)=>{
    if(info.view==='wake')restartView(c,w,h,s);
    else sculpture(c,w,h,s,p,info);
  })
};
