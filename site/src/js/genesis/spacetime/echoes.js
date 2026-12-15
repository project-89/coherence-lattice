import {clamp,loadData,proof} from './shared.js';
import {packets,response,filterMax,searchMax,span,resolution,sampleIndex} from './comb.js';
import {echoRenderer} from './echo-art.js';

let archive;
const group=p=>archive.cohorts[p.cohort];
const selected=p=>group(p).arms[p.filter];
const names={thermal:'Thermal γ = 1',flat:'Flat',cold:'Thermal γ = 0.5',hot:'Thermal γ = 2'};
async function prepare(){archive??=await loadData('genesis/spacetime-echoes.json');}
function match(s,p){
  const {curve}=selected(p);
  s.row=curve.reduce((i,[a],j)=>Math.abs(s.amplitude-a)<Math.abs(s.amplitude-curve[i][0])?j:i,0);
}
function synthesize(s,p){
  s.model=packets(archive.templates[p.template],selected(p).gamma);
  s.frequency=s.model.q.frequency;
}
function event(s,p,e){
  if(e.id==='param'){
    if(e.key==='template'||e.key==='filter')synthesize(s,p);
    if(e.key==='amplitude')s.amplitude=p.amplitude/100;
    if(e.key==='cohort')s.focus=0;
  }
  if(e.id==='point') {
    if(e.view==='train')s.cursor=e.x;
    if(e.view==='filter'){
      s.frequency=e.x*filterMax(s.model.fmax);
    }
    if(e.view==='search'){
      s.amplitude=e.x*searchMax(s,p,group(p))/100;
      match(s,p);
      s.amplitude=selected(p).curve[s.row][0];
    }
    if(e.view==='events'){
      const n=group(p).events.length;
      s.focus=clamp(Math.round(e.x*(n+1))-1,0,n-1);
    }
  }
  if(e.id==='reference')s.amplitude=.118;
  if(e.id==='scan')s.cursor=null;
  if(e.id==='corotate')s.frequency=s.model.q.corotation;
  match(s,p);
}

