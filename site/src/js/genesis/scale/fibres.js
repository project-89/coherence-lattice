// The special, exact case. The full reference is independently advanced.
// There is no periodic copying of its data back to the reduced computation.
import {DT,ETA,response,rnd,TAU,wrap} from '../world/field.js';
import {pixels} from '../gl.js';
import {linkLaw} from '../notation.js';

const groups=8, width=32, count=groups*width;
function layer(sizes,theta,omega,weight){
  const n=sizes.length;
  return {
    n,sizes,theta:Float64Array.from(sizes,(_,i)=>theta(i)),
    omega:Float64Array.from(sizes,(_,i)=>omega(i)),
    K:Float64Array.from({length:n*n},(_,i)=>weight(Math.floor(i/n),i%n)),
    rates:new Float64Array(n)
  };
}
function mapOf(sizes){
  const map=new Uint16Array(count);
  let start=0;
  sizes.forEach((n,g)=>{map.fill(g,start,start+n);start+=n;});
  return map;
}
function lift(src,sizes,parents) {
  return layer(sizes,i=>src.theta[parents[i]],i=>src.omega[parents[i]],
    (i,j)=>src.K[parents[i]*src.n+parents[j]]);
}
function tick(b,frozen) {
  const {n,K,omega,rates,theta,sizes}=b;
  for(let i=0;i<n;i++){
    let sum=0;
    for(let j=0;j<n;j++){
      const l=i*n+j, k=K[l];
      if (!k) continue; // zero is a fixed point of the drift
      const d=theta[j]-theta[i];
      sum+=(sizes[j]/width)*(k*Math.sin(d));
      if (!frozen) K[l]+=DT*ETA*(response(k)*Math.cos(d)-.25*k);
    }
    rates[i]=omega[i]+sum;
  }
  for(let i=0;i<n;i++) theta[i]+=DT*rates[i];
}

function init(p,seed,carry) {
  const rand=rnd(seed);
  const cells=Array(groups).fill(width);
  const initial=layer(cells,
    i=>carry?carry.profile[4*i]*Math.PI:TAU*i/groups+.77*(rand()-.5),
    ()=>.75+.33*rand(),
    (i,j)=>i===j?.95:([1,groups-1].includes(Math.abs(j-i))?1.27:0));
  const fine=lift(initial,Array(count).fill(1),mapOf(cells));
  const size=+p.width;
  const folded=lift(initial,Array(count/size).fill(size),
    Array.from({length:count/size},(_,i)=>Math.floor(i*size/width)));
  return {fine,folded,map:mapOf(folded.sizes),clock:0,chosen:Math.floor(count*.09),
    fixed:0,missed:0,interventions:0};
}
function step(s,p) {
  tick(s.fine,p.fixed);
  tick(s.folded,p.fixed);
  s.clock++;
}

// Recursively halve only the touched region. Its siblings retain all of
// their represented incident links, including the former intragroup link.
export function splitLeaf(s,at){
  const old=s.folded, sizes=[],parent=[];
  function divide(start,n,i) {
    if(n===1||at<start||at>=start+n) {sizes.push(n);parent.push(i);return;}
    divide(start,n/2,i);
    divide(start+n/2,n/2,i);
  }
  let cursor=0;
  old.sizes.forEach((n,i)=>{divide(cursor,n,i);cursor+=n;});
  if (sizes.length===old.n) return;
  s.folded=lift(old,sizes,parent);
  s.map=mapOf(sizes);
}

function event(s,p,e) {
  if(!['point','tap','wake'].includes(e.id)) return;
  if(e.id==='point') s.chosen=Math.min(count-1,Math.floor(e.x*count));
  const i=s.chosen;
  if(e.id==='wake') return splitLeaf(s,i);
  s.fine.theta[i]+=p.kick;
  s.interventions++;
  if(p.split) splitLeaf(s,i);
  if(s.folded.sizes[s.map[i]]===1) s.folded.theta[s.map[i]]+=p.kick;
  else s.missed++;
}
function measure({fine:f,folded:g,map,missed,chosen}) {
  let pos=0,k=0;
  for(let i=0;i<count;i++){
    pos=Math.max(pos,Math.abs(f.theta[i]-g.theta[map[i]]));
    for(let j=0;j<count;j++)
      k=Math.max(k,Math.abs(f.K[i*count+j]-g.K[map[i]*g.n+map[j]]));
  }
  return {active:g.n,ratio:count/g.n,phase:pos,link:k,
    members:g.sizes[map[chosen]],missed};
}

