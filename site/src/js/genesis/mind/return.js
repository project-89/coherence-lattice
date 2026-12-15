// D8 is a finite replay of archived counts. The seven windows share
// histories. They are neither independent trials nor one continuous trace.
import {clamp,coreProof,source} from './garden.js';
import {layer,mint,lilac,rose,faint,moon,ink,glow,bead,dot,label,path} from './ink.js';

const windows=[
  ['return','Old rule returns'],['away','First reversal'],['hold','New rule holds'],
  ['stableA','Stable early'],['stableB','Stable late'],['sensor','Sensor loss'],['strategy','Misrouting']
];
const controls=[
  ['filter','Markov filter'],['erase','Erase at mute'],['self','D7 witness'],['cusum','Change detector'],
  ['delayed','Wait for support'],['label','Keep label'],['always','Always vote'],['raw','D7 disconnected'],
  ['recency','Direct recency'],['frozen','Frozen filter'],['stay','Always nominal']
];
const text=(options,key)=>options.find(([id])=>id===key)[1];
const fmt=x=>(x>0?'+':'')+String(x);
let data;
async function prepare(injected) {
  if(data)return;
  let file=injected;
  if(!file){
    const local=import.meta.url.includes('/src/js/');
    const url=new URL((local?'../../../../public/':'../../../')+'data/genesis/mind.json',import.meta.url);
    if(url.protocol==='file:') {
      const {readFile}=await import('node:fs/promises');
      file=JSON.parse(await readFile(url,'utf8'));
    } else {
      const response=await fetch(url);
      if(!response.ok)throw Error('D8 replay unavailable.');
      file=await response.json();
    }
  }
  if(file.schema!=='genesis.mind/1'||file.D8?.encounters!==24)throw Error('Unknown D8 replay.');
  data=file.D8;
}

function trace(key,policy){
  const {correct,switches}=data.windows[key][policy];
  const history=[0];
  for(let i=0;i<correct.length;i++)history.push(history[i]+correct[i]-data.switchCost*switches[i]);
  return history;
}

export function difference(key,comparison) {
  const base=trace(key,comparison);
  return trace(key,'retain').map((v,i)=>v-base[i]);
}

function aggregate(arm) {
  return windows.reduce((sum,[k])=>sum+trace(k,arm).at(-1),0);
}

function course(c,w,h,s,p) {
  const x0=w*.12,x1=w*.934,top=h*.168,bottom=h*.802;
  const f=clamp(w*.018,10,14);
  const values=difference(p.window,p.control);
  const hi=Math.max(...values),lo=Math.min(...values),span=Math.max(1,hi-lo);
  const at=t=>x0+(x1-x0)*t/24,y=v=>bottom-(bottom-top)*(v-lo)/span;
  const baseline=y(0);
  const mark=values[s.i];
  const color=mark>=0?mint:rose;
  const labelWidth=f*.62*17;
  label(c,text(windows,p.window),x0,h*.076,moon,f,'left');
  if(x1-x0>labelWidth+f*9) label(c,'Net points',x1,h*.076,faint,f,'right');
  for(const k of [0,4,8,12,16,20,24]){
    path(c,[[at(k),top],[at(k),bottom]],faint,.18,.7);
    label(c,String(k),at(k),bottom+1.65*f,faint,f-1);
  }
  const gap=span<=2?1:span<10?2:span<25?5:span<=60?10:span<110?20:span<=300?50:span<=600?100:200;
  for(let n=Math.ceil(lo/gap);n<=Math.floor(hi/gap);n++) {
    const v=gap*n;
    path(c,[[x0,y(v)],[x1,y(v)]],faint,n===0?.83:.18,n===0?1.15:.67);
    label(c,fmt(v),x0-9,y(v),faint,f-1,'right');
  }
  const points=values.map((v,i)=>[at(i),y(v)]);
  for(let j=1;j<=24;j++){
    const v=values[j],sign=v>=0?mint:rose;
    const [x,yy]=points[j],lx=points[j-1][0];
    const gradient=c.createLinearGradient(x,yy,x,baseline===yy?yy+1:baseline);
    gradient.addColorStop(0,ink(sign,j<=s.i?.4:.11));
    gradient.addColorStop(1,ink(sign,.015));
    c.fillStyle=gradient;
    c.fillRect(x-(x-lx)*.42,baseline,(x-lx)*.84,yy-baseline);
    const a=points[j-1];
    path(c,[a,points[j]],sign,j<=s.i?.92:.29,1.66);
    dot(c,x,yy,1.97,sign,j<=s.i?.86:.37);
  }
  const [x,yy]=points[s.i];
  path(c,[[x,top],[x,bottom]],moon,.63);
  glow(c,x,yy,f*4,color,.19);
  bead(c,x,yy,f*.34,color);
  label(c,'Encounter',w/2,h*.953,faint,f-1);
}

