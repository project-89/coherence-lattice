import {TAU,garden,evolve,contact,order,inputs,flip,cueControl,angleControl,
  frozenControl,proof,clamp,source,carryNote} from './garden.js';
import {layer,sun,rain,mint,moon,lilac,faint,ink,bead,glow,dot,path,label,softPath} from './ink.js';
import {bloom} from './bloom.js';

const rates=Array.from({length:6},(_,b)=>3**(-b));
const windowEnd=243;
const logSpan=Math.log1p(windowEnd);
const timeX=t=>Math.log1p(Math.min(windowEnd,t))/logSpan;
const factors=(rate,spin,age)=>{
  const r=Math.exp(-rate*age), a=spin*age;
  return [r*Math.cos(a),r*Math.sin(a)];
};

// Two unit-vector strikes. Four real components per band (two complex
// channels). No division by a vanishing oscillator amplitude.
export function bells(p,age) {
  const [u,v]=inputs(p.cue,p.angle);
  return rates.map(rate=>{
    const spin=p.rotate ? 3*Math.PI*rate/4 : 0;
    const [x,y]=factors(rate,spin,age+p.gap), [a,b]=factors(rate,spin,age);
    const re=u[0]*x+v[0]*a, im=u[0]*y+v[0]*b;
    const re2=u[1]*x+v[1]*a, im2=u[1]*y+v[1]*b;
    return {rate,spin,re,im,re2,im2,X:re-im2,Y:im+re2};
  });
}

function receive(s,p) {
  const signal=bells(p,s.age);
  let x=0,y=0;
  for(const b of signal){x+=b.X; y+=b.Y;}
  evolve(s.body,p.frozen,Math.atan2(y,x),0,.06,Math.hypot(x,y)/12);
}

function wait(s,p,n){
  for(let i=0;i<n;i++){s.age++;receive(s,p);}
}

export function readBells(s,p) {
  const ab=bells(p,s.age),ba=bells({...p,cue:flip(p.cue)},s.age);
  let power=0, gap=0;
  for(let i=0;i<6;i++)for(const k of ['re','im','re2','im2']){
    power+=ab[i][k]**2;
    gap+=(ab[i][k]-ba[i][k])**2;
  }
  return {gap:Math.sqrt(gap/6),echo:Math.sqrt(power/6),age:s.age,
    slow:(Math.cos(ab[4].spin*p.gap)+Math.cos(ab[5].spin*p.gap))/2,order:order(s.body)};
}

const colors=[sun,'#f69c86','#dda3ee',lilac,rain,mint];

function logGrid(c,w,h,from,to,y,font) {
  for(const age of [0,2,8,32,128,243]){
    if(w<500 && age===128)continue;
    const x=from+(to-from)*timeX(age);
    path(c,[[x,h*.07],[x,y]],faint,.13,.7);
    label(c,String(age),x,y+font*1.1,faint,font-1);
  }
}

