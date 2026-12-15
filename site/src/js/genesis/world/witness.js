import {field,integrate,seedRow,waveContact,rnd} from './field.js';
import {linkLaw,localProof,twinTheorem} from '../notation.js';
import {pixels} from '../gl.js';

const W=128,H=84,N=W*H;
const distance=(a,b)=>2*Math.sin((a-b)*.5);
const {hypot,sin,cos,exp,sqrt}=Math;

function write(s,p,u,v) {
  if(s.t>=72) return;
  s.x=u; s.y=v;
  for(let j=0;j<N;j++){
    const r=hypot((j%W/(W-1)-u)*W/H,Math.floor(j/W)/(H-1)-v);
    s.a.phase[j]+=p.amplitude*cos(68*r)*exp(-8*r*r);
  }
}
function init(p,seed,carry) {
  const a=field(W,H,1.3),probe=new Float64Array(N),rand=rnd(seed);
  const phase=rand()*6.28;
  for(let j=0;j<N;j++){
    const u=(j%W)/(W-1),v=Math.floor(j/W)/(H-1);
    a.phase[j]=11*u-13*v+2.8*sin(9*u+3*v)+2.6*cos(11*v-4*u)+1.3*sin(15*u-3*v);
    a.speed[j]=1.22+.08*cos(12*u-4*v)+.08*sin(11*v+u);
    probe[j]=1.32*cos(2.1*(j%W)+1.6*Math.floor(j/W)+phase)+.75*sin(5*u+8*v);
  }
  seedRow(a,carry);
  const s={t:0,a,b:structuredClone(a),probe,x:p.x,y:p.y};
  write(s,p,s.x,s.y);
  return s;
}

function step(s,p) {
  const {a,b}=s;
  ++s.t;
  if(s.t===72) {
    // A deliberate intervention. No integration while the controls are set.
    a.phase.fill(0); b.phase.fill(0);
    if(p.erase){a.east.set(b.east);a.south.set(b.south);}
    return;
  }
  if(s.t===73) { a.phase.set(s.probe);b.phase.set(s.probe); }
  integrate(a,p); integrate(b,p);
}

function measure({a,b,t}) {
  let phase=0,link=0,peak=0;
  for(let i=0;i<N;i++){
    const d=distance(a.phase[i],b.phase[i]);
    peak=Math.max(Math.abs(d),peak);
    phase+=d*d;
    link+=(a.east[i]-b.east[i])**2+(a.south[i]-b.south[i])**2;
  }
  return {phase:sqrt(phase/N),link:sqrt(link/(2*N-W-H)),peak,after:Math.max(0,t-72)};
}

function renderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const dust=Float32Array.from({length:N},(_,i)=>(sin(278.75*i)*51234.231%1+1)%1);
  const sprites=Array.from({length:80},(_,i)=>{
    const a=i/79;
    const art=document.createElement('canvas');art.width=art.height=28;
    const c=art.getContext('2d'), g=c.createRadialGradient(14,14,0,14,14,14);
    const hue=196-157*a, l=33+34*a;
    g.addColorStop(0,`hsl(${hue} 97% ${l}%)`);
    g.addColorStop(.28,`hsl(${hue} 93% ${l}% / .7)`);
    g.addColorStop(1,`hsl(${hue} 93% ${l}% / 0)`);
    c.fillStyle=g;c.fillRect(0,0,28,28);
    return art;
  });
  let state;
  return {
    pick(x,y){
      if(state?.t>=72) return null;
      const v=Math.min(1,Math.max(0,.5+(y-.5)/.68));
      return {x:Math.min(1,Math.max(0,.5+(x-.5)/(.84+.13*v))),y:v};
    },
    draw(s,p,info) {
      state=s;
      const {width:w,height:h}=info;
      const scale=pixels(canvas,info);
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.fillStyle='#040b14';ctx.fillRect(0,0,w,h);
      const {a,b,t}=s;
      const view=info.view==='story'?(t<72?'a':t===72?'links':'diff'):info.view;
      const gap=view==='links'||view==='diff';
      const size=Math.max(2.6,Math.sqrt((w/W)*(h/H)));
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<N;j++){
        const u=(j%W)/(W-1), v=Math.floor(j/W)/(H-1);
        const difference=view==='links'?hypot(a.east[j]-b.east[j],a.south[j]-b.south[j]):
          Math.abs(distance(a.phase[j],b.phase[j]));
        const value=view==='a'?a.phase[j]:b.phase[j];
        const z=gap?Math.min(1,difference*(view==='links'?1.45:6)):.5+.5*cos(value);
        const intensity=gap?z:.55*z+.45*z**7;
        const px=(.5+(u-.5)*(.84+.13*v))*w;
        const py=h*.5+h*.68*(v-.5)-h*(gap?.12*(z-.25):.116*(z-.45)+.022*sin(value*2));
        const r=(.65+.32*intensity)*size*(.84+.28*v);
        ctx.globalAlpha=(.30+.37*intensity)*(.78+dust[j]*.22);
        ctx.drawImage(sprites[Math.min(79,Math.round(intensity*79))],px-r,py-r,2*r,2*r);
      }
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
      ctx.font='11px "IBM Plex Mono", monospace';
      ctx.textAlign='center';ctx.fillStyle='#aac6ce';
      const key={a:'Phase  ·  first world',b:'Phase  ·  quiet twin',links:'Link difference  ·  ×1.45',diff:'Response difference  ·  ×6'};
      ctx.fillText(key[view],w/2,h-11);
    }
  };
}

