import {loadData,proof} from './shared.js';
import {sliceRenderer} from './slices.js';

let data;
async function prepare(){
  data??=await loadData('genesis/spacetime-cdt.json');
}
const names=['Phase B','Phase A','Uniform','5 / 7'];
const runs=names.flatMap((label,i)=>[0,1].map(j=>[String(2*i+j),label+' · '+(1+j)]));
const phases={CROSSOVER:'crossover',PHASE_C_DS:'extended',PHASE_A:'phase A',PHASE_B:'collapsed',PHASE_C_B:'phase Cᵦ'};
function volume(s,p){return data.runs[s.index][p.arm].volume;}
function peak(s,p){
  const v=volume(s,p);
  return v.indexOf(Math.max(...v));
}
export function parametersAt([spatial,temporal]){
  return {kappa:4*spatial-temporal,delta:(temporal-spatial)/2};
}
export default {
  id:'simplices',title:'Slices of spacetime',kind:'replay',accent:'#abacfc',rate:6,camera:true,end:84,prepare,
  question:'Does a good fit mean space has spread out?',
  lead:'Turn a stack of forty spatial slices and test a shape score against collapse.',
  controls:[
    {id:'run',label:'Start and replica',value:'7',options:runs,help:'Select one of eight archived starts. Each start has two independent replicas. The 5 / 7 start includes a seeded concentration.'},
    {id:'arm',label:'Couplings',value:'live',options:[['live','Adaptive'],['frozen','Frozen start']],help:'Compare evolving spatial and temporal couplings to the same starting settings held fixed as a control.'},
    {id:'slice',label:'Spatial slice',min:1,max:40,step:1,value:21,help:'Inspect the late average on one slice of periodic simulation time. The playhead controls a separate clock for sampling epochs.'}
  ],
  views:[['volume','Slices'],['flow','Couplings'],['scores','Controls']],
  actions:[
    {id:'peak',label:'Find peak',help:'Select the slice with the highest mean volume.'},
    {id:'other',label:'Other replica',help:'Keep the initial condition label and compare the second realisation.'}
  ],
  point:'Tap a ring to read its late volume. Tap a row in Controls or a moving point in Couplings to select a run.',
  presets:[
    {title:'A broad profile',params:{run:'7',arm:'live'},try:'Find the peak and read its share of the total.',notice:'The mean volume occupies a broad set of adjacent slices. This start already had a concentrated seed.'},
    {title:'A misleading fit',params:{run:'0',arm:'frozen'},try:'Find the peak, then inspect the crosses in Controls.',notice:'The fit is almost perfect. A single slice contains over 94% of the mean volume and the recorded phase is collapsed.'},
    {title:'Far from the target',params:{run:'4',arm:'live'},try:'Watch the path in Couplings and inspect the late score.',notice:'The parameters approach the fixed pair, yet the shape score remains low. Proximity alone is a weak test.'}
  ],
  steps:[
    {title:'Separate two clocks',try:'Read the lower strip as you scrub the playhead.',notice:'This is a sequence of Monte Carlo epochs. The rings above always show the aligned late mean across the forty slices of simulation time. Their slow rotation only reveals the surface.'},
    {title:'Trace the feedback',try:'Open Couplings. Select Phase B and switch from Adaptive to Frozen start.',notice:'Curvature alignment steers the moving couplings. The fixed control stays at its original location. The gold ring marks a third comparison with one common pair of parameters.'},
    {title:'Try to fool the score',try:'With Phase B and Frozen start, return to Slices and find the peak.',notice:'The cosine-cubed fit can shrink to a narrow spike. Large vertex share and a single swollen slice expose collapse.'},
    {title:'Count the outcomes',try:'Compare the eight rows of Controls to the 0.94 line.',notice:'Two adaptive runs and one fixed-pair run pass the line. Both adaptive successes used the seeded 5 / 7 start. The crosses flag the two collapsed frozen starts.'}
  ],
  science:{
    principle:'Causal dynamical triangulations glue four-dimensional building blocks into histories of spatial slices. In this candidate framework the measured curvature alignment changes the spatial and temporal oscillator couplings, which in turn change the weights of triangulations sampled next.',
    equations:[
      {tex:String.raw`[[curv|\kappa_0]]=4[[space|K_{\rm SL}]]-[[time|K_{\rm TL}]],\quad [[asym|\Delta]]=\frac{[[time|K_{\rm TL}]]-[[space|K_{\rm SL}]]}{2}`,
        terms:{curv:['Curvature parameter','kappa zero','Effective action coefficient reconstructed at this epoch.','state'],space:['Spatial coupling','K S L','Coupling associated with space-like links.','state'],time:['Temporal coupling','K T L','Coupling associated with time-like links.','state'],asym:['Anisotropy','delta','Difference between the two couplings divided by two.','state']},
        note:'This parameter map is an algebraic identity in the supplied convention. The separate volume regulator remains active in the frozen controls.'},
      {tex:String.raw`[[fit|R^2]]=1-\frac{\sum_i([[v|V_i]]-[[p|\widehat V_i]])^2}{\sum_i([[v|V_i]]-[[avg|\bar V]])^2}`,
        terms:{fit:['Shape fit','R squared','Fraction of the variation around the mean explained by the fitted shape.','state'],v:['Slice volume','V i','Mean tetrahedron count at a slice after aligning the profiles.','state'],p:['Fitted profile','V hat i','The archived fit used a cosine cubed with fitted peak, centre, width and floor.','struct'],avg:['Average volume','V bar','Average of the forty slice volumes.','state']},
        note:'The reported fit permits very narrow widths. A near-perfect score can describe collapse.'}
    ],
    method:'EXP-LP-077 Part 1, 85 archived epochs for L_Align_57 and Quenched. CliffordCLR uses coordination weights 5 and 7 with observed curvature alignment in the adaptive arm. We reconstruct the parameter map from the archived couplings. The ring radii scale with the cube root of the aligned mean slice counts over epochs 56 through 84. The surface is illustrative. Controls also shows the separate fixed pair (2.990, 0.515) from Paper 07B supplement A, matched only by start and replica labels.',
    limits:'PRELIMINARY / EXPLORATORY. This is a replay of finite-volume simulations. The browser has no individual triangulations and performs no new sampling or profile fits. The fixed pair has fewer high scores by just one run. Initial conditions matter. This does not establish a continuum limit, observed gravity or the origin of our Universe.',
    challenge:'Prespecify a minimum shape score, a maximum vertex fraction and a collapse veto. Compare adaptive and fixed controls on larger volumes with unseen, unseeded starts. A sustained tie would undermine any claimed advantage of feedback.',
    proofs:[proof('Living4DCDTDynamicalCouplingsAndSpectralDimension','living_4d_cdt_feedback_map_and_negative_feedback_stabilization','For closed triangulation count vectors, the oscillator action has a unique parameter shift. Positive aligned equilibria also have explicit threshold conditions. The simulation outcomes remain empirical.')],
    sources:[{label:'Epoch traces, late volumes and controls',url:'/data/genesis/spacetime-cdt.json'}],
    links:[{label:'Spacetime and measurements',url:'/physics/spacetime/'}]
  },
  init(p,seed){return {t:0,seed,index:Number(p.run),slice:Math.round(p.slice)-1};},
  step(s){s.t=Math.min(84,s.t+1);},
  event(s,p,e){
    if(e.id==='param'&&e.key==='run')s.index=Number(p.run);
    if(e.id==='param'&&e.key==='slice')s.slice=Math.round(p.slice)-1;
    if(e.id==='other')s.index^=1;
    if(e.id==='peak')s.slice=peak(s,p);
    if(e.id==='point'){
      if(e.view==='volume')s.slice=Math.round(e.x*39);
      else s.index=Math.round(e.x*7);
    }
  },
  measure(s,p){
    const run=data.runs[s.index],arm=run[p.arm],row=arm.epochs[s.t],v=arm.volume;
    return {score:arm.score,share:100*v[s.slice]/v.reduce((a,b)=>a+b),vertex:100*row[3],
      slice:s.slice+1,count:v[s.slice],lateVertex:100*arm.vertex,rolling:row[2],simplices:row[4],
      spatial:row[0],temporal:row[1],...parametersAt(row),fixed:run.control.score};
  },
  metrics:{
    score:['Late R²','',5,'Fit to the late aligned mean. Beware a single narrow spike.'],
    share:['Slice share','%',2,'Volume on the selected slice as a share of the aligned late profile.'],
    vertex:['Vertex share','%',2,'Largest vertex order divided by total four-simplex count at the current epoch.'],
    slice:['Slice','',0,'Selected position in the forty-slice profile.'],
    count:['Mean volume','',1,'Mean number of tetrahedra at the selected slice.'],
    lateVertex:['Late vertex share','%',2,'Mean maximum vertex fraction across the late epochs.'],
    rolling:['Moving R²','',4,'Fit over up to five epochs ending at the playhead.'],
    simplices:['4-simplices','',0,'Four-dimensional building blocks counted in the current epoch.'],
    spatial:['Spatial K','',4,'Recorded space-like coupling.'],
    temporal:['Temporal K','',4,'Recorded time-like coupling.'],
    kappa:['Curvature κ₀','',4,'Effective curvature parameter in the reconstruction.'],
    delta:['Anisotropy Δ','',4,'Effective anisotropy in the reconstruction.'],
    fixed:['Fixed pair R²','',5,'Separate 07B control at the common parameter pair.']
  },
  probe(s,p){
    const run=data.runs[s.index],arm=run[p.arm];
    return runs[s.index][1]+' · '+(p.arm==='live'?'adaptive':'frozen start')+' · '+phases[arm.phase]+'. Slice '+(s.slice+1)+' holds '+arm.volume[s.slice].toFixed(1)+' tetrahedra on average. The fixed pair scores '+run.control.score.toFixed(3)+'.';
  },
  rows(s,p){
    const run=data.runs[s.index],arm=run[p.arm];
    return {columns:['start','replica','law','epoch','K_SL','K_TL','kappa0','delta','R2_rolling','vertex_fraction','N4'],
      rows:arm.epochs.map((v,i)=>[run.start,run.rep,arm.law,i,v[0],v[1],parametersAt(v).kappa,parametersAt(v).delta,v[2],v[3],v[4]])};
  },
  renderer(canvas){return sliceRenderer(canvas,data);}
};
