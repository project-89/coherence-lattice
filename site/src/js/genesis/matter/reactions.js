import {HARTREE_KCAL, cap, directionalGap, nearest, proof, readData, response} from './physics.js';
import {barrier, cases, chemistryLink, comparison, linkEquation, linkTones, reactionSource} from './chemistry.js';
import {alpha, AQUA, begin, dot, glow, GOLD, graph, graphBox, graphIndex, ICE, label, line, mark, MUTED, pairedGraphs, PINK, SKY} from './art.js';
import {molecularScene, moleculeBox} from './molecule.js';
import {diffractionView, prepareScattering, sampleIndex, scatterControl, scatterEquation, scatterMetrics, scatterProof, scatterReadout, scatterSource} from './scattering.js';

let paths, geometry, control;
const end = 26;
const coordinate = '√u a₀';
const unit = 'kcal/mol';
const lowerTrace = {length:'Distance · a₀',c_AB:'Alignment',b1:'Sharing',s1:'Valence overlap'};
const points = (key, i) => geometry[key].xyz[i];
const name = (spec, i) => spec.atoms[i] + (i+1);
const pairLabel = (spec, [a,b]) => name(spec,a) + '–' + name(spec,b);
const peakAvailable = (p, s) => p.path === 'R4' || s.links.flux.some(a => a > 0);
function solve(p) {
  const {images}=paths[p.path];
  const active=response(images,p.mode,p.horizon);
  const other={live:'reverse',reverse:'live'}[p.mode];
  const back=other?response(images,other,p.horizon):active;
  return {...active,back,...directionalGap(images,active,back)};
}
function choose(s, p, id) {
  const last = paths[p.path].images.length-1;
  s.i = cap(Math.round(id),0,last);
  s.jumpImage = s.i;
  s.jumpTick = s.t;
}
function distance(s,p) {
  const xyz = points(p.path,s.i);
  if (s.b == null) return null;
  return separation(xyz,[s.a,s.b]);
}
function separation(xyz,pair) {
  if (!pair) return null;
  return Math.hypot(...xyz[pair[0]].map((n,j) => n-xyz[pair[1]][j]));
}
function readout(s, p) {
  const row = paths[p.path], v = row.images[s.i], {ts_localization:loc, hessian_cert:cert} = row;
  const energy=(v.E-row.E_ts)*HARTREE_KCAL;
  return {
    at:v.s_mw, energy, flux:s.links.flux[s.i],
    bond1:s.links.loss[s.i], bond2:s.links.gain[s.i], length1:v.r_break, length2:v.r_form,
    alignment1:v.break.c_AB, alignment2:v.form.c_AB, distance:distance(s,p),
    guide:separation(points(p.path,s.i),cases[p.path].guide),
    peak:peakAvailable(p,s) ? row.images[s.links.peak].s_mw : null, crossing:s.links.crossing, archiveCross:loc.s_cross_living,
    mismatch:s.links.gaps[s.i],area:s.links.area,
    shuffled:loc.shuffled_null_mean_abs_s, blocks:loc.smooth_block_null_mean_abs_s,
    randomCount:row.null_peak_counts.shuffled[s.i], blockCount:row.null_peak_counts.smooth_block[s.i],
    relative:energy+(barrier(row)??0), barrier:barrier(row), comparison:comparison(row),
    overall:row.overall_barrier_kcal ?? null, overallRef:row.lit_CCSDT_overall_kcal ?? null,
    second:row.ts2_dehydration?.barrier_vs_sep_kcal ?? null, gap:row.ddE_ChB_minus_ChA_kcal ?? null,
    imag:cert.n_imag_h002, fine:cert.n_imag_h001, control:control.n_imag,
    w6:v.W6 ?? null, wrong:v.E_wrong_spin == null ? null : (v.E_wrong_spin-v.E)*HARTREE_KCAL,
    scf:v.scf_err, sensitivity:row.sp_631Gdp_sensitivity?.barrier_kcal_631Gdp_sp??null,
    ...scatterReadout(cases[p.path],points(p.path,s.i),s.k),
  };
}
function probe(s,p) {
  const spec = cases[p.path], row = paths[p.path];
  const prefix = 'Image ' + (s.i+1) + '/' + row.n_images + ' · ';
  if (s.b != null) return prefix + pairLabel(spec,[s.a,s.b]) + ' · ' + distance(s,p).toFixed(4) + ' a₀';
  if (s.a != null) return prefix + name(spec,s.a) + ' · Tap another atom to measure the distance.';
  const hint = p.mode === 'frozen' ? 'Frozen links. ' :
    p.mode === 'live' && p.horizon === 500 ? 'Live links. ' : 'Altered links. ';
  const change = row.hessian_cert;
  const note = row.ddE_ChB_minus_ChA_kcal != null ? 'B − A = '+row.ddE_ChB_minus_ChA_kcal.toFixed(2)+' kcal/mol. ' :
    'Barrier '+barrier(row).toFixed(2)+' kcal/mol. ';
  return prefix + hint + note + spec.note + ' Unstable modes ' + change.n_imag_h002 + ' · FHF⁻ ' + control.n_imag + '.';
}
function table(s, p) {
  const row = paths[p.path], spec = cases[p.path];
  return {
    columns:['Image','s √u a₀','E Eh','E − saddle kcal/mol','Break a₀','Form a₀','c break','c form',
      'K break','K form','Flux','LP096 K break','LP096 K form','LP096 flux','Frozen flux','W6','Wrong spin Eh','SCF error',
      'b1 break','b1 form','s1 break','s1 form','Shuffled peaks','Block peaks',
      'Opposite K break','Opposite K form','Directional gap','Energy zero','E − zero kcal/mol',
      ...spec.atoms.flatMap((_,i) => ['x','y','z'].map(a => name(spec,i)+' '+a+' a₀'))],
    rows:row.images.map((v,i) => [i+1,v.s_mw,v.E,(v.E-row.E_ts)*HARTREE_KCAL,v.r_break,v.r_form,
      v.break.c_AB,v.form.c_AB,s.links.loss[i],s.links.gain[i],s.links.flux[i],v.K_break_living,v.K_form_living,
      v.phi_rewiring_living,v.phi_rewiring_frozen,v.W6 ?? null,v.E_wrong_spin ?? null,v.scf_err,
      v.break.b1,v.form.b1,v.break.s1,v.form.s1,row.null_peak_counts.shuffled[i],row.null_peak_counts.smooth_block[i],
      s.links.back.loss[i],s.links.back.gain[i],s.links.gaps[i],spec.zero,(v.E-row.E_ts)*HARTREE_KCAL+(barrier(row)??0),
      ...points(p.path,i).flat()]),
  };
}

