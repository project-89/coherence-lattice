/**
 * A non-invasive instrument over the very same field. The quadtree stores
 * two Cartesian components of the mean unit hand (without renormalizing)
 * and an enclosing radius for each subtree. Rebuilding at a sample never
 * feeds the representative back into the dynamical calculation.
 */
import {localProof} from '../notation.js';

export const side=64;
const depth=6; // one square of 64² sites, six pairwise reductions on each axis
const epsilon=1e-12;
function makeLens(){
  const levels=Array.from({length:depth+1},(_,k)=>{
    const n=side>>k, buffer=()=>new Float64Array(n*n);
    return {n,x:buffer(),y:buffer(),r:buffer(),accepted:new Uint8Array(n*n)};
  });
  return {levels,focus:8+24*side,block:new Uint8Array(side*side),wrong:new Uint8Array(side*side)};
}

function combine(child,parent) {
  const n=child.n;
  for(let i=0;i<parent.x.length;i++){
    const a=2*(i%parent.n)+2*Math.floor(i/parent.n)*n;
    const x=parent.x[i]=(child.x[a]+child.x[a+1]+child.x[a+n]+child.x[a+n+1])*.25;
    const y=parent.y[i]=(child.y[a]+child.y[a+1]+child.y[a+n]+child.y[a+n+1])*.25;
    let radius=0;
    for(let l=0;l<4;l++){
      const j=a+(l>>1)*n+(l&1);
      const dx=child.x[j]-x,dy=child.y[j]-y;
      radius=Math.max(radius,child.r[j]+Math.sqrt(dx*dx+dy*dy));
    }
    parent.r[i]=radius;
  }
}

// The cut selects what to report. The independent leaf audit still examines
// every answer, including those of the deliberately blind baseline.
function read(lens,p) {
  const {levels,block,wrong}=lens;
  const leaf=levels[0];
  let cost=0,lost=0,veto=0,worst=0;
  const limit=+p.foldSize;
  for(const layer of levels)layer.accepted.fill(0);
  function visit(k,col,row){
    const l=levels[k],w=1<<k;
    const x=col>>k,y=row>>k,h=x+y*l.n;
    const projected=l.y[h], gap=Math.abs(projected-p.waterline);
    if(k&&(w>limit||(!p.blind&&gap<=l.r[h]+epsilon))){
      const half=w>>1;
      visit(k-1,col,row);visit(k-1,col+half,row);
      visit(k-1,col,row+half);visit(k-1,col+half,row+half);
      return;
    }
    cost++;
    if(k&&gap<=l.r[h]+epsilon)veto++;
    l.accepted[h]=1;
    const above=projected>p.waterline;
    for(let j=row;j<row+w;j++)for(let i=col;i<col+w;i++){
      const idx=j*side+i;
      block[idx]=w;
      wrong[idx]=Number(above!==(leaf.y[idx]>p.waterline));
      lost+=wrong[idx];
      worst=Math.max(worst,Math.abs(projected-leaf.y[idx])-l.r[h]);
    }
  }
  visit(depth,0,0);
  lens.reads=cost;lens.lost=lost;lens.excess=worst;lens.unguarded=veto;
}
export function refocus(s,p) {
  if(s.f.w<side)return;
  const {f}=s,lens=s.lens??=makeLens();
  const offsetX=lens.x=(f.w-side)>>1;
  const offsetY=lens.y=(f.h-side)>>1;
  const leaf=lens.levels[0];
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const k=i+side*j, theta=f.phase[i+offsetX+f.w*(j+offsetY)];
    leaf.x[k]=Math.cos(theta);leaf.y[k]=Math.sin(theta);
  }
  for(let k=1;k<=depth;k++)combine(lens.levels[k-1],lens.levels[k]);
  read(lens,p);
}

export function atLevel(lens,index=lens.focus,width=lens.block[index]){
  const l=lens.levels[Math.log2(width)];
  const col=Math.floor(index%side/width),row=Math.floor(index/side/width);
  const k=col+row*l.n;
  return {width,x:l.x[k],y:l.y[k],radius:l.r[k],left:col*width,top:row*width};
}