function balance(c,w,h,s,p) {
  const f=clamp(Math.min(w*.026,h*.047),10,14);
  const x0=Math.max(w*.276,11*f),end=w-Math.max(w*.126,5.5*f),x=(x0+end)/2;
  const deltas=windows.map(([k])=>difference(k,p.control)[24]);
  const max=Math.max(1,...deltas.map(Math.abs));
  const row=h*.101;
  const top=.138*h;
  path(c,[[x,top-.48*row],[x,top+6.52*row]],faint,.59,.88);
  for(let i=0;i<windows.length;i++) {
    const [k,title]=windows[i];
    const y=top+i*row,v=deltas[i],color=v>=0?mint:rose;
    const left=w*.044;
    if(p.window===k){c.fillStyle=ink(color,.08);c.fillRect(0,y-row*.46,w,row*.92);}
    label(c,title,left,y,p.window===k?moon:faint,f,'left');
    const dx=v/max*(end-x);
    path(c,[[x0,y],[end,y]],faint,.16,.77);
    path(c,[[x,y],[x+dx,y]],color,.32,f*.56);
    path(c,[[x,y],[x+dx,y]],color,.97,1.22);
    bead(c,x+dx,y,2.43,color);
    label(c,fmt(v),w*.956,y,color,f,'right');
  }
  const all=deltas.reduce((a,b)=>a+b,0);
  path(c,[[w*.044,h*.817],[w*.956,h*.817]],faint,.48);
  label(c,'Net over all windows',w*.044,h*.901,moon,f,'left');
  label(c,fmt(all),w*.956,h*.901,all>=0?mint:rose,f,'right');
}