// A bank of projected damped spirals. The transverse radius and signed
// height are the complex projection z₁ + i z₂, with a logarithmic time axis.
function field(c,w,h,s,p) {
  const f=clamp(w*.019,10,14);
  const start=Math.max(f*3.7,w*.085),end=w-Math.max(f*2.2,w*.049);
  const span=end-start;
  const row=h*.134,base=h*.107;
  const selected=s.age<=windowEnd ? bells(p,s.age) : null;
  const origin=bells(p,0);
  const xAt=t=>start+span*timeX(t);
  const cursor=xAt(s.age);
  const m=clamp(Math.floor(span/4),90,290);
  const count=w>680 ? 14 : 9;
  glow(c,w*.33,h*.46,h*.69,lilac,.072);
  glow(c,w*.69,h*.66,h*.5,rain,.073);
  logGrid(c,w,h,start,end,h*.87,f);
  for(let i=0;i<6;i++){
    const z=origin[i],color=colors[i],y=base+row*i;
    const active=s.band===i;
    const amplitude=row*.285;
    if(active&&selected)glow(c,cursor,y,row*2.1,color,.26,.33);
    label(c,String(i+1),start-f*1.5,y,color,f+1,'center',600);
    path(c,[[start,y],[end,y]],color,.24,.7);
    const samples=[];
    for(let j=0;j<=m;j++){
      const t=Math.expm1(logSpan*j/m);
      const [a,b]=factors(z.rate,z.spin,t);
      samples.push([start+span*j/m,amplitude*(a*z.X-b*z.Y),amplitude*(b*z.X+a*z.Y)]);
    }
    c.save();
    c.globalCompositeOperation='lighter';
    const projected=(x,u,v,beta)=>[x+.31*(u*Math.sin(beta)+v*Math.cos(beta)),y-u*Math.cos(beta)+v*Math.sin(beta)];
    for(let k=0;k<count;k++){
      const a=k/count*TAU;
      const points=samples.map(([x,u,v])=>projected(x,u,v,a));
      path(c,points,color,.13+(active?.12:0),.65);
      if(k===0) {
        path(c,points,color,.2,3.3);
        path(c,points,color,.8,1.05);
      }
    }
    for(let j=0;j<m;j+=3){
      const [x,u,v]=samples[j];
      const radius=Math.hypot(u,v);
      if(radius<1)continue;
      c.beginPath();
      c.ellipse(x,y,radius*.31,radius,0,0,TAU);
      c.strokeStyle=ink(color,.108);
      c.lineWidth=.72;
      c.stroke();
    }
    c.restore();
    if(selected){
      const pos=projected(cursor,amplitude*selected[i].X,amplitude*selected[i].Y,0);
      path(c,[[cursor,y],pos],moon,.42,.78);
      bead(c,...pos,active?3.8:2.42,color);
    }
    for(const t of [0,1,2,4,8,16,32,64,128,243]) {
      const [a,b]=factors(z.rate,z.spin,t);
      const at=projected(xAt(t),amplitude*(a*z.X-b*z.Y),amplitude*(b*z.X+a*z.Y),0);
      dot(c,...at,.97,moon,.89);
    }
  }
  if(selected)path(c,[[cursor,h*.055],[cursor,h*.861]],moon,.49,.79);
  label(c,'Onsets after the pair',w/2,h*.965,moon,f-1);
}

function turns(c,w,h,s,p) {
  const from=w*.097,to=w*.91,base=h*.49,H=h*.294,f=clamp(w*.019,10,14);
  const x=t=>from+(to-from)*t/162, y=v=>base-v*H;
  for(const t of [0,65,129,162]){
    path(c,[[x(t),y(-1)],[x(t),y(1)]],faint,.37);
    label(c,String(t),x(t),y(-1)+f*1.46,faint,f);
  }
  for(const k of [-1,0,1]){
    path(c,[[from,y(k)],[to,y(k)]],faint,k===0?.63:.33);
    label(c,String(k),from-10,y(k),faint,f-1,'right');
  }
  path(c,[[x(p.gap),y(-1)],[x(p.gap),y(1)]],moon,.66);
  for(const b of [4,5]){
    const f0=p.rotate ? 3*Math.PI*rates[b]/4 : 0;
    const pts=Array.from({length:163},(_,j)=>[x(j),y(Math.cos(j*f0))]);
    softPath(c,pts,colors[b],1.65);
    bead(c,x(p.gap),y(Math.cos(p.gap*f0)),4.3,colors[b]);
    label(c,'Bell '+(b+1),w*(b===4?.33:.67),h*.092,colors[b],f);
  }
  label(c,'Onsets apart',w/2,h*.931,moon,f);
}

