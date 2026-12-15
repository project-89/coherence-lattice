import {cap, densityFunction, proof, readData, relax} from './physics.js';
import {bondSource, chemistryLink, linkEquation, linkTones} from './chemistry.js';
import {cloudView} from './bond-cloud.js';
import {alpha, AQUA, begin, field, glow, GOLD, graph, graphBox, graphIndex, ICE, label, line, mark, MUTED, PINK, ring, SKY} from './art.js';

let bases, arms;
const feedback = p => arms.find(a=>a.Lambda_Ha===Number(p.feedback));
const probeSpan = 64;
const times=Array.from({length:201},(_,i)=>i*.2);
const kinds = {singlet:'H₂ · singlet',triplet:'H₂ · triplet',helium:'He₂ · closed shell'};
const grid = [.6,.8,1,1.2,1.3,1.4,1.5,1.6,1.8,2,2.2,2.4,2.6,3,3.5,4,5,6];
const row = (s,p) => bases[p.basis][p.species][s.i];
function density(s,p,isolated=false) {
  const tag=p.species==='helium'?'He2':'H2', basis=bases[p.basis], a=row(s,p);
  return densityFunction(basis[tag+'_orbitals'],isolated?{R:a.R,P:basis[tag+'_isolated']}:a);
}
function frameBox(w,h,r) {
  const scale = Math.min(w/(r+4.8),h/4.8);
  return {scale,span:w/scale,height:h/scale};
}
function select(s,index) {
  s.i = cap(index,0,grid.length-1);
  s.changed = true;
  s.sampled = false;
  s.x = s.z = 0;
}
export const bonding = {
  id:'bonding',title:'A covalent bond',question:'Does a bright bridge mean binding?',
  lead:'Stretch hydrogen, change its spin state and watch a living coupling respond to the same electronic calculation.',
  kind:'hybrid',accent:'#ffcc88',rate:20,end:200,
  controls:[
    {id:'species',label:'Electron state',options:Object.entries(kinds),value:'singlet',restart:true,
      help:'Compare two spin states of H₂ with the closed-shell helium control. Each starts with the same coupling.'},
    {id:'start',label:'Initial separation',options:grid.map(r=>[String(r),r.toFixed(1)+' a₀']),value:'1.4',restart:true,
      help:'Select one of 18 calculated separations. The nuclei are fixed between interventions.'},
    {id:'basis',label:'Orbital basis',options:['STO-3G','6-31G','6-31G(d,p)'].map(s=>[s,s]),value:'6-31G(d,p)',restart:true,
      help:'Larger sets add ways to represent the electronic state. At large distances, even the sign of the He₂ energy difference changes.'},
    {id:'frozen',label:'Freeze coupling',value:false,advanced:true,
      help:'The static control holds K at its current value. From the start this equals 0.5.'},
    {id:'level',label:'Cloud surface',value:.045,min:.015,max:.24,step:.005,unit:' e/a₀³',advanced:true,
      help:'The Bond cloud surface follows this electron density. Higher levels expose the inner regions. Surface colour shows change from the two isolated atoms.'},
    {id:'feedback',label:'Feedback comparison',value:'0.05',advanced:true,options:[['0.01','0.01 Eh'],['0.05','0.05 Eh']],
      help:'In H₂ feedback only, compare this supplied energy scale with zero. This is a separate recorded Hartree–Fock sweep.'},
  ],
  views:[['cloud','Bond cloud'],['density','Electron density'],['curves','Energy wells'],['response','Link history'],['feedback','H₂ feedback']],
  actions:[
    {id:'stretch',label:'Pull apart',help:'Set R to 6 a₀. Keep the current coupling as the next starting point.'},
    {id:'join',label:'Bring close',help:'Set R to 1.4 a₀ without resetting the link.'},
  ],
  presets:[
    {title:'Release a bond',params:{species:'singlet'},events:[{tick:100,id:'stretch'}],try:'Watch Link history through the halfway pull.',notice:'The electronic state switches at the intervention. Its coupling retains the previous value and then relaxes.'},
    {title:'Same atoms, different spin',params:{species:'triplet'},try:'Check the midpoint and the sign of the energy.',notice:'There is density at the centre even though the interaction energy is positive here.'},
    {title:'When the cloud splits',params:{start:'2',level:.10},try:'Compare singlet and triplet H₂ at 2 a₀ on the same surface level.',notice:'The singlet has a connected surface at this level. The triplet has two islands. Changing the level alone can also change connectivity.'},
    {title:'The helium miss',params:{species:'helium',start:'6'},try:'At 6 a₀ switch between 6-31G(d,p) and STO-3G.',notice:'The energy difference flips sign. Gate G07 required every sampled value to be positive.'},
  ],
  steps:[
    {title:'See where charge moves',try:'Rotate the Bond cloud and change its level under More controls. Tap the surface.',notice:'Mint marks gain over two isolated atoms at the same positions. Gold marks loss. The white ring follows equivalent points around the axis.'},
    {title:'Read the cross section',try:'Open Electron density and tap between the two nuclei. Try the same position in a triplet.',notice:'Colour here shows total electron density. The thin central line encodes the separate living coupling.'},
    {title:'Move the nuclei',try:'Find the low point on Energy wells. Tap further right or use Pull apart.',notice:'Above the dissociation limit the energy difference is positive. At long range the hydrogen singlet approaches zero.'},
    {title:'Follow the link',try:'Switch to Link history and freeze the coupling partway through.',notice:'The dashed control is fixed at the original 0.5. A late freeze keeps the value reached at the instant of the change.'},
    {title:'Listen for agreement',try:'Enable sound and press play. Pull the atoms apart.',notice:'The left tone follows K and the right follows its target. The pitches approach one another as the link adjusts. They represent coupling values only.'},
    {title:'Check the negative',try:'Load The helium miss and examine the sign at the largest distance.',notice:'The closed-shell alignment stays low, yet one energy test fails. Those are different checks.'},
    {title:'Let the link act back',try:'Open H₂ feedback. Compare the two energy scales under More controls.',notice:'This separate hydrogen calculation lets the link influence the orbitals. A larger supplied energy scale slightly shortens the equilibrium distance.'},
  ],
  science:{
    principle:'A pair can share space without forming a strong link. The calculation projects onto symmetric and antisymmetric combinations of two isolated 1s orbitals. Only excess population in the symmetric combination contributes to the alignment.',
    equations:[{
      tex:String.raw`[[align|c]]=\frac{2[[overlap|s]]}{1+s^2}\frac{\max(0,[[bond|n_g]]-[[anti|n_u]])}{[[number|N]]}`,
      terms:{
        align:['Electronic alignment','c','The electronic input to the living link.','state'],
        overlap:['Orbital overlap','s','Shared amplitude of the two reference orbitals.','struct'],
        bond:['Symmetric population','n sub g','Population projected onto the normalized sum of the two orbitals.','state'],
        anti:['Antisymmetric population','n sub u','Population projected onto the normalized difference.','state'],
        number:['Electron count','N','Two in hydrogen and four in helium.','param'],
      },note:'The subspace is fixed by isolated atoms in the selected basis.'},linkEquation,{
      tex:String.raw`[[total|I]]=[[electronic|E_{\rm BO}]]+[[scale|\Lambda]]\left([[cost|\tfrac{K^2}{6}]]-[[gain|c\log I_0(K)]]\right)`,
      terms:{
        total:['Total energy','I','The energy minimized in the separate reciprocal hydrogen calculation.','state'],
        electronic:['Molecular energy','E B O','The conventional Hartree–Fock energy including nuclear repulsion.','state'],
        scale:['Energy scale','lambda','An external choice in hartree. Zero gives the control without feedback.','param'],
        cost:['Coupling cost','K squared over six','The quadratic penalty for strengthening the link.','struct'],
        gain:['Alignment contribution','c log I zero of K','Electronic alignment times the log of a modified Bessel function.','op'],
      },note:'H₂ feedback replays three restricted Hartree–Fock calculations in 6-31G(d,p). The two traces show changes from zero feedback at the same separation. The dashed vertical line marks the separately optimized minimum. The binding energy uses two isolated atoms.'}],
    method:'PRELIMINARY / EXPLORATORY · LP-096 R1. The archive supplies full configuration interaction for H₂ and restricted Hartree–Fock for He₂. The browser evaluates replayed one-particle density matrices with contracted Gaussian orbitals. The central plane uses logarithmic contrast and a separate scale for helium. The cloud traces one density level on a cylindrical grid. Its colours compare with two isolated atoms in the same basis. The browser advances CliffordCLR with RK4 from K = 0.5 in steps of 0.05 over 40 relaxation units. Distance changes are deliberate jumps.',
    limits:'The live link reads the electronic state without changing it. HYPOTHESIS · The choice of electronic observable as physical link alignment and the feedback energy scale in the separate reciprocal sweep are supplied. The effective field theory bridge remains open. The run passed 11 of 12 gates. G07 failed because He₂ at 6 a₀ reached −1.605 μEh in 6-31G(d,p). Basis sharing can bias this difference. These calculations do not establish helium binding.',
    challenge:'Does the negative tail survive a counterpoise calculation in which separated atoms have access to the same basis functions as the pair?',
    proofs:[proof(96,'two_center_pauli_covalency_and_clr_attraction_law','The stated occupation bounds constrain triplet and closed-shell alignment below one half. Attraction of a positive equilibrium requires the theorem’s positive-solution and fixed-alignment hypotheses.'),
      proof(96,'hydrogen_dimer_B1_living_covalent_bridge','For a specified substrate, coordination between zero and eight and sufficient overlap and bonding margins, the hydrogen package gives an atomic energy error bound and attraction to positive U(1) and SU(2) equilibria. Polarized triplet links decay. The physical assignment of alignment and feedback energy remains a hypothesis.')],
    sources:[bondSource],links:[chemistryLink],
  },
  async prepare() {
    if (bases) return;
    const data = await readData('genesis/matter-bonds');
    bases = data.bases;
    arms = data.reciprocal;
  },
  init(p) {
    return {t:0,i:grid.indexOf(Number(p.start)),K:.5,log:[.5],changed:p.frozen,x:0,z:0,sampled:false,j:4};
  },
  step(s,p) {
    if (!p.frozen) s.K = relax(row(s,p).c,s.K,.2,4);
    s.t++;
    s.log.push(s.K);
  },
  event(s,p,e) {
    if (e.id==='stretch') select(s,grid.length-1);
    if (e.id==='join') select(s,grid.indexOf(1.4));
    if (e.id==='param' && e.key==='frozen') s.changed=true;
    if (e.id==='point') {
      if (e.view==='density' || e.view==='cloud') {
        s.z=(e.x-.5)*probeSpan;
        s.x=(e.y-.5)*probeSpan;
        s.sampled=true;
      } else if (e.view==='feedback') {
        s.j=Math.round(e.x*(arms[0].curve.length-1));
      } else select(s,Math.round(e.x*(grid.length-1)));
    }
  },
  measure(s,p) {
    const a = row(s,p), rho = density(s,p), arm=feedback(p);
    const single=density(s,p,true), local=rho(s.x,s.z);
    const q=arm.curve[s.j], control=arms[0].curve[s.j];
    return {coupling:s.K,delta:1000*a.delta,c:a.c,R:a.R,rho:local,mid:rho(0,0),
      gained:local-single(s.x,s.z),gainMid:rho(0,0)-single(0,0),overlap:a.s,even:a.ng,odd:a.nu,
      time:.2*s.t,steady:a.star,receipt:a.K40,difference:s.t===200&&!s.changed?s.K-a.K40:null,
      eq:arm.R_eq_bohr,well:1000*arm.D_e_Ha,probeR:q.R,shift:1000*(q.I_tot-control.I_tot),link:q.K_star-control.K_star};
  },
  metrics:{
    coupling:['Living link K','',5,'Current coupling. The frozen control holds its current value.'],
    delta:['Pair − atoms','mEh',6,'Total energy minus the energies of two isolated atoms in this basis. Negative values lie below that reference.'],
    c:['Alignment','',5,'Symmetric population excess weighted by isolated-orbital overlap.'],
    R:['Separation','a₀',1,'Distance between the two fixed nuclei, in Bohr radii.'],
    rho:['Density probe','e/a₀³',5,'Electron density evaluated directly at the probe. A tap on the cloud refines the first level crossing against the full orbital calculation.'],
    mid:['Midpoint','e/a₀³',5,'Centre of the two nuclei, independent of probe position.'],
    gained:['Probe gain','e/a₀³',5,'Molecular density minus the two isolated-atom densities at this location.'],
    gainMid:['Midpoint gain','e/a₀³',5,'Excess or deficit above the isolated-atom sum at the midpoint.'],
    overlap:['Overlap','',5,'Overlap of the two isolated reference orbitals.'],
    even:['Symmetric','e',5,'Population projected onto the normalized sum of the two orbitals.'],
    odd:['Antisymmetric','e',5,'Population projected onto their normalized difference.'],
    time:['Relaxation time','',1,'Model time, independent of the playback speed.'],
    steady:['Equilibrium K','',5,'Fixed point inferred from the selected alignment.'],
    receipt:['Archived K at 40','',6,'Reference value at constant separation and without freezes.'],
    difference:['Final error','',10,'Live value minus recorded value at time 40. Only defined for a matched uninterrupted run.'],
    eq:['H₂ feedback Rₑ','a₀',6,'Equilibrium separation in the separate reciprocal hydrogen sweep.'],
    well:['Feedback binding','mEh',5,'Energy needed to separate the equilibrium hydrogen pair into isolated atoms.'],
    probeR:['Feedback probe','a₀',2,'One of eleven sampled distances on the separate H₂ feedback curves.'],
    shift:['H₂ energy shift','mEh',6,'Recorded total energy change from zero feedback at the selected probe distance.'],
    link:['H₂ link shift','',6,'Change in equilibrium coupling from zero feedback at this distance.'],
  },
  probe(s,p) {
    const a = row(s,p);
    const note = p.species==='helium' ? 'G07 failed. At 6 a₀ this basis gives '+(1e6*bases[p.basis].helium.at(-1).delta).toFixed(3)+' μEh.' :
      'At fixed separation the density stays constant while a living link relaxes.';
    return (p.frozen?'Frozen control · ':'')+'R = '+a.R.toFixed(1)+' a₀ · '+note;
  },
  rows(s,p) {
    return {columns:['R a₀','E Eh','Pair − atoms Eh','Alignment','Equilibrium K','Living K at 40','Midpoint e/a₀³',
      'Isolated sum at midpoint e/a₀³','Overlap','Symmetric population','Antisymmetric population'],
      rows:bases[p.basis][p.species].map((a,i)=>[a.R,a.E,a.delta,a.c,a.star,a.K40,
        density({i},p)(0,0),density({i},p,true)(0,0),a.s,a.ng,a.nu])};
  },
  sound(s,p) { return linkTones(s.K,row(s,p).star); },
  camera:true,point:'Probe the density, orbit the cloud or tap a separation on a curve. H₂ feedback has its own probe.',
  renderer:bondRenderer,
};