export default {
  id:'echoes',title:'Echo search',question:'What would a missing echo rule out?',
  lead:'Filter a synthetic pulse, then inspect a real search for repeating gravitational waves.',
  kind:'hybrid',accent:'#a0d6ff',rate:24,prepare,
  controls:[
    {id:'filter',label:'Reflection',options:Object.entries(names),value:'thermal',help:'A flat mirror returns every frequency. The thermal responses peak at twice the horizon rotation rate.'},
    {id:'amplitude',label:'First return',min:0,max:110,step:.1,value:11.8,unit:'%',help:'Horizon amplitude relative to the original. A tap in Search selects a recorded injection instead.'},
    {id:'cohort',label:'Search cohort',options:[['10','10 · through O3'],['14','14 · with O4a'],['16','16 · full stack']],value:'16',help:'Select an archived set of public two-detector events. The synthetic example is independent.'},
    {id:'template',label:'Example remnant',options:[['GW150914','GW150914'],['GW250114_082203','GW250114'],['GW231123_135430','GW231123']],value:'GW150914',advanced:true,help:'The synthetic input borrows only the reference mass, spin, central frequency and damping scale from Part A.'},
    {id:'compress',label:'Reveal faint returns',value:true,advanced:true,help:'Use the same inverse hyperbolic sine scale for all four rows. Turn off for linear amplitude.'}
  ],
  actions:[
    {id:'reference',label:'Test 11.8%',help:'Use the rounded amplitude from a separate lattice core simulation. The nearest recorded injection is marked in Search.'},
    {id:'corotate',label:'Find filter peak',help:'Select the Kerr corotation frequency in Thermal filter.'},
    {id:'scan',label:'Resume sweep',help:'Release the inspection cursor in Synthetic echoes.'}
  ],
  views:[['train','Synthetic echoes'],['filter','Thermal filter'],['search','Search'],['events','Mergers']],
  point:'Tap a return to hold the sweep, select a frequency in Thermal filter or inspect a recorded point in Search and Mergers.',
  presets:[
    {title:'A flat mirror',params:{filter:'flat',cohort:'16',amplitude:11.8},try:'Open Search. The cyan curve is active and amber is the thermal comparison.',notice:'The flat 90% crossing is 5.90%. The 11.8% comparison lies above it.'},
    {title:'The same amplitude, filtered',params:{filter:'thermal',cohort:'16',amplitude:11.8},try:'Inspect Search and switch to Mergers.',notice:'For the thermal filter the crossing is 18.32%. This leaves the comparison open. No echo was detected at this target.'},
    {title:'Fewer events',params:{filter:'thermal',cohort:'10',amplitude:11.8},try:'Compare the 10, 14 and 16 event cohorts.',notice:'Adding data changes the sensitivity of this search. The cohorts overlap.'}
  ],
  steps:[
    {title:'Read a model pulse',try:'Switch between Flat and Thermal. Turn off Reveal faint returns.',notice:'Each strip is centred on its own arrival. Their labels give the assumed delays. The third return can almost disappear on a linear scale.'},
    {title:'Locate the surviving band',try:'In Thermal filter, find the filter peak.',notice:'Gold is the synthetic input spectrum. Cyan is the response. Violet is their product for a unit first echo.'},
    {title:'Open the actual search',try:'In Search, tap a cyan point. Compare the active filter with the amber alternative.',notice:'The halo on the 90% line gives the limit. The violet marker is the separate 11.8% comparison. Red is your chosen amplitude.'},
    {title:'Check what each event contributes',try:'Open Mergers and tap the event markers.',notice:'These are norms of filtered templates from the search. Each shows the fraction of a template that would survive, independent of whether an echo was present.'}
  ],
  science:{
    principle:'A delayed reflection can be weak in the detector even if it is strong at the source. A thermal filter suppresses frequencies far from corotation. The recorded search injected possible echoes into off-source detector data to measure what it could have seen.',
    equations:[
      {tex:String.raw`[[reflect|R_B]]([[omega|\omega]])=\exp\left(-\frac{|[[omega|\omega]]-2[[spin|\Omega_H]]|}{2[[gamma|\gamma_B]][[temp|T_H]]}\right)`,
        terms:{reflect:['Amplitude response','R B','The filter applied once per return.','op'],omega:['Angular frequency','omega','Two pi times the frequency in hertz.','state'],spin:['Horizon rotation','omega H','Kerr horizon angular velocity.','param'],gamma:['Thermal width','gamma B','Larger values transmit a wider band. The flat control transmits every frequency.','param'],temp:['Horizon temperature','T H','Hawking scale in angular-frequency units.','param']},
        note:'Conditional quadrupole reflection model. The maximum at corotation equals one.'},
      {tex:String.raw`[[echo|S_n]]=[[amp|A]](-1/2)^{[[order|n]]-1}[[filter|R_B]]^{[[order|n]]}[[source|S_0]]`,
        terms:{echo:['Return spectrum','S n','Spectrum in a window centred on its own return.','state'],amp:['Injected fraction','A','Amplitude relative to the input before thermal filtering.','param'],order:['Bounce number','n','One, two or three.','param'],filter:['Thermal filter','R B','Applied again on every bounce.','op'],source:['Input spectrum','S zero','Here a Gaussian packet centred on a reference mode.','struct']},
        note:'Alternate the sign and halve the amplitude at each subsequent return. All four strips are synthetic.'}
    ],
    method:'The example evaluates 512 frequency bins and a cosine sum for each packet. Its width is the reciprocal of two pi times the damping scale. Delays follow the single-log Kerr prescription of EXP-LP-026. Search and Mergers use EXP-LP-032 Part B at normalized delay 0.97 to 1.03, with 500 off-source trials per amplitude. The limit interpolates the first 90% crossing of the running maximum. Trial counts always use the nearest actual injection.',
    limits:'PRELIMINARY / EXPLORATORY. No target detection. EXP-LP-027A supplies a separate conditional amplitude. Its identification with a horizon-frame injection is an assumption. A fluctuation at 0.675 in the full thermal scan gave global p = 0.030 with optimal weights and 0.694 with equal weights. It lacked a repeating train. The browser has no detector strain and performs no new search.',
    challenge:'Keep the target delay and horizon amplitude fixed while changing the filter. A model that requires 11.8% independent of frequency conflicts with the full flat limit. The thermal alternative must predict its bandwidth before an independent search.',
    proofs:[
      proof('HorizonEchoScatteringBoltzmannAndLiebRobinson','boltzmann_hawking_reflectivity_kms_and_kerr_bounds','For positive temperature and width the assumed thermal response is bounded by one and peaks at corotation. This does not establish a physical reflecting surface.'),
      proof('HorizonEchoScatteringBoltzmannAndLiebRobinson','horizon_echo_transfer_unitarity_and_redshift_dos_trapping','Includes the convergent cavity series when the product of reflection magnitudes is below one and the phase has unit magnitude. The detector analysis is separate.')
    ],
    sources:[{label:'Cohorts, injections and remnant parameters',url:'/data/genesis/spacetime-echoes.json'},
      {label:'Separate core result and full target comparison',url:'/data/physics/black-holes.json'}],
    links:[{label:'What can escape a black hole?',url:'/physics/black-holes/'}]
  },
  init(p,seed){
    const s={seed,t:0,focus:0,cursor:null,amplitude:p.amplitude/100};
    synthesize(s,p);match(s,p);return s;
  },
  step(s){s.t++;},event,
  measure(s,p){
    const arm=selected(p),[injection,fraction]=arm.curve[s.row];
    const k=sampleIndex(s);
    return {limit:arm.limit90*100,local:arm.localP,requested:s.amplitude*100,sampled:injection*100,
      count:Math.round(arm.trials*fraction),detector:arm.detectorLimit90*100,surviving:arm.survival[s.focus]*100,
      centroid:arm.centroidHz[s.focus],peak:s.amplitude*s.model.peaks[1]*100,delay:s.model.q.delay,
      frequency:s.frequency,response:response(s.frequency,s.model.q,s.model.gamma),
      offset:(2*k/resolution-1)*span*s.model.q.damping,sample:s.amplitude*s.model.waves[1][k]*100};
  },
  metrics:{
    limit:['90% limit','%',2,'Recorded horizon amplitude limit at the chosen delay and filter.'],
    local:['Local p','',3,'Null probability of meeting or exceeding the target statistic under this search procedure.'],
    requested:['Input','%',1,'Chosen first-echo horizon amplitude.'],
    sampled:['Nearest test','%',1,'Closest amplitude actually injected in the archived search.'],
    count:['Exceeded','of 500',0,'Number of off-source trials above the observation at that injection.'],
    detector:['Detector limit','%',2,'Reported detector RMS limit. This differs from the horizon amplitude.'],
    surviving:['Event norm','%',2,'Survival of the first filtered template in the selected event.'],
    centroid:['Event centroid','Hz',2,'Effective frequency of that first filtered template.'],
    peak:['Synthetic return','%',3,'First model packet peak relative to the synthetic input.'],
    delay:['Model delay','ms',2,'Assumed round-trip delay for the selected remnant.'],
    frequency:['Selected band','Hz',2,'Selected frequency in the illustrative response.'],
    response:['Reflection','',4,'Thermal amplitude response at the selected frequency.'],
    offset:['Sweep offset','ms',3,'Time from the packet centre at the sweep cursor.'],
    sample:['First return','%',4,'Signed synthetic echo relative to the input peak at the cursor.']
  },
  probe(s,p){
    const a=selected(p),[x,f]=a.curve[s.row];
    return group(p).events[s.focus]+' retains '+(100*a.survival[s.focus]).toFixed(1)+'% of its first template norm. At '+(100*x).toFixed(1)+'%, '+Math.round(f*a.trials)+' of '+a.trials+' trials exceeded the observation. No target detection.';
  },
  rows(s,p) {
    const rows=[];
    for(const [key,arm] of Object.entries(group(p).arms)){
      for(const [a,f] of arm.curve)rows.push([p.cohort,key,a,Math.round(f*arm.trials),arm.trials,f,arm.limit90,arm.localP]);
    }
    return {columns:['events','filter','injected_ratio','exceeded','trials','fraction','limit90','local_p'],rows};
  },
  renderer(canvas){return echoRenderer(canvas,group);}
};
