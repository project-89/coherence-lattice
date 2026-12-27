import {pixels} from '../gl.js';
import {theorem} from './response.js';
import {loadData} from '../spacetime/shared.js';

let records;
async function prepare(){records??=await loadData('genesis/awareness.json');}
const source={label:'Synthetic test masks and passive aggregate table',url:'/data/genesis/awareness.json'};
const ink='#e0e3df',dim='#92a9bc',tea='#74dfc7',warm='#ffc683',alarm='#fa927b';
function art(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  return {
    c,
    begin(info){
      const d=pixels(canvas,info);
      c.setTransform(d,0,0,d,0,0);
      c.fillStyle='#040b14';c.fillRect(0,0,info.width,info.height);
    },
    label(t,x,y,color=dim,align='left',size=12,maxW=500) {
      c.textAlign=align;c.textBaseline='middle';
      c.font=size>17?size+'px "Newsreader Variable",serif':size+'px "Inter Variable",sans-serif';
      c.fillStyle=color;c.fillText(t,x,y,maxW);
    },
    circle(x,y,r,fill) {
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
    },
    line(x,y,X,Y,color,thick=1) {
      c.strokeStyle=color;c.lineWidth=thick;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    }
  };
}
const names=[
  'Compression complexity','Spectral slope','Branching','Chaos at 6 Hz','Chaos at 13 Hz',
  'Fluctuating order','Lagged synchrony','Direction of time','Envelope asymmetry','Component asymmetry',
  'Local dimension','Graph curvature','Return visits','Alpha order','Alpha phase lock','Alpha lag'
];
const nulls=['Spectrum matched','Bursts matched','Linear time model'];
function active(s,p){return s.selected??p.measure-1;}
function selection(s,p){
  const v=records.human[active(s,p)],control=v.controls[+p.control];
  return {raw:v.raw,wake:control.wakeGap,rem:control.remGap,cleared:+v.survives,
    survivors:records.human.reduce((sum,r)=>sum+Number(r.survives),0)};
}
function passiveArt(canvas) {
  const {begin,label,circle,line,c}=art(canvas);
  return {
    draw(s,p,info) {
      const {width:w,height:h}=info;
      begin(info);
      const n=active(s,p),r=records.human[n],d=r.controls[+p.control];
      const width=Math.min(830,w*.86), left=(w-width)/2;
      const intro=h>.8*w||h>340;
      const top=intro?Math.min(h*.13,65):22;
      const size=Math.min(33,w*.057);
      label(names[n],w/2,top,ink,'center',size);
      if(intro)label(nulls[+p.control]+' control',w/2,top+29,dim,'center',12);
      const bars=info.view==='raw'?[
        ['Wake',r.wake],['Deep sleep',r.deep],['REM',r.rem]
      ]:[['Raw wake − deep sleep',r.raw],['Wake gap after control',d.wakeGap],['REM gap after control',d.remGap]];
      const bound=Math.max(...bars.map(([_,v])=>Math.abs(v)),.00000001);
      const base=top+(intro?65:39);
      const dy=Math.max(30,(h-60-base)/3);
      const map=v=>w*.5+width*.485*v/bound;
      for(let i=0;i<bars.length;i++){
        const [name,v]=bars[i],y=base+i*dy;
        const color=[ink,tea,warm][i];
        const z=map(v),pos=y+Math.min(dy*.33,29);
        label(name,left,y,color,'left',Math.min(14,w*.033));
        label(Number(v.toPrecision(4)).toString(),left+width,y,color,'right',12);
        line(left,pos,left+width,pos,'#263d4c');
        line(w*.5,pos-6,w*.5,pos+6,dim);
        line(w*.5,pos,z,pos,color,2.2);
        c.shadowColor=color;c.shadowBlur=10;circle(z,pos,4,color);c.shadowBlur=0;
      }
      const x=w*.5,spacing=Math.min(20,w*.049);
      for(let j=0;j<16;j++)circle(x+(j-7.5)*spacing,h-37,n===j?4.8:2.75,
        n===j?ink:records.human[j].wakeOnly?warm:'#304956');
      label('No candidate cleared all tests',x,h-14,dim,'center',12);
    }
  };
}
export const passive={
  id:'passive',title:'A beautiful false lead',question:'Can a still picture fool us?',
  lead:'Compare a visible difference with what survives a control. Change which parts of the recording the control preserves.',
  kind:'replay',prepare,end:15,rate:1,autoplay:false,accent:'#ffc683',
  controls:[
    {id:'measure',label:'First candidate',value:2,min:1,max:16,step:1,restart:true,help:'The sixteen measures use different units. Compare bars only within one candidate.'},
    {id:'control',label:'Matched control',value:'1',options:nulls.map((x,j)=>[String(j),x]),help:'Subtract a baseline preserving a particular property of the signal.'}
  ],
  init:()=>({selected:null,t:0}),
  step(s,p){s.t++;s.selected=(p.measure-1+s.t)%16;},
  event(s,p,e){if(e.id==='slope')s.selected=1;else if(e.id==='complex')s.selected=0;},
  measure:selection,renderer:passiveArt,
  actions:[{id:'slope',label:'Spectral slope',help:'The one wake-only survivor.'},{id:'complex',label:'Complexity',help:'Inspect the compression measure.'}],
  views:[['test','With controls'],['raw','Raw means']],
  metrics:{
    raw:['Raw wake gap','',6,'Mean wake minus deep-sleep difference. Units depend on the candidate.'],
    wake:['Corrected wake gap','',6,'Difference between the two excesses above the selected surrogate.'],
    rem:['Corrected REM gap','',6,'REM minus deep-sleep excess.'],
    cleared:['Cleared all tests','',0,'One if the selected candidate passed the archived full criterion, zero otherwise.'],
    survivors:['Across the archive','of 16',0,'Total candidate measures that passed the complete test across all required controls.']
  },
  probe(s,p) {
    const r=records.human[active(s,p)];
    return `${names[active(s,p)]} (${r.name}). ${r.wakeOnly?'This candidate cleared the weaker wake comparison only.':'The registered wake-only and complete criteria did not pass.'}`;
  },
  rows(s,p){return {columns:['candidate','control','wake','deep','rem','wake_gap','rem_gap','survivor'],
    rows:records.human.map(r=>[r.name,nulls[+p.control],r.wake,r.deep,r.rem,r.controls[+p.control].wakeGap,r.controls[+p.control].remGap,+r.survives])};},
  steps:[
    {title:'Start with a tempting difference',try:'Choose Complexity, then Raw means.',notice:'A gap between two averages is a starting observation.'},
    {title:'Ask what else could explain it',try:'Use With controls. Preserve bursts, then try a linear model.',notice:'A difference already explained by the surrogate is weak evidence for a new mechanism.'},
    {title:'Keep the failure',try:'Select Spectral slope and include REM.',notice:'The archival wake-only result did not meet the complete test. All sixteen original candidates remain visible.'}
  ],
  science:{
    principle:'A pattern associated with two conditions can reflect their ordinary rhythms, their bursts or their linear correlations. Comparing each signal with a matched surrogate asks what the pattern adds.',
    equations:[{tex:String.raw`[[gap|G]]=([[wake|W]]-[[twin|W_0]])-([[sleep|D]]-[[stwin|D_0]])`,
      terms:{gap:['Remaining gap','G','Difference left after subtracting each matched control.','op'],
        wake:['Wake','W','Observed waking value.','state'],twin:['Wake surrogate','W zero','Matched reference for the wake condition.','struct'],
        sleep:['Deep sleep','D','Observed value in stage N3.','state'],stwin:['Deep sleep surrogate','D zero','Matched reference for the N3 condition.','struct']},
      note:'Repeat with REM in place of wake. The bars are descriptive group means. The full verdict also uses the archived tests.'}],
    method:'Historical NHD-REM aggregate replay. The ANPHY-Sleep discovery subset used twelve participants and eight channels. N1 uses phase surrogates, N2 retains the slow burst envelope and N3 uses a fitted vector autoregression. Selecting another candidate changes units and the horizontal scale. Horizontal centre is zero. Each playback step moves to a different measure.',
    limits:'Unresolved / not formally fired · F3 passive-static. None of sixteen candidates cleared the full screen, but this historical NHD-REM reanalysis reused cached discovery data with no separate preregistration and a single-seed toy power arm, so it does not formally fire F3. No individual record or held-out cohort is included. The result has no diagnostic use.',
    challenge:'Which apparent distinctions shrink when bursts are preserved? What evidence would an active, causal test need to add?',
    proofs:[theorem('pcist_snr_monotone_nonincreasing_in_baseline_sd','A separate warning about comparison design. Increasing baseline spread can only reduce the specified signal-to-noise ratio.')],
    sources:[source],links:[{url:'/research/',label:'Follow the open research'}]
  }
};