function ring(leaf) {
  const band=Math.floor(leaf/width);
  return TAU*(band+.056+.888*((leaf%width+.5)/width))/groups - Math.PI/2;
}
function nearest(x,y,w,h) {
  const az=Math.atan2(h*(y-.5),w*(x-.5));
  let best=Infinity, index=0;
  for(let i=0;i<count;i++) {
    const d=Math.abs(wrap(az-ring(i)));
    if(d<best) {best=d;index=i;}
  }
  return {x:(index+.5)/count,y:.5};
}
function renderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  const arc=(r,a,b,c,l)=>{
    ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();
  };
  const dot=(a,r,w,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(...polar(a,r),w,0,TAU);ctx.fill();
  };
  const ray=(a,r,R,c,width)=>{
    ctx.strokeStyle=c;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(...polar(a,r));ctx.lineTo(...polar(a,R));ctx.stroke();
  };
  return {
    pick:(x,y,info)=>nearest(x,y,info.width,info.height),
    draw(s,p,info){
      const {width:w,height:h}=info,d=pixels(canvas,info), r=.44*Math.min(w,h);
      ctx.setTransform(d,0,0,d,w*d/2,h*d/2);
      const halo=ctx.createRadialGradient(0,0,.07*r,0,0,r*1.5);
      halo.addColorStop(0,'#0e2932');halo.addColorStop(.72,'#071420');halo.addColorStop(1,'#040b14');
      ctx.fillStyle=halo;ctx.fillRect(-w/2,-h/2,w,h);
      const {fine:f,folded:g,map,chosen}=s;
      const discrepancy=info.view==='error';
      for(let j=1;j<=6;j++)arc(j*.16*r,0,TAU,'#5074813a',1);
      let start=0;
      g.sizes.forEach((size,k)=>{
        const first=ring(start), last=ring(start+size-1),mid=(first+last)/2;
        const ink=`hsl(${178+48*Math.sin(g.theta[k])} 72% 71%)`;
        const home=.52-.038*Math.log2(size);
        const x=Math.cos(mid)*r*home,y=Math.sin(mid)*r*home;
        ctx.lineWidth=.66;
        for(let i=start;i<start+size;i++) {
          const a=ring(i), phase=f.theta[i], b=.84+.115*Math.cos(phase);
          const wrong=Math.abs(phase-g.theta[k])>1e-9;
          const mark=wrong?'#f7977a':i===chosen?'#fff2ab':ink;
          ctx.strokeStyle=wrong?'#fc92646b':i===chosen?'#fff5b6':`hsla(${176+27*Math.cos(phase)} 65% 59% / .28)`;
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.bezierCurveTo(...polar(mid+.043,(.55+home)*r*.5),...polar(a-.12,r*.61),...polar(a,r*.75));
          ctx.stroke();
          ray(a,r*.715,r*b,mark,1);
          if(discrepancy) ray(a,r*.8,r*(.80+Math.min(.26,Math.abs(phase-g.theta[k])*.12)),wrong?'#ffae7a':'#477882',1.4);
          dot(a,r*b,i===chosen?3.4:1.05,mark);
          // On the inside, its reconstructed leaf follows the quotient.
          dot(a,r*(.65+.05*Math.cos(g.theta[k])),1.0,mark);
        }
        ctx.shadowColor=ink;ctx.shadowBlur=10;
        dot(mid,r*home,Math.max(1.8,Math.sqrt(size)*1.05),ink);
        ctx.shadowBlur=0;
        arc(r*.99,first-.006,last+.006,map[chosen]===k?'#f7d687':ink,size>1?2:1);
        start+=size;
      });
      ctx.textAlign='center';ctx.fillStyle='#f2e9d6';
      ctx.font=`${Math.max(21,r*.165)}px "Newsreader Variable",serif`;
      ctx.fillText(String(g.n),0,r*.025);
      ctx.fillStyle='#99c9cd';ctx.font=`${Math.min(12,Math.max(8,r*.05))}px "Inter Variable",sans-serif`;
      ctx.fillText('of '+count,0,r*.12);
      if(w>h*1.38){
        ctx.textAlign='left';ctx.font='12px "Inter Variable",sans-serif';
        const x=-w*.44;
        for(const [i,row] of ['Outer ring','Full calculation','','Inner ring','Reconstructed'].entries()){
          ctx.fillStyle=i%3?'#8eaebd':'#eddab6';ctx.fillText(row,x,i*20-44);
        }
      }
    }
  };
}