export const reactions = {
  id:'reactions', title:'Reaction pathways', question:'When does a bond change hands?',
  lead:'Follow a bond, then slow or freeze the links on six recorded paths.',
  kind:'hybrid', accent:AQUA, rate:2, end,
  controls:[
    {id:'path',label:'Reaction',options:Object.entries(cases).map(([id,c]) => [id,c.title]),value:'R2',restart:true,
      help:'Each choice loads one mass-weighted path through a transition state. The ends need not be the final products.'},
    {id:'mode',label:'Coupling response',options:[['live','Living · forward'],['reverse','Living · reverse'],['frozen','Frozen control'],['instant','Instant equilibrium']],value:'live',
      help:'Recompute both links over the same coordinates. Reverse integration starts at the far end. The chart always reads left to right.'},
    {id:'horizon',label:'Relaxation time',min:20,max:500,step:20,value:500,
      help:'Sets how long living links adjust per unit distance. The receipt uses 500. At 20 they have far less time. Fixed and instant controls ignore this.'},
    {id:'lower',label:'Compare links with',options:Object.entries(lowerTrace),value:'length',advanced:true,
      help:'In Two links, compare the changing couplings with distance, electronic alignment, leading density singular value or valence overlap.'},
    {id:'traces',label:'Mark sampled paths',value:false,advanced:true,help:'Join the nuclear coordinates saved by the replay. Outlines mark start and end positions at the same scale.'},
    {id:'symbols',label:'Element symbols',value:true,advanced:true,help:'Spheres mark nuclei. D means deuterium. Numbers on the monitored atoms follow the original atom order, starting at one.'},
    scatterControl,
  ],
  actions:[
    {id:'saddle',label:'Find saddle',help:'Jump to coordinate zero, where the Hessian has one unstable mode.'},
    {id:'peak',label:'Find peak',help:'Visit the maximum of the link flux, or of the absolute six-atom loop for Diels–Alder. A flat trace has no peak.'},
    {id:'cross',label:'Nearest crossing',help:'Visit the closest saved image to the first link crossover. With no crossover the current image stays selected.'},
    {id:'clear',label:'Clear ruler',help:'Release the marked pair of atoms.'},
  ],
  views:[['structure','Molecule'],['heights','Barrier heights'],['links','Two links'],['directions','Forward and reverse'],['signals','Saddle test'],['nulls','Shuffle controls'],['diffraction','Diffraction']],
  presets:[
    {title:'A proton in transit',params:{path:'R2'},try:'Tap the saddle, then the signal peak.',notice:'The peak follows the saddle. Retain the sign of that delay.'},
    {title:'Isotope exchange',params:{path:'R1',horizon:20},try:'Run the slow response and then restore 500.',notice:'The geometry is the same. The new link takes time to grow.'},
    {title:'A six-atom loop',params:{path:'R4'},try:'Compare the two peaks in Saddle test.',notice:'The loop peaks much closer to zero than the coupling flux does.'},
    {title:'Competing channels',params:{path:'R6'},try:'Inspect both links and the energy gap.',notice:'One link never opens on this short path. The second saddle has no saved path.'},
  ],
  steps:[
    {title:'Choose the atoms',try:'In Molecule, tap two nuclei. Scrub along the energy trace.',notice:'The ruler follows the same pair across recorded structures. Sphere sizes and grey guides are illustrative.'},
    {title:'Find the saddle',try:'Find saddle and check the two unstable-mode counts.',notice:'Both displacement sizes give one negative mode. The FHF⁻ minimum gives zero.'},
    {title:'Change the energy zero',try:'Compare Molecule with Barrier heights. Try chloride exchange.',notice:'Only a short piece of the path surrounds this saddle. A 15.395 kcal/mol climb from the entrance complex looks almost flat over the saved images. The two bars below share a zero and scale.'},
    {title:'Look for a delay',try:'Choose Find peak, then try reverse integration in Two links.',notice:'A delay in the links need not move the energy saddle. Couplings do not feed back into these paths.'},
    {title:'Take the same path back',try:'Open Forward and reverse. Change the relaxation time.',notice:'The solid line follows your selection. The white dashes follow the opposite direction at the same speed. The gap sums the two absolute differences. The frozen and instant controls have no directional gap.'},
    {title:'Compare the two pitches',try:'Enable sound and play the proton transfer.',notice:'Pitch maps the marked coupling on each side. The left tone follows gold, the right follows mint. Listen for the crossing. These are mapped values, independent of molecular vibration frequencies.'},
    {title:'Freeze the links',try:'Set the frozen control, then inspect Diels–Alder.',notice:'Flux disappears. The six-carbon loop signal still comes from the electronic calculation.'},
    {title:'Break the order',try:'Open Shuffle controls and tap a peak count.',notice:'Each stem counts how often a rearranged score peaks here. The dashed line marks the original peak. The controls reuse a path with a known saddle.'},
    {title:'Rotate a diffraction pattern',try:'Orbit a structure in Diffraction and tap a ring.',notice:'The neutral free-atom model predicts different directional intensities as the structure turns. The Debye average stays fixed.'},
  ],
  science:{
    principle:'A transition state has one downhill direction in its internal curvature. The archive follows that direction both ways. Here two living links respond to a proposed measure of alignment from the electron density. Their strongest change can lag the energy saddle.',
    equations:[{
      tex:String.raw`[[alignment|c_{AB}]]=[[sharing|b_1]]\,[[overlap|\frac{2s_1}{1+s_1^2}]]`,
      terms:{
        alignment:['Pair alignment','c sub A B','The electronic input for this link at one image on the reaction path.','state'],
        sharing:['Sharing channel','b one','Largest singular value of the density block connecting the two atoms.','state'],
        overlap:['Valence geometry','two s one over one plus s one squared','The leading overlap singular value after orthonormalizing the valence basis separately on each atom enters this factor.','struct'],
      },note:'The Two links view separates the inputs. The lower trace can show distance, alignment, sharing or overlap.',
    },linkEquation,{
      tex:String.raw`[[flux|\Phi]]([[path|s]])=\left|[[old|\tfrac{dK_b}{ds}]]\right|+\left|[[new|\tfrac{dK_f}{ds}]]\right|`,
      terms:{
        flux:['Rewiring flux','phi','How fast the two chosen links change in total per unit of path length.','state'],
        path:['Path coordinate','s','Signed mass-weighted distance from the saddle in square-root atomic mass units times Bohr radii.','struct'],
        old:['Old link','d K b over d s','Change of the monitored breaking link along the path.','state'],
        new:['New link','d K f over d s','Change of the monitored forming link along the path.','state'],
      },note:'The six-carbon case uses the magnitude of the cyclic electronic trace W₆ as its primary peak.',
    },scatterEquation],
    method:'PRELIMINARY / EXPLORATORY · LP-096 R1. Hartree–Fock paths use 6-31G(d,p), diffuse 6-31+G(d,p) for the substitution ions and 6-31G(d) for the ring. H₂ + D uses an unrestricted doublet. A replay of the original solver recovered 148 geometries. All saved path values and both endpoints of each path matched exactly. The intermediate coordinates come from the replay. A browser RK4 solver takes 80 steps per interval with a minimum interval of 0.05 and a 0.02 seed above threshold. Flux uses the unequal grid. Colours mark the breaking and forming pairs, with width set by coupling.',
    limits:'The local reaction coordinate has no physical clock or rate prediction. Molecule uses the saddle as zero. Barrier heights uses the archived reference for each path. Fluoride has only a saddle gap. Shuffle controls use the original score on a known path, even when you change the links. Frozen flux is zero by design. HYPOTHESIS · Mapping the electron density to physical link alignment and assigning a feedback energy remain open effective field theory assumptions. The run passed 11 of 12 gates. G07 failed on He₂.',
    challenge:'On independent electronic paths, does a peak chosen before seeing the saddle localize it more accurately than shuffled traces and a geometry-only score?',
    proofs:[proof(96,'continuous_corridor_rewiring_loop_and_saddle_law','Two continuous links that reverse their ordering must cross. The same result covers scalar loop phase cancellation and a negative Hessian direction under its eigenpair hypotheses. No numerical path is certified by this law.'),scatterProof],
    sources:[reactionSource,{label:'Recovered nuclear coordinates',url:'/data/genesis/matter-geometry.json'},scatterSource],
    links:[chemistryLink],
  },
  async prepare() {
    if (paths && geometry) return;
    const [data, frames] = await Promise.all([readData('genesis/matter-reactions'),readData('genesis/matter-geometry'),prepareScattering()]);
    paths = data.paths;
    control = data.control;
    geometry = frames.paths;
  },
  init(p) {
    return {t:0, i:0, jumpImage:0, jumpTick:0, a:null, b:null, k:15, links:solve(p)};
  },
  step(s,p) {
    s.t++;
    // A jump selects an image, leaving the shell's playhead intact. Fit
    // the rest of the path to the remaining ticks, using only saved samples.
    const remaining=paths[p.path].images.length-1-s.jumpImage;
    s.i=s.jumpImage+Math.round(remaining*(s.t-s.jumpTick)/(end-s.jumpTick));
  },
  event(s,p,e) {
    if (e.id === 'param' && ['horizon','mode'].includes(e.key)) s.links = solve(p);
    if (e.id === 'saddle') choose(s,p,paths[p.path].images.findIndex(a=>a.s_mw===0));
    if (e.id === 'peak' && peakAvailable(p,s)) choose(s,p,s.links.peak);
    if (e.id === 'cross' && s.links.crossing!=null) choose(s,p,nearest(paths[p.path].images.map(a=>a.s_mw),s.links.crossing));
    if (e.id === 'clear') s.a = s.b = null;
    if (e.id !== 'point') return;
    if (e.view === 'diffraction') s.k=sampleIndex(e.x);
    else if (e.y < .5 && e.view === 'structure') {
      const n = cases[p.path].atoms.length;
      const atom = Math.min(n-1, Math.floor(e.x*n));
      if (s.a == null || s.b != null || s.a === atom) { s.a=atom; s.b=null; }
      else s.b=atom;
    } else choose(s,p,e.x*(paths[p.path].images.length-1));
  },
  measure:readout,
  metrics:{
    at:['Path',coordinate,4,'Zero is the transition state. Negative and positive values label opposite branches.'],
    energy:['E − saddle',unit,4,'Electronic energy relative to the saddle. A local path generally stops short of the minima.'],
    flux:['Link flux','',3,'Sum of the magnitudes of the two link derivatives along the path.'],
    bond1:['Breaking K','',4,'Gold. The C–C pair in the ring loses part of its bond order.'],
    bond2:['Forming K','',4,'Mint. The second monitored pair can stay below the coherence threshold.'],
    length1:['Breaking length','a₀',4,'Recorded three-dimensional distance between the first pair.'],
    length2:['Forming length','a₀',4,'Recorded three-dimensional distance between the second pair.'],
    alignment1:['Breaking c','',5,'Leading density singular value times the valence overlap factor.'],
    alignment2:['Forming c','',5,'Same electronic alignment for the new pair.'],
    distance:['Ruler','a₀',4,'Tap any two nuclei to measure their three-dimensional separation.'],
    guide:['Dotted guide','a₀',4,'Additional distance only. C4–C5 on the ring and O2–H7 in amide addition have no recorded link history.'],
    peak:['Peak location',coordinate,4,'Signed coordinate of the selected primary peak. A flat signal has no unique peak.'],
    crossing:['Link crossing',coordinate,4,'First crossing from positive to negative link difference, linearly estimated between saved images. Missing when the monitored links do not cross.'],
    archiveCross:['Archived crossing',coordinate,4,'Recorded forward crossover at the original relaxation time of 500.'],
    mismatch:['Directional gap','',5,'Sum of the absolute forward and reverse coupling differences at this geometry.'],
    area:['Gap area',coordinate,5,'Trapezoidal integral of the directional gap at the same relaxation time both ways. At 500 this reproduces the archived area.'],
    shuffled:['Shuffled error',coordinate,4,'Receipt mean absolute distance from zero after 200 random permutations of the original score.'],
    blocks:['Block error',coordinate,4,'Receipt mean absolute distance under circular shifts and shuffled contiguous blocks.'],
    randomCount:['Random peaks','',0,'How often the original score peaks at the current image after 200 permutations.'],
    blockCount:['Block peaks','',0,'How often the original score peaks here under all nonzero circular shifts and 40 permutations of contiguous blocks.'],
    relative:['E − reference',unit,4,'Barrier heights adds the archived barrier to the local energy. Fluoride uses saddle A as zero because its absolute barrier is missing.'],
    barrier:['Barrier',unit,3,'From separated reactants, the optimized proton-transfer minimum or the chloride entrance complex. Missing for fluoride attack.'],
    comparison:['Reference',unit,2,'Source comparisons use QMC for H₂ + D, CCSD(T) for proton transfer and chloride exchange, and an approximate CCSD(T) / DFT value for ring closure.'],
    overall:['Cl⁻ overall',unit,3,'Chloride substitution barrier from separated reactants.'],
    overallRef:['Cl⁻ comparison',unit,2,'Archived CCSD(T) comparison relative to separated reactants.'],
    second:['Amide TS2',unit,3,'Dehydration saddle relative to the same separated reagents as TS1. No second path is saved.'],
    gap:['Fluoride B − A',unit,3,'Saddle energy difference between C–F exchange and C–Cl displacement.'],
    imag:['Unstable modes','',0,'Negative modes below −15 cm⁻¹ at displacement 0.002 a₀ after rigid-mode projection.'],
    fine:['Finer check','',0,'Unstable modes at displacement 0.001 a₀.'],
    control:['FHF⁻ control','',0,'Imaginary modes at the symmetric bifluoride minimum. The negative control has no saddle.'],
    w6:['Six-atom loop','',7,'Signed cyclic trace for Diels–Alder only.'],
    wrong:['Other spin ΔE',unit,3,'Recorded higher-spin control minus the selected electronic energy, where available.'],
    scf:['SCF residual','',12,'Final self-consistent field residual at this geometry. This is a numerical convergence check.'],
    sensitivity:['Ring basis check',unit,3,'Diels–Alder barrier from 6-31G(d,p) single-point energies on the 6-31G(d) geometries.'],
    ...scatterMetrics,
  },
  probe, rows:table, camera:true,
  sound(s) { return linkTones(s.links.loss[s.i],s.links.gain[s.i]); },
  point:'Tap two atoms to measure their separation or tap the trace to visit an image.',
  renderer:reactionRenderer,
};