const tests=[
  ['loops','Sustained loops','A response that persists after the input ends.'],
  ['complex','Late differentiation','A varied late pattern under a common baseline.'],
  ['steering','Two-way influence','Prediction, steering and return through the body.'],
  ['order','Interaction order','A corrected response to the order of two probes.'],
  ['path','Also require path skill','Extra comparison only. The protocol keeps path competence separate.']
];
const labels=['Nominal','Low rate','High rate','Weak, noisy','Slow, high gain','Linear loop','Locked surge','One mode',
  'One-way path','Linear critical','No self loop','Read-only','Limit cycle','Suppressed','Synchronized','Pink noise'];
const bitMask=p=>tests.reduce((sum,[key],i)=>sum+(p[key]?1<<i:0),0);
const chosen=(p,j)=>((bitMask(p)>>j)&1)!==0;
const passes=(v,p)=>(v&bitMask(p))===bitMask(p);
function stats(s,p) {
  const group=records.synthetic[s.focus],n=bitMask(p);
  let hits=0,wrong=0,missed=0;
  for(const item of records.synthetic)for(const value of item.mask){
    const yes=(value&n)===n;
    if(item.positive){if(yes)hits++;else missed++;}
    else if(yes)wrong++;
  }
  return {hits,wrong,missed,selected:group.mask.filter(m=>(m&n)===n).length};
}
function controlsOnly(id){
  return Object.fromEntries(tests.map(([key])=>[key,key===id]));
}
function masksArt(canvas) {
  const {begin,label,c,circle}=art(canvas);
  function layout(w,h){
    const sw=Math.min(w-16,870), x=(w-sw)*.5, y=h>320?59:36;
    const pad=Math.min(142,sw*.275);
    const dy=Math.min(30,(h-y-28)/16);
    return {x,y,sw,pad,dx:(sw-pad)/20,dy};
  }
  return {
    pick(x,y,info){
      const r=layout(info.width,info.height);
      const j=Math.floor((y*info.height-r.y)/r.dy);
      return j<0||j>=16?null:{x:(j+.5)/16,y:.5};
    },
    draw(s,p,info) {
      const {width:w,height:h,view}=info;
      const {x,y,sw,pad,dx,dy}=layout(w,h);
      begin(info);
      const totals=stats(s,p);
      const name=bitMask(p)===15?'All four':bitMask(p)===0?'No filter':'Your filter';
      const summary=`${name}   ·   ${totals.hits} / 100 targets    ·   ${totals.wrong} / 220 decoys`;
      label(summary,w/2,y*.44,ink,'center',Math.min(18,Math.max(12,w*.016)),sw);
      for(let l=0;l<16;l++){
        const a=records.synthetic[l],row=y+dy*(l+.5);
        if(s.focus===l){
          c.fillStyle='#1c3347';c.fillRect(x,row-dy*.5,sw,dy);
        }
        label(labels[l],x+4,row,s.focus===l?ink:dim,'left',Math.min(13,dy*.72),pad-10);
        for(let k=0;k<a.mask.length;k++) {
          const mask=a.mask[k],ok=passes(mask,p), px=x+pad+(k+.5)*dx;
          const color=ok?a.positive?tea:alarm:a.positive?warm:'#263b4c';
          const r=Math.min(dx,dy)*.285;
          if(view==='parts') {
            for(let j=0;j<4;j++){
              c.fillStyle=mask&(1<<j)?(chosen(p,j)?tea:dim):chosen(p,j)?alarm:'#243947';
              c.fillRect(px+(j-2)*r*.74,row-r,r*.65,r*2);
            }
          }else{
            if(ok){c.shadowColor=color;c.shadowBlur=5;}
            circle(px,row,r,color);c.shadowBlur=0;
          }
        }
      }
      label(view==='parts'?'Loop · Late variety · Two-way · Order':'Mint hits · Gold misses · Red decoy hits',w/2,h-11,dim,'center',11,w-14);
    }
  };
}