export default {
  id:'bells',title:'Phase bells',question:'How long does order last?',
  lead:'Change the spacing of two strikes and watch six echoes unwind at different rates.',
  kind:'model',accent:lilac,rate:5,autoplay:false,accepts:['pulse','garden'],
  controls:[
    {id:'gap',label:'Onsets apart',min:0,max:162,step:1,value:65,help:'Number of clock intervals between signals. Zero means simultaneous.'},
    {...cueControl,help:'Exchange the earlier and later strikes. The two inputs keep their original directions.'},
    {...angleControl,advanced:true},
    {id:'rotate',label:'Turn each bell',value:true,advanced:true,help:'Switch off for a decay-only control. Unequal ages can still identify the order.'},
    frozenControl
  ],
  actions:[
    {id:'short',label:'Wait 8',help:'Advance the bank and the receiving ring eight intervals.'},
    {id:'long',label:'Wait 64',help:'Advance the bank and the receiving ring 64 intervals.'},
    {id:'strike',label:'Strike pair',help:'Begin the selected two strikes again. Keep the living receiver.'}
  ],
  point:'Tap an echo row to read that band. Other views keep the selected band.',
  views:[['field','Echo field'],['turns','Slow pair'],['ring','Receiver']],
  presets:[
    {title:'Two slow clocks',params:{gap:65},try:'Open Slow pair and increase the spacing to 129.',notice:'The mean cosine in the two slowest bands crosses from positive to negative.'},
    {title:'One simultaneous chord',params:{gap:0},try:'Reverse the weather.',notice:'With no time between strikes the bank cannot distinguish their order.'},
    {title:'Decay alone',params:{rotate:false,gap:9},try:'Wait eight intervals.',notice:'Two unequal ages can still leave distinct magnitudes when rotation stops.'}
  ],
  steps:[
    {title:'Read across the field',try:'Press Play or Wait 8. Watch the bright sampling line.',notice:'Elapsed time runs left to right on a log scale. Fast bells fade near the left edge. Slow bells keep turning.'},
    {title:'Take away the gap',try:'Set Onsets apart to zero, then reverse the weather.',notice:'The order gap compares both orders at the same age. It vanishes for simultaneous strikes.'},
    {title:'Read the long echo',try:'Set the spacing to 65 and open Slow pair. Move to 129.',notice:'The dots mark cosine factors. They measure the relative turn before the second strike, independent of subsequent decay.'},
    {title:'Pass it on',try:'Open Receiver and strike a pair. Let it run, then carry the garden onward.',notice:'The two signal channels drive a live ring without adding a gate lesson.'}
  ],
  science:{
    principle:'A bell shrinks and turns between impulses. The two signals arrive with different ages, so trading them can change the final complex vector. The first row forgets quickest. Each row below it takes three times as long to decay.',
    equations:[
      {tex:'[[echo|z_b(t+1)]]=e^{(-1+3\\pi i/4)[[rate|3^{-b}]]}z_b(t)+[[strike|s_t]]',
        terms:{echo:['Band state','z sub b','A complex amplitude per signal axis. The display numbers bands one through six.','state'],
          rate:['Decay rate','three to minus b','The band index b starts at zero. Both turning and decay slow by a factor of three per band.','param'],
          strike:['Impulse','s sub t','A unit vector along the sun or rain axis, or zero between strikes.','state']},
        note:'The analytic solution after two strikes gives the exact values at integer onsets. Smooth lines interpolate between them.'},
      {tex:'[[gap|D]]^2=\\frac{1}{6}\\sum_{b=0}^{5}\\|[[first|z_b^{SR}]]-[[second|z_b^{RS}]]\\|^2',
        terms:{gap:['Order gap','D','Root mean square distance across bands using both complex signal channels.','op'],
          first:['First order','z sun rain','The sun signal arrives first.','state'],
          second:['Reverse order','z rain sun','The rain signal arrives first.','state']},
        note:'The score uses both channels, even when the field projection hides part of the difference.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · The field draws the complex projection z₁ + i z₂ over 243 intervals, including its analytic future. Fine strands show its radius. Optional sound maps the six bands to harmonics of 110 Hz. Volume follows magnitude and stereo position follows projected phase. The receiving garden takes the projected sum divided by 12 as an external field each interval. Its links never write back into the bells. '+carryNote,
    limits:'The clock identity concerns positive decay between strikes. It gives no guarantee of recall in crowded histories. In the separate C1 study, removing the whole trajectory channel dropped recognition from 26 of 32 to zero. That cut does not isolate these six bells.',
    challenge:'Can these phase readings separate two returning visits better than their decaying amplitudes alone? Keep the total signal strength, delay and false-alarm cost matched.',
    proofs:[proof('PhaseBellSeparation','PhaseBellSeparation.phasor_phaseRow',
      'A nonzero initial strike with positive decay keeps a unit phasor turned by the accumulated angle.'),
      proof('PhaseBellSeparation','PhaseBellSeparation.more_separation_128',
      'For bands four and five counted from zero, the mean cosine exceeds 0.24 at 65 onsets and is below −0.24 at 129.')],
    sources:[source],links:[{label:'What stays after a signal fades?',url:'/learn/05-native-in-the-living-mind.html'}]
  },
  init(p,seed,carry){return {age:0,body:garden(seed,carry),band:4};},
  step(s,p){wait(s,p,1);},
  event(s,p,e) {
    if(e.id==='point' && e.view==='field') s.band=clamp(Math.round((e.y-.107)/.134),0,5);
    if(e.id==='strike'||(e.id==='param'&&e.key!=='frozen')) s.age=0;
    if(e.id==='strike') receive(s,p);
    if(e.id==='short'||e.id==='long') wait(s,p,e.id==='short'?8:64);
  },
  measure:readBells,
  metrics:{
    gap:['Order gap','',4,'Root mean square distance between the two orders.'],
    echo:['Echo strength','',4,'Root mean square complex amplitude over six bands.'],
    age:['Elapsed','',0,'Onsets since the pair finished. The plot covers the first 243.'],
    slow:['Slow mean','',3,'Mean cosine of the turns between strikes on bands five and six.'],
    order:['Receiver order','',3,'Agreement among phases of the live ring.']
  },
  probe(s,p) {
    const z=bells(p,s.age)[s.band];
    const size=Math.hypot(z.re,z.im,z.re2,z.im2);
    return 'Bell '+(s.band+1)+' · decay time '+3**s.band+' · amplitude '+size.toFixed(4)+(s.age>243?' · Past the plotted window. Strike again.':'');
  },
  beat(s,p) {
    if(!p.gap||!p.angle)return {lead:'The two orders now produce the same echo. Give the signals distinct directions and separate their arrival times.'};
    if(s.age>243)return {lead:'The listening cursor has passed this window. Strike the pair again to begin a new reading.'};
    if(s.age>=8)return {lead:'The fastest bell has nearly faded. Select a slower row to inspect what remains.'};
    return {};
  },
  sound(s,p) {
    return bells(p,s.age).map((z,i)=>({
      hz:110*(6-i),level:clamp(Math.hypot(z.re,z.im,z.re2,z.im2)*(s.band===i?.48:.23)),
      pan:.84*Math.sin(Math.atan2(z.Y,z.X))
    }));
  },
  rows(s,p){return {columns:['Bell','Age','Rate','Turn (rad)','Real 1','Imaginary 1','Real 2','Imaginary 2'],
    rows:bells(p,s.age).map((b,i)=>[i+1,s.age,b.rate,b.spin,b.re,b.im,b.re2,b.im2])};},
  contact:s=>contact(s.body),
  renderer:canvas=>layer(canvas,(c,w,h,s,p,info)=>{
    if(info.view==='ring')bloom(c,w/2,h/2,Math.min(w,h)*.4,s.body);
    else if(info.view==='turns')turns(c,w,h,s,p);
    else field(c,w,h,s,p);
  })
};