function receipt(decl,note) {return {repo:'genesis',file:'Fold.lean',decl:'Genesis.Fold.'+decl,note};}
export const fibres={
  id:'fibres',title:'A world inside a clock',kind:'model',rate:25,accent:'#a1eaca',
  question:'When can one clock stand for many?',
  lead:'Each bead carries a family of identical clocks. Touch a spoke and watch one family open.',
  accepts:['pulse'],init,step,event,measure,renderer,
  contact(s){let x=0,y=0;const profile=[];
    s.fine.theta.forEach((a,i)=>{x+=Math.cos(a);y+=Math.sin(a);if(i%8===0)profile.push(wrap(a)/Math.PI);});
    return {family:'pulse',profile,order:Math.min(1,Math.hypot(x,y)/count)};
  },
  point:'Choose a spoke to perturb just one member.',
  views:[['tree','Families'],['error','Mismatches']],
  controls:[
    {id:'width',label:'Clocks per group',options:[1,2,4,8,16,32].map(x=>[''+x,''+x]),value:'32',restart:true,
      help:'Halve or double the number represented by one active centre.'},
    {id:'split',label:'Open touched groups',value:true,help:'Uncheck to deliberately drop a single-child intervention on a folded family. Watch the two calculations disagree.'},
    {id:'kick',label:'Turn one child',value:1.7,min:-3,max:3,step:.1,unit:' rad',help:'Change exactly one angle.'},
    {id:'fixed',label:'Freeze both · control',value:false,advanced:true,help:'Pause link adaptation on both sides.'}
  ],
  actions:[{id:'tap',label:'Touch a child',help:'Perturb the selected outer spoke.'},
    {id:'wake',label:'Open a family',help:'Reveal the selected clock as a separate state, without touching the reference.'}],
  presets:[
    {title:'An exception',params:{split:true},events:[{tick:24,id:'tap'}],try:'Step past tick 24.',notice:'Only the family containing the touched leaf needs to split.'},
    {title:'Ignore the exception',params:{split:false},events:[{tick:24,id:'tap'}],try:'Watch Mismatches after tick 24.',notice:'A lost intervention immediately breaks equality.'}
  ],
  metrics:{
    active:['Groups','',0,'Active rows in the folded calculation.'],
    ratio:['Fold factor','×',1,'Full clocks divided by groups. A count ratio, independent of runtime.'],
    phase:['Largest phase error',' rad',12,'Maximum absolute difference in unwrapped angle.'],
    link:['Largest link error','',12,'Maximum absolute discrepancy in any reconstructed link.'],
    members:['In this family','',0,'Number of leaves represented by the highlighted inner clock.'],
    missed:['Dropped inputs','',0,'Selected leaf kicks lost to the faulty control.']
  },
  steps:[
    {title:'Look for twins',try:'Compare the little dots in the outer ring with their smaller copies inside.',notice:'Within each fan, all children start in step and have exactly the same neighbours by group.'},
    {title:'Make one child different',try:'Tap a spoke. Count the new inner lights.',notice:'Successive halves separate until one light stands for the touched child alone.'},
    {title:'Break the rule',try:'Choose Ignore the exception and play past tick 24.',notice:'The grouped model loses a kick. The full model keeps it. Opening the family afterward cannot recreate that history.'}
  ],
  science:{
    principle:'When every member of a family moves identically and shares the same link to each other family, a whole fan of forces is a single force multiplied by the number it represents. The link update still happens on each kind of pair.',
    equations:[{
      tex:String.raw`[[force|F_i]] = \sum_{B} [[mass|m_B]]\,[[K|K_{iB}]]\,[[pull|\sin(\theta_B-\theta_i)]]`,
      terms:{force:['Total pull','F sub i','The part of the angular velocity due to neighbours.','state'],
        mass:['Weight of the group','m sub B','Sum of its member weights. Here each child contributes one thirty-second.','struct'],
        K:['Pair strength','K sub i B','The common bond to any member of B. This is the value that adapts.','param'],
        pull:['Phase response','sine of theta B minus theta i','The same turn for every member of a synchronized family.','op']},
      note:'Add the force contributions. Keep the strength of an individual bond when applying the learning rule.'},linkLaw],
    method:'Eight families form a ring. Each of 32 children links to its entire family and both adjacent families. A self link produces zero torque. Two independent Euler simulations advance the full 256-clock system and its quotient. A split copies only its parent’s state and all represented links before applying a kick. No reference correction is used. If a phase profile is passed in, every fourth sample seeds one family.',
    limits:'Exact real-arithmetic equivalence requires the displayed symmetry. Browser errors come from finite precision and summation order. This solvable structure is supplied. A generic spatial lattice requires a separate error analysis. The fold factor counts states and makes no timing claim.',
    challenge:'Open families before a kick, after a lost kick, or never. Can a later split restore a lost state without replay? Compare phase and link errors.',
    proofs:[receipt('gather','Group equal contributions with the sum of their masses.'),receipt('step_commutes','Folding agrees for a simultaneous clock step and any common per-pair update.'),receipt('exact_replay','The equality persists for any number of steps from an exactly lifted state.'),receipt('split_required','One unequal pair already rules out reconstruction by the old grouping.')],
    links:[{url:'/curriculum/coarse-graining/',label:'Coarse graining'},{url:'/physics/geometry/',label:'Geometry across scales'}]
  },
  rows(s){return {columns:['leaf','parent','mass','full_angle','lifted_angle'],rows:Array.from(s.map,(j,i)=>[i,j,s.folded.sizes[j]/width,s.fine.theta[i],s.folded.theta[j]])};}
};