function beat(s,p) {
  if(s.t<72) return {question:'What outlasts a wave?',chapter:'Two identical worlds',
    lead:'Only one world feels the first wave. Touch the sheet to add another ripple before the reset.',
    label:'Match every hand',seek:72};
  if(s.t===72) return {question:'Now every hand points the same way.',chapter:'The reset',
    lead:p.erase?'The links now match too. Will the new wave reveal anything about the old one?':
      'Light marks links that still differ. Predict what happens when both worlds receive the same signal.',
    label:'Send the same signal',playTo:120};
  return {question:p.erase||p.fixed||!p.amplitude?'Do the two worlds agree?':'Can the past still be read?',
    chapter:'The probe',lead:'Light shows a difference in the two responses. Try the link reset control, then compare the numbers.',
    label:p.erase?'Keep the links':'Erase the links too',prepare:{key:'erase',value:!p.erase}};
}

export const witness={
  id:'witness',title:'The second wave',question:'What outlasts a wave?',
  lead:'Let one world live through a wave. Give its twin a different past.',
  kind:'model', rate:19, end:120, pauses:[72], accent:'#8ce1d8',
  controls:[
    {id:'erase',label:'Match links at reset',value:false,restart:true,help:'Copy all links from the quiet twin at tick 72.'},
    {id:'amplitude',label:'First wave',value:4.6,min:0,max:6,step:.1,unit:' rad',restart:true,help:'Leave this at zero for identical histories.'},
    {id:'fixed',label:'Freeze links · control',value:false,restart:true,help:'Keep both worlds’ connections at their starting values.'},
    {id:'x',label:'Source across',value:.55,min:0,max:1,step:.01,restart:true,advanced:true,help:'Horizontal position of the first circular wave.'},
    {id:'y',label:'Source down',value:.46,min:0,max:1,step:.01,restart:true,advanced:true,help:'Vertical position of the first circular wave.'}
  ],
  views:[['story','Follow'],['a','A'],['b','B'],['links','Link gap'],['diff','Phase gap']],
  presets:[
    {title:'Let the links remember',params:{erase:false},try:'Play to the reset. Predict which links matter.',notice:'At the reset the phase gap is exactly zero.'},
    {title:'Erase the links too',params:{erase:true},try:'Play the same history, now copying the quiet twin’s links at reset.',notice:'Both gaps should stay zero after reset.'},
    {title:'Freeze from birth',params:{fixed:true},try:'Disable link adaptation before the first wave.',notice:'The first wave is briefly visible, then leaves no trace after reset.'}
  ],
  steps:[
    {title:'Disturb one past',try:'Play to tick 72. Switch between A and B.',notice:'Neither view reveals which one had the wave at the reset.'},
    {title:'Look between clocks',try:'Choose Link gap. Predict where the probe will move differently.',notice:'A link can keep changing while a wave is here.'},
    {title:'Remove one cause',try:'Repeat with Match links at reset.',notice:'A residual difference after matching links and angles would expose another state path.'}
  ],
  point:'Touch the sheet before tick 72 to disturb A.',accepts:['pulse'],
  init,step,event(s,p,e){if(e.id==='point')write(s,p,e.x,e.y);},measure,renderer,beat,
  contact:s=>waveContact(s.a),
  metrics:{phase:['Phase gap','',6,'Root mean square chord distance between corresponding unit hands.'],
    link:['Link gap','',6,'Root mean square difference over unique, existing bonds.'],
    peak:['Largest gap','',6,'Maximum chord distance of a pair of hands.'],
    after:['Probe age',' ticks',0,'Integration steps since the reset.']},
  science:{
    principle:'An experiment can reveal a memory by removing every other route for the past to affect the present. Here the only persistent dynamical variables are the directions of the clocks and the strengths of the bonds.',
    equations:[linkLaw,{
      tex:String.raw`[[contrast|\Delta\theta^+]] = [[dt|h]] \, [[gap|(K_A-K_B)]]\, [[pull|\sin(y-x)]]`,
      terms:{
        contrast:['New difference','delta theta plus','After matching the two hands, how much farther one turns in the next step.','state'],
        dt:['Step size','h','How long we let the forces act, here 0.04.','param'],
        gap:['Surviving difference','K A minus K B','How differently the same pair is linked in two histories.','struct'],
        pull:['Probe','sine of y minus x','Two aligned hands exert zero torque. The common probe gives neighbours different angles.','op']
      },note:'Exact for one neighbour in unwrapped angles. Sum the contributions for a site with several neighbours.'}],
    method:'Two open 128 × 84 sheets start alike. The first receives a concentric wave. Both integrate for 71 steps. Tick 72 resets every phase to zero, optionally copying the links. Tick 73 sets identical, spatially varied probe angles and takes one Euler step. Response differences use unit-circle chord distance, link differences use the two outgoing bonds. The picture amplifies small values and clips at full brightness. Readings use the raw values.',
    limits:'This shows state dependence in a specified model. It tests neither semantic recall nor consciousness. A failed probe can miss a link difference if neighbours exert no torque or their pulls cancel.',
    challenge:'Use the same seed, wave and time. Compare retained links with a full reset and frozen links. In either control, a nonzero post-reset phase gap falsifies the stated mechanism or its implementation.',
    proofs:[localProof('probe_contrast','Isolate the one-link contribution when the two worlds have equal angles and free speed.'),twinTheorem],
    links:[{url:'/curriculum/living-k/',label:'Living coupling'},{url:'/physics/intelligence/',label:'Experience and memory'}]
  }
};