function bondRenderer(canvas) {
  const g = canvas.getContext('2d');
  let cached, pick, cloud;
  return {
    destroy:()=>cloud?.destroy(),
    pick:(x,y) => pick?.(x,y) ?? null,
    draw(s,p,frame) {
      const {width:w,height:h,dpr=1,view} = frame;
      const a = row(s,p), colour = p.frozen ? MUTED : GOLD;
      begin(g,frame);
      if(view==='cloud') {
        cloud??=cloudView();
        pick=cloud.draw(g,frame,s,p,a,density(s,p),density(s,p,true),kinds[p.species],probeSpan);
        return;
      }
      const bottom=Math.max(.085,24/h);
      if (view==='feedback') {
        const arm=feedback(p), ref=arms[0];
        const rs=arm.curve.map(q=>q.R);
        const energy=arm.curve.map((q,i)=>1000*(q.I_tot-ref.curve[i].I_tot));
        const links=arm.curve.map((q,i)=>q.K_star-ref.curve[i].K_star);
        const box=graphBox(w,h,.20,.56), lower=graphBox(w,h,.65,bottom);
        const opts={axis:'R · a₀',reference:arm.R_eq_bohr};
        const font=w<450?10:11;
        label(g,'H₂ · RHF · Λ '+p.feedback+' Eh',box.x,h*.06,ICE,'left',font);
        label(g,'Rₑ '+arm.R_eq_bohr.toFixed(5)+' a₀',w-box.x,h*.06,AQUA,'right',font);
        graph(g,box,rs,[{values:energy,colour:SKY}],s.j,
          {...opts,title:'ΔI vs Λ = 0',value:energy[s.j].toFixed(5)+' mEh'});
        graph(g,lower,rs,[{values:links,colour:GOLD}],s.j,
          {...opts,title:'ΔK* vs Λ = 0',value:links[s.j].toFixed(6)});
        pick=x=>({x:graphIndex(lower,rs,x*w)/(rs.length-1),y:.75});
        return;
      }
      if (view==='density') {
        const {scale,span,height} = frameBox(w,h,a.R);
        const left = w/2-a.R*scale/2, right = w-left;
        const key = [w,h,dpr,s.i,p.species,p.basis].join();
        if (cached?.key !== key) {
          const rho=density(s,p), W=Math.min(1450,Math.ceil(w*dpr)), H=Math.min(980,Math.ceil(h*dpr));
          // Homonuclear symmetry reduces the computation to one quadrant.
          const nx=240, ny=135, q=new Float64Array((nx+1)*(ny+1));
          const top = p.species==='helium' ? 3.8 : .47;
          for (let j=0;j<=ny;j++) for(let i=0;i<=nx;i++)
            q[j*(nx+1)+i] = Math.log1p(500*rho(height*j/(2*ny),span*i/(2*nx)))/Math.log1p(500*top);
          const layer=field(W,H,(x,y)=>{
            const u=Math.abs(2*x-1)*nx, v=Math.abs(2*y-1)*ny;
            const ix=Math.min(nx-1,Math.floor(u)), iy=Math.min(ny-1,Math.floor(v));
            const a=u-ix,b=v-iy,l=iy*(nx+1)+ix;
            return (1-b)*((1-a)*q[l]+a*q[l+1])+b*((1-a)*q[l+nx+1]+a*q[l+nx+2]);
          },16);
          cached={layer,key};
        }
        g.drawImage(cached.layer,0,0,w,h);
        const mid=h/2;
        const f = cap(s.K/2.1), d = cap(scale*.1,3,11);
        if (f>.0001) {
          const half=.48*d*f;
          glow(g,w/2,mid,right-left,colour,.35*f,d*(.25+f));
          const core=g.createLinearGradient(0,mid-half,0,mid+half);
          core.addColorStop(0,alpha('#12202b',Math.sqrt(f)));
          core.addColorStop(.48,alpha(colour,.94));
          core.addColorStop(.54,alpha(ICE,.95));
          core.addColorStop(1,alpha('#12202b',Math.sqrt(f)));
          line(g,left,mid,right,mid,core,2*half);
        }
        for(const x of [left,right]) {
          glow(g,x,mid,d*1.26,ICE,.99);
          ring(g,x,mid,d*.96,'#483226aa',1);
          line(g,x-d*.45,mid,x+d*.45,mid,'#281928',1.7);
          line(g,x,mid-d*.45,x,mid+d*.45,'#281928',1.7);
        }
        const size=w<470?10:12;
        label(g,kinds[p.species],.065*w,.077*h,ICE,'left',size);
        label(g,p.basis,.935*w,.077*h,ICE,'right',size);
        label(g,(p.frozen?'Frozen':'Living')+' K '+s.K.toFixed(3),w*.5,(w<470 ? .16 : .077)*h,ICE,'center',size);
        if (p.species==='helium')
          label(g,'G07 failed',.065*w,h*.94,PINK,'left',size);
        const y=h*.84;
        line(g,left,y,right,y,alpha(ICE,.75));
        for(const x of [left,right]) line(g,x,y-5,x,y+5,ICE);
        label(g,a.R.toFixed(1)+' a₀',w/2,y+16,ICE,'center',size);
        if (s.sampled) mark(g,w/2+s.z*scale,h/2-s.x*scale);
        pick=(u,v)=>({x:cap(.5+(u-.5)*span/probeSpan),y:cap(.5+(.5-v)*height/probeSpan)});
        return;
      }
      const box=graphBox(w,h,.11,.6), lower=graphBox(w,h,.63,bottom);
      const opts={axis:'R · a₀',reference:a.R};
      const rows = bases[p.basis][p.species];
      if (view==='curves') {
        graph(g,box,grid,[{values:rows.map(q=>1000*q.delta),colour:PINK}],s.i,
          {...opts,title:'Pair − atoms',value:(1000*a.delta).toFixed(5)+' mEh'});
      } else {
        const trace=times.map((_,i)=>s.log[i]??null);
        graph(g,box,times,[{values:trace,colour,points:false},{values:times.map(()=>.5),colour:SKY,points:false,dashed:true}],s.t,
          {axis:'Relaxation time',hi:2.3,lo:0,title:p.frozen?'K · frozen':'K · live',value:s.K.toFixed(5)});
      }
      graph(g,lower,grid,[{values:rows.map(q=>q.c),colour:AQUA},{values:grid.map(()=>2/3),colour:GOLD,points:false,dashed:true}],s.i,
        {...opts,title:'Alignment',value:'Threshold ⅔',lo:0,hi:1});
      pick = (x,y) => y<.5 && view==='response' ? null : {x:graphIndex(lower,grid,x*w)/(grid.length-1),y:.75};
    },
  };
}
