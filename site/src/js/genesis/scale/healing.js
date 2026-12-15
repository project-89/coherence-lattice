import {prepare,init,step,event,observe,rows,scaleData,duration} from './recovery.js';
import {pixels} from '../gl.js';
import {scaleProof,localProof} from '../notation.js';

const teal='#73ebd4',gold='#ffc580',pale='#e8ecff',dusk='#91a9bf',rose='#ff9b8f';
function renderer(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const text=(x,y,t,color=dusk,align='left',size=12,w=1000)=>{
    c.textAlign=align;c.font=size+'px "Inter Variable",sans-serif';c.fillStyle=color;c.fillText(t,x,y,w);
  };
  function dot(x,y,r,ink){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function line(x,y,u,v,ink,width=1) {
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function sweep(w,h,rotors) {
    const items=scaleData.clumps, m=Math.min(115,w*.26);
    const gauge=r=>rotors?[r.rotor_rms_live_kirchhoff_evolving_Kint,r.rotor_rms_frozen_kirchhoff]:
      [r.K_rms_pure_pert_recovery,r.K_rms_frozen_after_0p40_pert];
    const extent=Math.max(...items.map(r=>Math.max(...gauge(r))))*1.05;
    const X=x=>m+(w-m-32)*x/extent;
    const dy=(h-84)/items.length;
    const size=Math.min(12,Math.max(9,dy*.71));
    text(w*.5,18,rotors?'Rotor error without a jolt  ·  radians':'Remaining link error after a 0.40 jolt',pale,'center',13,w-12);
    text(m,38,'●  Adaptive',teal,'left',11);
    text(m+86,38,'●  Frozen',gold,'left',11);
    items.forEach((r,i)=>{
      const ab=gauge(r),y=52+dy*(i+.35);
      text(m-10,y+3,(r.group==='U1'?'U':'S')+'  '+r.L+' / '+r.b+'  '+(r.bc==='PBC'?'loop':'open'),dusk,'right',size,m-14);
      line(X(0),y,X(extent),y,'#2d4151');
      line(X(ab[0]),y,X(ab[1]),y,'#aac2d5',1.2);
      dot(X(ab[0]),y,Math.min(dy*.32,4.5),teal);
      dot(X(ab[1]),y,Math.min(dy*.32,4.5),gold);
    });
    for(let j=0;j<=4;j++){
      const value=extent*j/4;
      text(X(value),h-12,rotors?value.toFixed(4):value.toFixed(2),dusk,'center',11);
    }
  }
  return {draw(s,p,info) {
    const {width:w,height:h,view}=info;
    const d=pixels(canvas,info);c.setTransform(d,0,0,d,0,0);
    c.fillStyle='#040b14';c.fillRect(0,0,w,h);
    if(view==='recovery'||view==='rotors')return sweep(w,h,view==='rotors');
    const gap=view==='error', z=observe(s);
    const [lo,hi]=gap?[0,Math.max(.48,...s.line.map(([f,g,m,b])=>Math.max(m||0,b,Math.abs(f-g))))*1.16]:
      [Math.min(s.floor, s.fine)*.91,Math.max(s.initial+.6,s.fold,...s.line.map(r=>r[1]))+.11];
    const left=w>540?70:40,right=w>600?110:57;
    const X=t=>left+(w-left-right)*t/duration,Y=a=>h-41-(h-96)*(a-lo)/(hi-lo);
    const R=X(duration);
    const bg=c.createLinearGradient(0,42,0,h-25);
    bg.addColorStop(0,'#102839');bg.addColorStop(1,'#07111f');
    c.fillStyle=bg;c.fillRect(left,46,R-left,h-78);
    const head=gap?'Measured gap':'Fine link';
    const tail=gap?(z.ceiling===null?'Outside guarantee':'Error ceiling'):'Folded link';
    text(left,22,'●  '+head,teal,'left',12,w*.42);
    text(R,22,'●  '+tail,gap&&z.ceiling===null?rose:gold,'right',12,w*.42);
    for(let i=0;i<=4;i++){
      const x=X(duration*i/4),v=lo+(hi-lo)*i/4;
      line(x,46,x,h-32,'#88b7d026');
      line(left,Y(v),R,Y(v),'#88b7d01e');
      text(left-8,Y(v)+4,v.toFixed(2),dusk,'right',11);
      text(x,h-10,''+(3*i),dusk,'center',11);
    }
    if(!gap) {
      const y=Y(s.floor);
      c.fillStyle='#fa927a1a';c.fillRect(left,y,R-left,Math.max(0,h-32-y));
      line(left,y,R,y,'#ed976383');
      if(h>285)text(R-4,y-6,'Basin edge',rose,'right',11);
    }
    for(const t of s.jumps)line(X(t),44,X(t),h-32,'#e8c37d78');
    const draw=(fn,ink,width,ends)=>{
      c.lineWidth=width;c.strokeStyle=ink;c.lineJoin='round';c.beginPath();
      let first=true;
      for(let t=0;t<=s.tick;t++){
        const v=fn(s.line[t]);if(v===null)continue;
        if(first)c.moveTo(X(t),Y(v));else c.lineTo(X(t),Y(v));first=false;
      }
      c.stroke();
      const value=fn(s.line.at(-1));
      if(value===null||!ends)return;
      const x=X(s.tick),y=Y(value);
      const g=c.createRadialGradient(x,y,0,x,y,28);
      g.addColorStop(0,ink+'b0');g.addColorStop(1,ink+'00');
      dot(x,y,28,g);dot(x,y,6,ink);dot(x,y,2.5,'#fff');
      text(x+11,y+(ink===gold?-5:13),value.toFixed(3),ink,'left',w>480?15:11,right-12);
    };
    if(gap&&p.drive==='none'){
      c.setLineDash([3,5]);draw(r=>r[3],dusk,1.6,false);c.setLineDash([]);
      text(R-5,Y(z.baseline)-6,'Frozen control',dusk,'right',11);
    }
    const a=gap?r=>Math.abs(r[0]-r[1]):r=>r[0];
    const b=gap?r=>r[2]:r=>r[1];
    for(const [fn,ink] of [[a,teal],[b,gold]]){
      if(!gap||fn===a||z.ceiling!==null){
        draw(fn,ink+'0d',13);draw(fn,ink+'1d',6);draw(fn,ink,2.1,true);
      }
    }
  }};
}

export const healing={
  id:'healing',kind:'hybrid',title:'The healing margin',rate:20,end:duration,prepare,init,step,event,measure:observe,rows,renderer,
  question:'Can a fold correct its own mistakes?',
  lead:'Two descriptions begin slightly apart. Give the folded one a jolt. Watch whether they meet again.',
  views:[['links','Two links'],['error','Error ceiling'],['recovery','3D · recovery'],['rotors','3D · motion']],
  controls:[
    {id:'drive',label:'Residual forcing',options:[['oscillate','Wave'],['none','None'],['constant','Steady loss']],value:'oscillate',restart:true,help:'Only the fine description feels this extra drive. Choose None to isolate the initial error.'},
    {id:'strain',label:'Fraction of inward drift',min:0,max:1.8,step:.05,value:.8,restart:true,help:'At one or above, the inward drift at the boundary cannot strictly dominate the largest disturbance.'},
    {id:'bump',label:'Initial offset',min:0,max:.9,step:.05,value:.4,restart:true,help:'Added to the folded coupling at time zero.'},
    {id:'group',label:'Link geometry',options:[['U1','U(1) · circle'],['SU2','SU(2) · spin']],value:'U1',restart:true,help:'The two geometries have different response curves.'},
    {id:'r',label:'Coupling scale',options:[['6','6'],['7','7']],value:'6',restart:true,help:'The larger value reduces relaxation in the aligned learning law.'}
  ],
  actions:[{id:'disturb',label:'Jolt the fold',help:'Add 0.40 to the folded coupling. Begin a new comparison at this jump.'}],
  metrics:{
    gap:['Remaining gap','',5,'Distance between the two couplings.'],
    ceiling:['Error ceiling','',5,'Continuous-time bound, restarted after each jolt. Blank outside its hypotheses.'],
    margin:['Inward margin','',6,'Drift at the lower edge minus the maximum residual. Must be strictly positive.'],
    inside:['Stayed inside','',0,'One if neither numerical path has crossed below the lower edge so far.'],
    rate:['Contraction rate','',6,'Negative derivative of the drift at the lower edge.'],
    lower:['Basin edge','',5,'Lower edge of this contractive region, 72 percent of the positive fixed point.'],
    fine:['Fine link','',5,'The disturbed reference trajectory.'],coarse:['Folded link','',5,'The unforced reduced trajectory.'],
    baseline:['Imposed offset','',2,'Sum of the initial offset and later jolts without relaxation. Only an error control under zero residual.'],
    excess:['Worst excess','',9,'Largest numerical gap minus ceiling after any integration step, before a new jolt.'],
    time:['Model time','',2,'The duration of each numerical step is 0.002.'],step:['Substeps','',0,'Checked numerical integration steps.']
  },
  probe(s,p) {
    if(!s.valid)return s.outside?'The fine link has crossed the basin edge.':'The strict condition fails. A path may still stay inside.';
    const v=scaleData.basin.find(x=>x.group===p.group&&x.r===+p.r&&x.delta_mode===(p.drive==='constant'?'constant_negative':'oscillatory'));
    if(s.tick===duration&&!s.jumps.length&&p.strain===.8&&p.bump===.4&&p.drive!=='none')
      return 'Difference from LP-092 endpoint · '+Math.abs(observe(s).gap-v.final_abs_err).toExponential(2);
    return 'Readings follow the two live links. The two 3D charts are separate recorded comparisons.';
  },
  steps:[
    {title:'See what pulls them back',try:'Play through a jolt. Try None under Residual forcing. Open Error ceiling.',notice:'Both links are drawn toward the same equilibrium. With no fresh disturbance the dashed frozen control keeps the entire error.'},
    {title:'Break the condition',try:'Choose the Overload preset and watch the basin edge.',notice:'The fine link drops below it. The theorem only protects the paths when the boundary can push inward harder than the worst disturbance.'},
    {title:'Check the bigger world',try:'Compare 3D · recovery with 3D · motion. Each row is a mean over four seeds. U and S denote circle and spin, followed by grid size, block size and boundary.',notice:'In these runs adaptive links repaired a jolt better. Without a jolt the frozen systems tracked their own fine rotor motion more closely. Those are different tests.'}
  ],
  presets:[
    {title:'A pure jolt',params:{drive:'none'},view:'error',try:'Follow the gap beside the dashed control.',notice:'The disturbance dies away because no new error is entering.'},
    {title:'Overload',params:{drive:'constant',strain:1.8,r:'7'},try:'Find when the fine path crosses the boundary.',notice:'The bound is withheld from the start. A later crossing is a separate observation.'},
    {title:'Spin response',params:{group:'SU2',r:'7'},try:'Watch the same test on another geometry.',notice:'The response curve shifts the equilibrium and the inward margin.'}
  ],
  science:{
    principle:'A small error can fade if nearby states pull together. A persistent disturbance keeps adding new error. We can bound their combined effect on a single link when the alignment stays fixed and the disturbance is small enough.',
    equations:[{
      tex:String.raw`[[err|e(t)]]\le [[fade|q]]\,[[initial|e(0)]]+(1-[[fade|q]])\,\frac{[[size|\Delta]]}{[[mu|\mu]]}`,
      terms:{
        err:['Error now','e of t','The absolute difference between fine and folded link strengths.','state'],
        fade:['Remaining fraction','q','Exponential of negative mu times elapsed model time. It falls from one toward zero.','op'],
        initial:['Initial error','e of zero','Difference at the start, or just after the most recent jolt.','state'],
        size:['Forcing budget','capital delta','Maximum magnitude of the additional drift in the fine equation.','param'],
        mu:['Contraction rate','mu','How strongly the local dynamics squeeze trajectories together in this region.','struct']
      },note:'For the exact differential equation inside its hypotheses. At long times the ceiling tends to the forcing budget divided by the contraction rate. A new jolt restarts the clock.'}
    ],
    method:'EXP-LP-092 D1a. Alignment is fixed at 0.8 and the update rate is one. A bisection locates the nonzero equilibrium. Both paths use midpoint steps of 0.002 for 12 units of model time. We evaluate the Bessel ratios by series, check every step and display every 25th. In the separate D1b charts, each point is a four-seed mean. The recovery measure isolates the imposed coupling error. Motion compares each coarse model against its own fine reference with no jolt.',
    limits:'The proof bounds continuous scalar solutions under its derivative, alignment and basin assumptions. Discrete integration is checked numerically. The 3D comparison is empirical. It supplies no universal fidelity guarantee for folding matter into atoms or for arbitrary repeated changes of scale.',
    challenge:'Can an alignment that moves with the neighbouring rotors be given a sufficient error budget without forcing every block to remain fine?',
    proofs:[
      scaleProof('living_clr_basin_shadowing_u1_su2','Conditional scalar shadowing for aligned circle and spin learning dynamics.'),
      scaleProof('contractive_overlap_patch_shadowing_law','A general contraction and boundary condition for two differential equations on an overlap patch.'),
      localProof('enduring_budget','A discrete analogue. A recurrence stays below a cap when even a step from the cap fits inside it.')
    ],
    sources:[{label:'The scalar endpoints and all 3D seed rows',url:'/data/genesis/scale.json'}],
    links:[{label:'Try a changing boundary',url:'/genesis/?scene=handoff'}]
  }
};