// Keep the height comparison outside the path plot. Literature values and
// untraced saddles have no position on the measured reaction coordinate.
function heights(g,frame,spec,row,xs,energy,index,opts) {
  const {width:w,height:h}=frame, box=graphBox(w,h,Math.max(.205,38/h),.425);
  const size=w<515?10:12, left=box.x, right=w-left;
  const offset=barrier(row)??0;
  const values=energy.map(v=>v+offset);
  const extra=comparison(row)??row.ts2_dehydration?.barrier_vs_sep_kcal??row.ddE_ChB_minus_ChA_kcal;
  const zero=w<420 && barrier(row)==null?'A · height missing':spec.zero;
  label(g,'Zero · '+zero,left,Math.max(8,h*.062),ICE,'left',size);
  label(g,unit,right,Math.max(8,h*.062),ICE,'right',size);
  graph(g,box,xs,[{values,colour:SKY}],index,
    {...opts,title:'Path energy',value:values[index].toFixed(4)});
  const start=left+size*11.4, stop=right-size*5.4;
  for (const [i,value] of [offset,extra].entries()) {
    const y=h*(.78+i*.116), colour=i===0?SKY:GOLD;
    const x=start+(stop-start)*value/Math.max(offset,extra);
    line(g,start,y,stop,y,alpha(ICE,.145));
    line(g,start,y-4,start,y+4,alpha(ICE,.45));
    if (x>start) {
      const bar=g.createLinearGradient(start,0,x,0);
      bar.addColorStop(0,alpha(colour,.18));
      bar.addColorStop(1,alpha(colour,.85));
      line(g,start,y,x,y,bar,4);
    }
    glow(g,x,y,14,colour,.45);
    dot(g,x,y,2.5,ICE);
    label(g,spec.levels[i],left,y,colour,'left',size);
    label(g,value.toFixed(i===1&&comparison(row)!=null?2:3),right,y,ICE,'right',size);
  }
}

