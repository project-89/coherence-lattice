import {cap, proof, readData} from './physics.js';
import {chemistryLink, reactionSource, torsionSource} from './chemistry.js';
import {AQUA, begin, field, GOLD, graph, graphBox, graphIndex, ICE, label, line, linearGrid, mark, MUTED, pairedGraphs, ring, SKY} from './art.js';
import {arcLegend, moleculeBox, molecularScene} from './molecule.js';
import {diffractionView, prepareScattering, sampleIndex, scatterControl, scatterEquation, scatterMetrics, scatterProof, scatterReadout, scatterSource} from './scattering.js';

let data, sections, changes;
const diverging=[[255,236,185],[255,158,77],[180,76,49],[75,36,44],[4,11,20],
  [6,43,67],[5,109,133],[80,220,200],[210,255,233]];
const spec = {
  atoms:['C','O','N','H','H','H'], camera:[-.41,-.8,-.075], size:.89,
  scaffold:[[0,3],[2,4],[2,5]],
};
const channels = {b2_pi_CN:'C–N · second',b1_sig_CN:'C–N · first',b2_pi_CO:'C–O · second'};
const image = s => data.scan[s.i];
const sectionValue = (s,delta=false) => linearGrid((delta?changes:sections)[s.i],data.grid,s.u,s.v);
function decodeSection(text, decode) {
  if (!text.startsWith('b64:')) throw new Error('Unknown density section encoding.');
  const raw=atob(text.slice(4));
  return Float64Array.from({length:raw.length/2},(_,i)=>decode(raw.charCodeAt(2*i)+256*raw.charCodeAt(2*i+1)));
}
function stepIndex(s,p) {
  s.i = cap(s.i + (p.direction === 'forward' ? 1 : -1),0,6);
}
export const torsion = {
  id:'torsion',title:'The amide twist',question:'Why is this bond hard to turn?',
  lead:'Rotate the two hydrogens on nitrogen and inspect what changes inside the carbon–nitrogen bond.',
  kind:'hybrid',accent:GOLD,rate:1,end:6,
  controls:[
    {id:'direction',label:'Scan',options:[['forward','0° to 90°'],['backward','90° to 0°']],value:'forward',restart:true,
      help:'Replay seven rigid formamide geometries. Reverse order visits the same calculations.'},
    {id:'channel',label:'Highlight',options:Object.entries(channels),value:'b2_pi_CN',
      help:'Choose a singular value of the electronic density between two atoms. The ribbon width follows this channel.'},
    {id:'traces',label:'Show rotation arcs',value:true,advanced:true,help:'Connect the seven sampled positions of each moving hydrogen.'},
    scatterControl,
  ],
  actions:[
    {id:'flat',label:'Flat',help:'Return to the optimized planar molecule.'},
    {id:'twist',label:'Quarter turn',help:'Move the N–H pair to the last recorded angle.'},
    {id:'next',label:'One angle',help:'Move by 15 degrees in the selected direction.'},
  ],
  views:[['molecule','Molecule'],['section','Through the bond'],['change','Density change'],['scan','Energy and sharing'],['diffraction','Diffraction']],
  presets:[
    {title:'Look along the bond',params:{direction:'forward',channel:'b2_pi_CN'},try:'Use Through the bond, then compare a quarter turn with Flat.',notice:'The total density near the centre barely shifts despite the energy cost.'},
    {title:'Undo the turn',params:{direction:'backward',channel:'b2_pi_CO'},try:'Compare the oxygen side with the nitrogen side.',notice:'The second C–O channel falls back while the second C–N channel recovers.'},
  ],
  steps:[
    {title:'Follow the two hydrogens',try:'Orbit the molecule and switch between Flat and Quarter turn.',notice:'Both hydrogens rotate about C–N. The length of C–N stays fixed.'},
    {title:'Separate two channels',try:'Open Energy and sharing. Compare the first and second C–N channels.',notice:'The second channel falls much more. A first-channel alignment can miss much of the effect.'},
    {title:'Probe the middle',try:'Tap the density section at the C–N midpoint.',notice:'Total density there rises slightly even as the second channel shrinks. A single pixel cannot measure a bond order.'},
    {title:'Find the difference',try:'Open Density change and compare Flat with Quarter turn.',notice:'Gold shows density lost since the flat pose. Mint shows density gained. Both colours use the same scale across all seven angles.'},
  ],
  science:{
    principle:'A strong first channel of electron sharing persists when the molecule twists. A second channel weakens. In the same calculation, the second carbon–oxygen channel grows as the energy rises.',
    equations:[{
      tex:String.raw`[[order|B_{AB}]]=\left\|[[block|D_{AB}]]\right\|_F^2=\sum_j [[channel|\sigma_j]]^2`,
      terms:{
        order:['Wiberg bond index','B sub A B','Sum of squared entries of the density block in an orthonormal basis.','state'],
        block:['Shared density','D sub A B','The block of the Löwdin density matrix connecting orbitals on two atoms.','struct'],
        channel:['Channel strength','sigma sub j','The j-th singular value. The second is a proxy for π sharing in this example.','state'],
      },note:'The first two channels need not exhaust the index. Their individual sizes are distinct from the total density at a point.',
    },scatterEquation],
    method:'PRELIMINARY / EXPLORATORY · LP-096 R1, R5. The recorded 6-31G(d,p) Hartree–Fock scan rotates only the two N–H vectors, without relaxing the rest. Coordinates were recovered with the original solver and all archived scan entries matched. The 81 × 81 sections give total density across the C–N midpoint plane from replayed orbitals. Up points toward projected oxygen. Changes from 0° are calculated before 16-bit encoding. Both maps use nonlinear contrast. The midpoint reading retains full precision. The browser computes diffraction for each structure.',
    limits:'This calculation covers formamide, a small amide surrogate. The electronic energy rises by 24.88 kcal/mol for the rigid turn. Free energies and polypeptide folding lie outside this scan. The coupling shown is an equilibrium diagnostic. The effective energy scale for feedback remains open. G07 failed separately on He₂.',
    challenge:'Would the second channel still separate flat and twisted geometries if the other coordinates were allowed to relax at each angle?',
    proofs:[proof(96,'bond_order_unitary_invariance_and_nonneg','For positive-definite overlap and unitary rotation of occupied columns, the Löwdin–Wiberg index is invariant. Its squared-norm representation is nonnegative.'),scatterProof],
    sources:[torsionSource,reactionSource,scatterSource],links:[chemistryLink],
  },
  async prepare() {
    if (data) return;
    const [scan] = await Promise.all([readData('genesis/matter-torsion'), prepareScattering()]);
    const flat=decodeSection(scan.referenceSection,x=>(x/65535)**2);
    changes=scan.scan.map((a,i)=>i?decodeSection(a.change,x=>(x-32767)*scan.changeExtent/32767):new Float64Array(flat.length));
    sections=changes.map(delta=>flat.map((q,i)=>Math.max(0,q+delta[i])));
    data = scan;
  },
  init(p) { return {t:0,i:p.direction==='forward'?0:6,u:.5,v:.5,k:15}; },
  step(s,p) { s.t++; stepIndex(s,p); },
  event(s,p,e) {
    if (e.id === 'flat') s.i=0;
    if (e.id === 'twist') s.i=6;
    if (e.id === 'next') stepIndex(s,p);
    if (e.id === 'point') {
      if (e.view === 'section' || e.view === 'change') { s.u=e.x; s.v=e.y; }
      else if (e.view === 'diffraction') s.k=sampleIndex(e.x);
      else s.i=Math.round(6*e.x);
    }
  },
  measure(s) {
    const a = image(s);
    return {angle:a.omega_deg,cost:a.dE_rot_kcal,pi:a.b2_pi_CN,sigma:a.b1_sig_CN,other:a.b2_pi_CO,
      order:a.BW_CN,coupling:a.K_star_CN,mid:a.midpoint,pixel:sectionValue(s),delta:sectionValue(s,true),length:data.R_CN_eq_ang,
      ...scatterReadout(spec,a.xyz,s.k)};
  },
  metrics:{
    angle:['Rotation','°',0,'Rigid turn from the optimized plane.'],
    cost:['Twist cost','kcal/mol',3,'Electronic energy above the planar reference. A residual smaller than 10⁻¹⁰ kcal/mol rounds to zero in the plot.'],
    pi:['C–N second','',4,'Second singular value of the carbon–nitrogen density block.'],
    sigma:['C–N first','',4,'First singular value of the same density block.'],
    other:['C–O second','',4,'Second singular value of the carbon–oxygen block.'],
    order:['C–N index','',4,'Sum of all squared singular values.'],
    coupling:['C–N equilibrium K','',5,'Steady coupling inferred from the first channel and overlap factor.'],
    mid:['Midpoint','e/a₀³',6,'Full precision total electron density halfway from C to N.'],
    pixel:['Section probe','e/a₀³',5,'Interpolated from the compressed cross section. Use the midpoint reading to resolve small shifts.'],
    delta:['Probe change','e/a₀³',6,'Change from 0° at the probe. Differences were taken before compression. At a mesh point the encoding error is below 0.00000041 e/a₀³.'],
    length:['C–N length','Å',5,'Fixed at its optimized value throughout the scan.'],
    ...scatterMetrics,
  },
  probe(s,p) {
    return channels[p.channel]+' channel '+image(s)[p.channel].toFixed(4)+' · '+image(s).omega_deg+'° of rigid rotation. Only the two N–H vectors turn.';
  },
  rows() {
    return {columns:['Angle °','ΔE kcal/mol','C–N first','C–N second','C–N index','C–O second','C–O index',
      'C–N alignment','C–N K*','Midpoint e/a₀³',...spec.atoms.flatMap((a,i)=>['x','y','z'].map(d=>a+(i+1)+' '+d+' a₀'))],
      rows:data.scan.map(a=>[a.omega_deg,a.dE_rot_kcal,a.b1_sig_CN,a.b2_pi_CN,a.BW_CN,a.b2_pi_CO,a.BW_CO,a.c_CN,a.K_star_CN,a.midpoint,...a.xyz.flat()])};
  },
  camera:true,point:'Tap a recorded angle or probe the same location in both density maps.',
  renderer(canvas) {
    const g = canvas.getContext('2d'), scene = molecularScene();
    const diffraction = diffractionView();
    let pick, cache;
    return {
      pick:(x,y) => pick?.(x,y) ?? null,
      draw(s,p,frame) {
        const {width:w,height:h,view,zoom=1,dpr=1} = frame;
        begin(g,frame);
        const a = image(s), monitor = p.channel;
        if (view === 'diffraction') {
          pick = diffraction(g,frame,spec,a.xyz,s.k);
          return;
        }
        if (view === 'section' || view === 'change') {
          const delta=view==='change';
          const size = Math.min(w*.81,h*.73)*zoom;
          const edge = Math.max(128,Math.min(720,Math.round(size*dpr)));
          const x = (w-size)/2, y=(h-size)/2;
          const key = [view,s.i,edge].join();
          if (cache?.key !== key) {
            const grid=(delta?changes:sections)[s.i];
            const colour=(u,v)=>{
              const q=linearGrid(grid,data.grid,u,v);
              return delta ? .5+.5*Math.asinh(4*q/data.changeExtent)/Math.asinh(4) : Math.cbrt(q/.5);
            };
            cache = {key,canvas:field(edge,edge,colour,delta?21:15,delta?diverging:undefined)};
          }
          g.drawImage(cache.canvas,x,y,size,size);
          for (const r of [1,2,3]) ring(g,w/2,h/2,r*size/6,'#e2fbff38',.75);
          line(g,w/2,y,w/2,y+size,'#e2fbff38',.75);
          line(g,x,h/2,x+size,h/2,'#e2fbff38',.75);
          mark(g,x+s.u*size,y+s.v*size);
          const font=w<460?10:11;
          label(g,(delta?'Δρ · ':'C–N · ')+a.omega_deg+'°',w*.075,h*.065,ICE,'left',font);
          label(g,'1 a₀ / ring',w*.925,h*.065,MUTED,'right',font);
          if (delta) {
            label(g,'Loss',w*.075,h*.935,GOLD,'left',font);
            label(g,'Gain',w*.925,h*.935,AQUA,'right',font);
            if (s.i===0) label(g,'Flat reference',w/2,h*.34,ICE,'center',font);
          }
          const value=sectionValue(s,delta);
          label(g,'≈ '+(delta&&value>0?'+':'')+value.toFixed(5)+' e/a₀³',w/2,h*.935,ICE,'center',font);
          pick = (u,v) => {
            const a = (u*w-x)/size, b = (v*h-y)/size;
            return a<0 || a>1 || b<0 || b>1 ? null : {x:a,y:b};
          };
          return;
        }
        const xs=data.scan.map(a=>a.omega_deg), pair=pairedGraphs(w,h);
        const box=view==='scan'?pair.low:graphBox(w,h,.73,Math.max(.085,Math.min(.17,24/h)));
        const opts = {left:'0°',right:'90°',axis:'Rigid turn'};
        pick = (x,y) => view==='molecule' && y<.65 ? null : {x:graphIndex(box,xs,x*w)/6,y:.8};
        if (view === 'molecule') {
          const cn = monitor !== 'b2_pi_CO';
          scene.draw(g,frame,spec,{coords:a.xyz,series:data.scan.map(t=>t.xyz),box:moleculeBox(w,h),traces:p.traces,envelope:p.envelope,inlineGuide:h<210,
            links:[{pair:cn?[0,2]:[0,1],colour:AQUA,strength:a[monitor]},{pair:cn?[0,1]:[0,2]}]});
          if (w>600) arcLegend(g,w*.87,.37*h,Math.min(w,h)*.10,a.omega_deg);
          const yy=Math.max(10,.057*h);
          label(g,channels[monitor]+' · '+a[monitor].toFixed(4),box.x,yy,AQUA);
          label(g,(h<210&&p.envelope?'T0 · ':'')+a.omega_deg+'°',w-box.x,yy,ICE,'right');
        } else {
          const other = monitor === 'b2_pi_CO' ? 'b2_pi_CN' : 'b2_pi_CO';
          graph(g,pair.top,xs,[{values:data.scan.map(q=>q[monitor]),colour:AQUA},{values:data.scan.map(q=>q[other]),colour:SKY}],s.i,
            {...opts,axis:pair.compact?false:opts.axis,title:channels[monitor]+' / '+(other==='b2_pi_CN'?'C–N':'C–O'),value:a[monitor].toFixed(3)+' / '+a[other].toFixed(3),lo:.38,hi:1});
        }
        graph(g,box,xs,[{values:data.scan.map(q=>q.dE_rot_kcal),colour:GOLD}],s.i,
          {...opts,lo:0,title:'Twist energy',value:Number(a.dE_rot_kcal.toFixed(3)).toFixed(3)+' kcal/mol'});
      },
    };
  },
};