export function focusedIndex(s){
  const {x,y,focus}=s.lens;
  return x+focus%side+(y+Math.floor(focus/side))*s.f.w;
}
export function lensReadings(lens,p) {
  const q=lens&&atLevel(lens);
  return {
    representatives:lens?.reads??null,lost:lens?.lost??null,
    unguarded:lens?.unguarded??null,excess:lens?.excess??null,
    leafWidth:q?.width??null,leafRadius:q?.radius??null,
    headroom:q?Math.abs(q.y-p.waterline)-q.radius:null
  };
}
export function lensRows(s,p) {
  const lens=s.lens,rows=[];
  for(let i=0;i<side*side;i++){
    const r=atLevel(lens,i);
    rows.push([s.f.t,lens.x+i%side,lens.y+Math.floor(i/side),lens.levels[0].y[i],p.waterline,
      r.width,r.x,r.y,r.radius,Math.abs(r.y-p.waterline)-r.radius,lens.wrong[i]]);
  }
  return {columns:['tick','x','y','height','level','tile_width','mean_x','mean_y','radius','slack','wrong'],rows};
}
export const meterDefinitions={
  representatives:['Groups used','',0,'Reports needed to cover the 64 × 64 window, counting an individual clock as one. This measures compression of an observation.'],
  lost:['Wrong answers','',0,'Disagreements with the 4,096 direct height comparisons. A tie is below or on the line.'],
  unguarded:['Unchecked groups','',0,'Multi-clock representatives whose radius touches or crosses the line. Only the blind control allows them.'],
  excess:['Radius excess','',12,'Largest positive violation of the bound on projected height. Zero if all the tested heights are inside.'],
  leafWidth:['Selected side','sites',0,'Number of clocks along one edge of this tile.'],
  leafRadius:['Enclosing radius','',5,'How far a fine clock can be from this representative in the unit disk.'],
  headroom:['Clearance','',5,'Distance of the mean height to the waterline minus the radius. A nonpositive value requires opening the group.']
};
export const lensControls=[
  {id:'waterline',label:'Waterline',min:-1,max:1,step:.01,value:0,advanced:true,
    help:'Folding lens asks whether the height of each point is strictly above this line. Moving it never changes the clocks.'},
  {id:'foldSize',label:'Largest tile',value:'16',advanced:true,
    options:['1','2','4','8','16','32','64'].map(x=>[x,x+' × '+x]),
    help:'Allow blocks up to this width in the folding lens. One measures each clock directly.'},
  {id:'blind',label:'Trust the mean · control',value:false,advanced:true,
    help:'Bypass the clearance test in the folding lens. Pink marks an answer that differs from the underlying clock.'}
];
export const lensLaw={
  tex:String.raw`[[rad|r_P]] = [[max|\max_{j\in P}]]\left([[child|r_j]]+[[delta|\|m_j-m_P\|]]\right),\qquad [[rad|r_P]] \lt [[gap|\left|m_{P,y}-h\right|]]`,
  terms:{
    rad:['Parent radius','r sub P','A distance around the mean hand that contains every tip inside this tile. A single hand starts with radius zero.','state'],
    max:['Take the largest','maximum over j in P','Each square has four smaller squares. Keep the largest distance needed to cover any one of them.','op'],
    child:['Child radius','r sub j','A smaller square has its own uncertainty. Keep it when moving up another level.','state'],
    delta:['Move the centre','norm of m sub j minus m sub P','Distance between the average hand of this child and that of its parent. We keep the length of each average.','struct'],
    gap:['Decision margin','absolute value of m sub P y minus h','Vertical distance from the parent centre to the chosen waterline. When the entire circle clears the line, every clock must give the same answer.','param']
  },
  note:'In Folding lens, a circle enclosing all the tips is enough to answer one question about their heights. We split at equality and add a small numerical buffer. The underlying clocks keep all their degrees of freedom.'
};
export const lensProofs=[
  localProof('hierarchy_radius','If every ancestor covers the child radius plus the shift of the centre, a ball at any depth contains the original tip.'),
  localProof('folded_projection','Under this cover and a unit projection, a strict margin preserves the threshold decision for every covered tip. The solver still evolves every clock.')
];