export const decoys={
  id:'decoys',title:'The decoy test',kind:'replay',question:'Which systems can fool the test?',
  lead:'Each light is one archived simulation. Remove a condition and watch which decoys slip through.',
  point:'Select any row to inspect its outcomes.',prepare,init:()=>({focus:3}),rate:1,end:15,autoplay:false,
  step(s){s.focus=(s.focus+1)%16;},event(s,p,e){if(e.id==='point')s.focus=Math.min(15,Math.floor(e.x*16));},
  measure:stats,renderer:masksArt,accent:'#84dfcc',
  controls:tests.map(([id,label,help],j)=>({id,label,help,value:j!==4})),
  views:[['mask','Outcomes'],['parts','Four tests']],
  presets:[
    {title:'Keep only loops',params:controlsOnly('loops'),try:'Count the red points.',notice:'A persistent response by itself is common among these decoys.'},
    {title:'Remove late variety',params:{complex:false},try:'Compare with all four.',notice:'This was never the only test excluding a run in this battery.'},
    {title:'The registered rule',params:{},try:'Inspect the weak, noisy targets.',notice:'Two targets are missed. This is a synthetic design test.'}
  ],
  metrics:{hits:['Targets accepted',' / 100',0,'Designed positive cases passing your selected criteria.'],
    wrong:['Decoys accepted',' / 220',0,'Synthetic negative cases that pass anyway.'],
    missed:['Targets missed',' / 100',0,'Synthetic positives rejected.'],
    selected:['This row',' / 20',0,'Number of selected seeds accepted.']},
  probe(s,p){const r=records.synthetic[s.focus];return `${r.model} · ${r.positive?'designed target':'synthetic decoy'}. ${stats(s,p).selected} of 20 accepted. ${bitMask(p)===15?'Frozen rule.':'Exploratory rule.'}`;},
  rows(s,p){return {columns:['condition','seed','target',...records.bits,'accepted'],rows:
    records.synthetic.flatMap(a=>a.mask.map((m,j)=>[a.model,records.seeds[j],+a.positive,...records.bits.map((_,k)=>(m>>k)&1),+passes(m,p)]))};},
  steps:[
    {title:'Try a tempting criterion',try:'In Learn choose Keep only loops.',notice:'Many designed decoys show persistent motion.'},
    {title:'Look for unique information',try:'Turn every primary condition back on. Drop only Late differentiation.',notice:'On this battery the verdict does not change. That is an important limitation.'},
    {title:'Seek a counterexample',try:'Turn on path skill, then inspect the noisy targets.',notice:'Solving a task and having a particular internal organization are distinct questions.'}
  ],
  science:{
    principle:'Before applying a proposed test to anything unfamiliar, try to fool it with systems whose construction you know. Each condition here excludes a different possibility. You can take them apart and count the consequences.',
    equations:[{tex:String.raw`[[all|P]]=[[loop|L]]\land[[variety|C_{\mathrm{late}}]]\land[[self|S]]\land[[order|F]]`,
      terms:{all:['All four','P','True only if every condition passes for the same simulation.','op'],
        loop:['Re-entry','L','Spectral check for sustained late motion after a stimulus.','state'],
        variety:['Late variety','C late','Pattern complexity using a shared reference baseline.','state'],
        self:['Closed influence','S','The self-model channel must predict, steer and receive an effect back through the body.','struct'],
        order:['Order','F','Two-site order contrast with independent noisy splits.','state']},
      note:'The separate path-order competence axis is an optional comparison here. It is outside the registered conjunction.'}],
    method:'Frozen protocols-v0.9 synthetic calibration. Each row holds twenty seeds from 200 to 219. The first five rows are designed targets and the rest decoys. The view re-counts actual pass masks. No filter accepts every run by vacuous conjunction. Four tests shows one tick per primary condition in each cell, in the order shown. Grey indicates an unselected test.',
    limits:'Preliminary / exploratory · The target label describes constructed mechanisms. It carries no assertion about experience. The archived four-way rule accepts 98 of 100 targets and zero of 220 decoys. Removing late complexity alone gives the same counts. Noise-sensitive loop estimates and finite delay rank are known weaknesses. No diagnostic use.',
    challenge:'Design a decoy that passes all four conditions and explain why your example matters. Test it on fresh runs, preserving the frozen criteria.',
    sources:[source],links:[{url:'/research/',label:'Explore open questions'},{url:'/contribute/',label:'Propose a new control'}],proofs:[]
  }
};