function reactionRenderer(canvas) {
  const g = canvas.getContext('2d'), scene = molecularScene();
  const diffraction = diffractionView();
  let pick;
  return {
    pick:(x,y) => pick?.(x,y) ?? null,
    draw(s,p,frame) {
      const {width:w,height:h,view} = frame;
      begin(g,frame);
      const spec = cases[p.path], row = paths[p.path], {images} = row;
      if(view==='diffraction') {
        pick=diffraction(g,frame,spec,points(p.path,s.i),s.k);
        return;
      }
      const xs = images.map(a=>a.s_mw);
      const energy = images.map(a=>(a.E-row.E_ts)*HARTREE_KCAL);
      const short = w < 515;
      const k = s.links;
      const axis = 's · '+coordinate;
      const opts = {reference:0, axis, left:xs[0].toFixed(3), right:xs.at(-1).toFixed(3)};
      const bottom = Math.max(.085,Math.min(.17,24/h));
      const box = graphBox(w,h,.73,bottom);
      const size = short ? 10 : 11;
      const left = pairLabel(spec,spec.pairs[0]), right = pairLabel(spec,spec.pairs[1]);
      const graphPick = x => ({x:graphIndex(box,xs,x*w)/(xs.length-1),y:.75});
      pick = graphPick;
      if (view === 'heights') {
        heights(g,frame,spec,row,xs,energy,s.i,opts);
        pick=(x,y)=>y<.7?graphPick(x):null;
        return;
      }
      if (view === 'structure') {
        const xyz = points(p.path, s.i);
        const compact=h<210;
        const nodes = scene.draw(g,frame,spec,{
          coords:xyz,series:geometry[p.path].xyz,box:moleculeBox(w,h),selected:s.a,
          annotation:p.symbols,traces:p.traces,envelope:p.envelope,inlineGuide:compact,links:[
            {pair:spec.pairs[0],colour:GOLD,strength:k.loss[s.i]/2.25},
            {pair:spec.pairs[1],colour:AQUA,strength:k.gain[s.i]/2.25},
          ],
        });
        if (s.b != null) {
          const a = nodes[s.a], b = nodes[s.b];
          g.save();
          g.beginPath();
          g.rect(0,19,w,h*.64-19);
          g.clip();
          line(g,a.x,a.y,b.x,b.y,alpha(ICE,.83));
          mark(g,b.x,b.y);
          g.restore();
          label(g,distance(s,p).toFixed(3)+' a₀',cap((a.x+b.x)/2,37,w-37),
            cap((a.y+b.y)/2-11,26,h*.55),ICE,'center',size);
        }
        pick = (x,y) => y < .64 ? scene.pick(x*w,y*h) : graphPick(x);
        const yt = Math.max(11,h*.048),gap=compact?' K ':' · K ',edge=compact?38:box.x;
        label(g,left+gap+k.loss[s.i].toFixed(2),edge,yt,GOLD,'left',size);
        label(g,right+gap+k.gain[s.i].toFixed(2),w-edge,yt,AQUA,'right',size);
        if (compact&&p.envelope) label(g,w<310?'T0':'Free atoms',w/2,yt,MUTED,'center',size);
        else if (!short) label(g,spec.caption,w/2,yt,ICE,'center',size+1);
        graph(g,box,xs,[{values:energy,colour:SKY}],s.i,{
          ...opts,title:'E − saddle', value:energy[s.i].toFixed(3)+' kcal/mol',
        });
        return;
      }
      const {top,low,compact,header}=pairedGraphs(w,h,view==='directions'||view==='nulls');
      const upper={...opts,axis:compact?false:axis};
      if (view === 'links') {
        graph(g,top,xs,[{values:k.loss,colour:GOLD},{values:k.gain,colour:AQUA}],s.i,
          {...upper,tight:true,title:'K · '+left+' / '+right,value:k.loss[s.i].toFixed(3)+' / '+k.gain[s.i].toFixed(3)});
        const series=['break','form'].map((side,i)=>({
          values:images.map(a=>p.lower==='length'?a['r_'+side]:a[side][p.lower]),colour:i?AQUA:GOLD,
        }));
        const value=series.map(q=>q.values[s.i].toFixed(3)).join(' / ');
        if (p.lower==='c_AB') series.push({values:xs.map(()=>2/3),colour:ICE,dashed:true,points:false});
        graph(g,low,xs,series,s.i,{...opts,tight:true,title:lowerTrace[p.lower],value});
      } else if (view==='directions') {
        const mode={live:'Forward',reverse:'Reverse',instant:'Instant',frozen:'Frozen'}[p.mode];
        if (header) {
          label(g,mode+' · K',box.x,h*.061,ICE,'left',size);
          label(g,'Gap '+k.gaps[s.i].toFixed(4),w-box.x,h*.061,ICE,'right',size);
        }
        for (const [target,which,c,title] of [[top,'loss',GOLD,left],[low,'gain',AQUA,right]]) {
          const values=k[which], other=k.back[which];
          graph(g,target,xs,[{values,colour:c},{values:other,colour:ICE,dashed:true,points:false}],s.i,
            {...(target===top?upper:opts),tight:true,title,value:values[s.i].toFixed(4)+' / '+other[s.i].toFixed(4)});
        }
      } else if(view==='nulls') {
        const loc=row.ts_localization, peak=loc.s_peak_primary_living;
        const targets={...opts,reference:peak};
        const a=row.null_peak_counts.shuffled,b=row.null_peak_counts.smooth_block;
        const total=xs.length-1+40;
        if (header) {
          label(g,'Archived peak',box.x,h*.061,ICE,'left',size);
          label(g,peak.toFixed(3)+' '+coordinate,w-box.x,h*.061,ICE,'right',size);
        }
        graph(g,top,xs,[{values:a,colour:AQUA,stems:true}],s.i,
          {...targets,axis:upper.axis,title:'Permutations',value:a[s.i]+' / 200'});
        graph(g,low,xs,[{values:b,colour:GOLD,stems:true}],s.i,
          {...targets,title:'Shifts + blocks',value:b[s.i]+' / '+total});
      } else {
        const loop = p.path === 'R4';
        const sig = loop ? images.map(a=>Math.abs(a.W6)) : k.flux;
        graph(g,top,xs,[{values:sig,colour:PINK}],s.i,{...upper,title:loop?'Signal · |W₆|':'Signal · flux',
          value:peakAvailable(p,s)?'Peak '+xs[k.peak].toFixed(3):'Flat'});
        graph(g,low,xs,[{values:loop?k.flux:energy,colour:SKY}],s.i,{
          ...opts,title:loop?'Link flux':'E − saddle',value:loop?k.flux[s.i].toFixed(4):energy[s.i].toFixed(3)+' kcal/mol',
        });
      }
    },
  };
}