export default {
  id:'return',title:'When a rule returns',question:'Is an old rule worth keeping?',
  lead:'Replay the return of an old rule, then count the cost of changing away from it.',
  kind:'replay',accent:lilac,rate:2,end:23,
  controls:[
    {id:'window',label:'Window',options:windows,value:'return',
      help:'Choose a measured window from matched histories. Early and late refer to the stable branch.'},
    {id:'control',label:'Compare with',options:controls,value:'filter',
      help:'Subtract the chosen policy from the reversible witness. Above zero favors the witness.'}
  ],
  actions:[{id:'last',label:'Full window',help:'Reveal the cumulative gap over all 24 encounters.'},
    {id:'first',label:'First encounter',help:'Read the first of 24 encounters.'}],
  views:[['trace','Point gap'],['total','All windows']],
  point:'Tap the trace to read a particular encounter. The comparison view always shows complete windows.',
  presets:[
    {title:'Familiar again',params:{window:'return',control:'filter'},
      try:'Follow the first four encounters.',notice:'Most of the return advantage appears near the beginning.'},
    {title:'The cost of changing',params:{window:'away',control:'filter'},
      try:'Compare the first reversal with the return.',notice:'The loss going away outweighs the return gain.'},
    {title:'A misleading shortcut',params:{window:'return',control:'frozen'},
      try:'Look at the frozen filter when the original rule returns. Then open All windows.',notice:'A policy that stays with the old rule can look excellent in just this window.'}
  ],
  steps:[
    {title:'Read the sign',try:'Select Old rule returns and compare with the Markov filter.',notice:'Each step adds the difference in net points across 64 worlds. A positive total favors retaining the old evidence.'},
    {title:'Change the story',try:'Choose First reversal, then Full window.',notice:'The earlier evidence slowed the switch to the new rule.'},
    {title:'Check the full cost',try:'Open All windows. Compare erasure and the Markov filter.',notice:'Both controls matched each other on return. The reader with a memory still lost overall to the filter.'}
  ],
  science:{
    principle:'Story Emerging from the Data · Keeping early evidence helped when the old rule returned. The first change cost more than the return saved. Across all seven windows a Markov filter earned 18 more points.',
    equations:[
      {tex:'[[net|G_n]]=\\sum_{t=1}^{n}\\left([[correct|C_t]]-\\tfrac14[[switch|S_t]]\\right)',
        terms:{net:['Net points','G sub n','Reward through encounter n, summed across 64 worlds.','state'],
          correct:['Correct actions','C sub t','How many worlds produced the right action.','state'],
          switch:['Mode changes','S sub t','How many worlds changed measurement mode. Each switch costs one quarter point.','state']},
        note:'The trace subtracts the comparison policy’s running net from the reversible witness’s running net.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · Core D8 living body. One outside contradiction halves the stored vote. A second silences it. Two supports can restore it. Each of 64 seeds supplies seven aligned 24-encounter windows on matched branches. The common first reversal counts once. Counts are rebuilt from the archived rows and checked against every published window total.',
    limits:'Honest null on the full claim. Four of 18 required tests failed. A cache of four scores reproduced every decision. No arm could abstain. The windows share worlds, and several windows come from alternative futures. The plots preserve those separate settings. No garden run contributes a score here.',
    challenge:'Could a reader beat the filter across fresh changes and returns when both get the same measurements? Test whether four cached scores still recover its actions.',
    proofs:[coreProof('reflection/d8/D8Proof.lean','Coherence.D8.two_supports',
      'After two contradictions and two supports, the retained integer gate restores the vote and the erased gate stays empty, for the same supplied scores.')],
    sources:[source],links:[{label:'From a sensation to a later choice',url:'/mind/sections/04-living-mind-arch.html'}]
  },
  prepare,
  init(){return {i:1};},
  step(s){s.i=Math.min(24,s.i+1);},
  event(s,p,e){
    if(e.id==='point'&&e.view==='trace')s.i=clamp(Math.round((e.x-.12)*24/.814),1,24);
    if(e.id==='first')s.i=1;
    if(e.id==='last')s.i=24;
  },
  measure(s,p) {
    const a=trace(p.window,'retain')[s.i], b=trace(p.window,p.control)[s.i];
    return {gap:a-b,all:aggregate('retain')-aggregate(p.control),encounter:s.i,retained:a,base:b,
      delay:data.windows[p.window].retain.delay/data.worlds,baseDelay:data.windows[p.window][p.control].delay/data.worlds};
  },
  metrics:{
    gap:['Point gap','',2,'Running difference in the selected window. Positive favors the reversible witness.'],
    all:['All windows','',2,'Full seven-window difference at 24 encounters.'],
    encounter:['Encounter','',0,'Index within the selected aligned window.'],
    retained:['With memory','',2,'Running net of the reversible witness.'],
    base:['Comparison','',2,'Running net of the selected policy.'],
    delay:['Memory delay','',2,'Mean index from zero to three consecutive prescribed modes. A miss counts as 24. Full window.'],
    baseDelay:['Control delay','',2,'Same mean delay in the selected policy. Full window.']
  },
  probe(s,p) {
    const total=difference(p.window,p.control)[24];
    return text(windows,p.window)+' · '+fmt(total)+' points over all 24 encounters against '+text(controls,p.control)+'.';
  },
  beat(s,p){
    if(s.i<24)return {};
    const delta=difference(p.window,p.control)[24];
    const lead=delta===0?'Both policies tied in this window.':
      'The memory scored '+Math.abs(delta)+' points '+(delta>0?'above ':'below ')+text(controls,p.control)+' in this window.';
    return {lead:lead+' Open All windows to check the total.'};
  },
  rows(s,p) {
    return {columns:['Window','Encounter','Memory correct','Memory changes',p.control+' correct',p.control+' changes','Running gap'],
      rows:windows.flatMap(([k])=>{
        const m=data.windows[k], d=difference(k,p.control);
        return m.retain.correct.map((v,i)=>[k,i+1,v,m.retain.switches[i],m[p.control].correct[i],m[p.control].switches[i],d[i+1]]);
      })};
  },
  renderer:canvas=>layer(canvas,(c,w,h,s,p,info)=>{
    if(info.view==='total')balance(c,w,h,s,p);
    else course(c,w,h,s,p);
  })
};
