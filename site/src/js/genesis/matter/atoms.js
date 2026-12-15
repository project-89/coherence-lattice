import {electronCount, interpolate} from '../../physics/periodic-table-model.js';
import {AQUA, begin, field, GOLD, graph, graphBox, graphIndex, ICE, label, MUTED, PINK, ring, SKY} from './art.js';
import {volumeView, physicalRadius, logPosition} from './atomic-art.js';
import {BOHR_ANGSTROM, cap, formFactor, indices, nearest, proof, readData} from './physics.js';

const showcase = ['1 H','2 He','3 Li','4 Be','6 C','7 N','8 O','9 F','10 Ne','12 Mg','18 Ar','19 K','20 Ca','24 Cr','29 Cu','36 Kr','54 Xe','79 Au','86 Rn','118 Og'];
const curves = {living:'Adaptive',frozen:'Frozen control',unscreened:'Exclusion only',shared:'Shared state'};
const end = 120;
let profiles, elements;
const profileFor = p => profiles.find(a=>a.z===parseInt(p.element,10));
const frameFor = (s,p) => profileFor(p).frames[s.i];
const momenta = indices(121,i=>i/20);
function at(s,p) {
  const profile=profileFor(p), frame=profile.frames[s.i], r=physicalRadius(profile,s.r);
  const q=interpolate(profile.radius,frame.radial,r);
  const row=elements[s.reference-1];
  const momentum=s.scattering??p.k;
  return {
    iteration:frame.step, count:electronCount(profile,frame), amplitude:formFactor(profile,frame,momentum*BOHR_ANGSTROM), momentum,
    radius:r, radial:q, local:q==null?null:q/(4*Math.PI*r*r), energy:row[p.arm], nist:row.nist,
    difference:row.nist==null?null:row[p.arm]-row.nist, converged:Number(row.converged),
  };
}
function jump(s,p,i) {
  const n=profileFor(p).frames.length;
  s.i=cap(i,0,n-1);
  s.pos=end*s.i/(n-1);
}
export const atoms = {
  id:'atoms',title:'Atomic observatory',question:'Where do the shells come from?',
  lead:'Replay a settling atom, cut through its spherical density and compare the energy required to remove one electron.',
  kind:'hybrid',accent:'#8bceff',rate:10,end,
  controls:[
    {id:'element',label:'Density archive',options:showcase.map(v=>[v,v]),value:'79 Au',restart:true,
      help:'Twenty neutral atoms have radial checkpoints. The ionization series includes all 118 elements.'},
    {id:'slice',label:'Cut depth',min:0,max:.95,step:.05,value:.5,
      help:'Clip the globe at a plane. Halfway passes through the centre. Drag to move the plane around the sphere.'},
    {id:'k',label:'Momentum transfer',min:0,max:6,step:.05,value:2,unit:'Å⁻¹',
      help:'Scattering samples the radial profile at this spatial frequency. At zero the amplitude equals the electron count.'},
    {id:'arm',label:'Ionization curve',options:Object.entries(curves),value:'living',advanced:true,
      help:'Only the last view changes. Compare the adaptive calculation with fixed dielectric, exclusion-only or shared-state controls.'},
  ],
  actions:[
    {id:'start',label:'Initial cloud',help:'Jump to optimizer iteration zero.'},
    {id:'finish',label:'Settled cloud',help:'Jump to the last recorded neutral-atom frame.'},
    {id:'next',label:'Next checkpoint',help:'Advance by one actual archived frame.'},
  ],
  views:[['volume','Cutaway'],['profile','Radial counts'],['scatter','Scattering'],['series','Ionization']],
  presets:[
    {title:'A heavy atom',params:{element:'79 Au',slice:.5},try:'Jump to the settled cloud and inspect a bright band.',notice:'The spherical average has several peaks. The radial scale is logarithmic.'},
    {title:'One more proton',params:{element:'19 K'},try:'Compare potassium with argon in Ionization.',notice:'Even with one more proton, the outer electron costs far less to remove.'},
    {title:'Remove screening',params:{element:'18 Ar',arm:'unscreened'},try:'In Ionization look from 18 to 29.',notice:'Exclusion alone gives a large drop after 28. The screened calculation puts it after 18.'},
    {title:'A missing reference',params:{element:'118 Og',k:0},try:'Check the form factor and the external reference.',notice:'The electron count can be checked. The ionization archive has no NIST value for this element.'},
  ],
  steps:[
    {title:'Separate emergence from rotation',try:'Pause, orbit the cut and compare the initial and settled states.',notice:'Rotating changes only the cut. The checkpoint changes the actual radial distribution.'},
    {title:'Inspect the mass of a shell',try:'Tap a ring. Compare the same radius in Radial counts.',notice:'Counts per logarithmic interval include the growing volume of a shell. Bright bands need not be dense at a point.'},
    {title:'Count electrons with a wave',try:'Open Scattering and turn momentum transfer down to zero.',notice:'All radial contributions add with the same sign. At shorter wavelengths different radii can cancel.'},
    {title:'Check the comparison',try:'In Ionization tap a dip or a peak and change the curve.',notice:'The selected energy can come from an element without a recorded density. Missing references and convergence flags remain visible.'},
  ],
  science:{
    principle:'The recorded calculation starts with a random orthonormal frame. Distinct occupied states and electron interactions change which spatial arrangements cost least. The angular average retains shell structure. The browser uses that same radial quadrature to calculate a scattering amplitude.',
    equations:[{
      tex:String.raw`[[amplitude|F(k)]]=\sum_i [[weight|w_i]]\,[[radial|q_i]]\,[[kernel|\operatorname{sinc}(k r_i)]]`,
      terms:{
        amplitude:['Atomic form factor','F of k','Spherical elastic amplitude for the current saved profile.','state'],
        weight:['Quadrature weight','w sub i','How much radial length the sample represents, in Bohr radii.','struct'],
        radial:['Radial count','q sub i','Electrons per Bohr radius, already including the area of the spherical shell.','state'],
        kernel:['Spherical average','sinc of k r sub i','Sine divided by its argument, with value one at zero. Momentum and radius use inverse units.','op'],
      },note:'The calculation converts inverse ångströms to inverse Bohr radii. At zero momentum it sums to the number of electrons.',
    }],
    method:'PRELIMINARY / EXPLORATORY · LP-095 R2. Twenty adaptive neutral calculations supply 84 samples per checkpoint. The cutaway shows radial count times radius, the count per unit of natural log radius. The display adds 0.005 a₀ before taking the log of radius to spread out the shells. Contrast is normalized per frame and fine grain comes from optical sampling. Playback steps through optimizer checkpoints, without a physical clock. Ionization compares final neutral and ion energies with archived NIST values.',
    limits:'Angular averaging removes orbital direction. The early structures reflect initialization. The coarse scattering integral can lose accuracy at high momentum. Frozen and adaptive ionization estimates are often nearly identical. Seven elements have incomplete convergence in at least one screened calculation. Some references are evaluated or missing. This electron model assumes an effective Hamiltonian. Deriving its physical scale from the underlying lattice remains open.',
    challenge:'Do shell closures and the adaptive-minus-frozen differences survive mesh refinement, independent starting frames and a comparison restricted to directly measured ionization energies?',
    proofs:[proof(95,'complex_stiefel_ascent_and_living_dielectric_lyapunov_law','Under the specified orthonormality, Hermiticity and gradient-flow conditions, the occupied projector is invariant under unitary basis rotations and the electronic energy cannot rise. This does not prove convergence of a discrete optimizer.'),
      proof(96,'radial_form_factor_debye_E3_psd_and_transfer_law','The atomic transform and Debye law have exact identities and bounds under their stated radial measure and quadrature hypotheses.')],
    sources:[{url:'/data/physics/periodic-table-density.json',label:'LP-095 · twenty recorded radial histories'},
      {url:'/data/physics/periodic-table-results.json',label:'LP-095 · ionization, controls and NIST values'}],
    links:[{url:'/physics/periodic-table/',label:'Explore the full periodic table'}],
  },
  async prepare() {
    if (profiles && elements) return;
    const [p,e]=await Promise.all([readData('physics/periodic-table-density'),readData('physics/periodic-table-results')]);
    profiles=p.profiles;
    elements=e.elements;
  },
  init(p) {
    const profile = profileFor(p);
    return {t:0,pos:0,i:0,reference:profile.z,r:logPosition(profile,1),a:0,probed:false,scattering:null};
  },
  step(s,p) {
    s.t++;
    s.pos=Math.min(end,s.pos+1);
    s.i=Math.round(s.pos*(profileFor(p).frames.length-1)/end);
  },
  event(s,p,e) {
    if(e.id==='start') jump(s,p,0);
    if(e.id==='finish') jump(s,p,profileFor(p).frames.length-1);
    if(e.id==='next') jump(s,p,s.i+1);
    if(e.id==='param' && e.key==='k') s.scattering=null;
    if(e.id!=='point') return;
    if(e.view==='series') s.reference=1+Math.round(e.x*(elements.length-1));
    else if(e.view==='scatter') s.scattering=momenta[Math.round(120*e.x)];
    else { s.r=e.x; s.a=(e.y-.5)*2*Math.PI; s.probed=true; }
  },
  measure:at,
  metrics:{
    iteration:['Iteration','',0,'Recorded optimizer step. Frames are unevenly spaced in iteration count.'],
    count:['Electron count','e',4,'Total number of electrons from the radial quadrature.'],
    amplitude:['F(k)','e',4,'Live transform at the selected momentum transfer.'],
    momentum:['Momentum k','Å⁻¹',2,'Probe selection in Scattering. Moving the momentum slider returns control to the slider.'],
    radius:['Probe radius','a₀',5,'Projected radius in the central plane. The camera sees a column through the volume. The probe starts at one Bohr radius.'],
    radial:['Radial count','e/a₀',5,'Radial count interpolated between adjacent quadrature nodes.'],
    local:['Local density','e/a₀³',5,'Interpolated count divided by spherical area.'],
    energy:['Ionization','eV',5,'First ionization of the selected element in the Ionization view. This final result is independent of the neutral checkpoint.'],
    nist:['NIST','eV',5,'Reference in the LP-095 archive. The probe distinguishes direct, evaluated and absent entries.'],
    difference:['Model − NIST','eV',5,'Signed error for the selected ionization comparison.'],
    converged:['Convergence flag','',0,'One means all relevant ion and neutral calculations in the two screened arms converged. Zero marks an incomplete set.'],
  },
  probe(s,p) {
    const row=elements[s.reference-1], frame=frameFor(s,p);
    const picked=s.scattering==null?'':'Probe F('+s.scattering.toFixed(2)+') = '+formFactor(profileFor(p),frame,s.scattering*BOHR_ANGSTROM).toFixed(3)+' e. ';
    return picked+row.name+' · '+curves[p.arm]+' ionization '+row[p.arm].toFixed(3)+' eV. NIST '+row.kind+
      (row.nist==null?'':' '+row.nist.toFixed(3)+' eV')+'.'+(row.converged?'':' Incomplete screened convergence.')+
      (row.z===profileFor(p).z?'':' Density remains on '+p.element+'.');
  },
  rows(s,p) {
    const q=profileFor(p);
    return {columns:['Z','Iteration','Radius a₀','Weight a₀','Radial e/a₀','Shell electrons','e/a₀³'],
      rows:q.frames.flatMap(f=>q.radius.map((r,i)=>[q.z,f.step,r,q.weight[i],f.radial[i],q.weight[i]*f.radial[i],f.radial[i]/(4*Math.PI*r*r)]))};
  },
  point:'Tap a projected radius, a spatial frequency or an element on the ionization curve.',
  camera:true,
  renderer:atomRenderer,
};

function atomRenderer(canvas) {
  const g=canvas.getContext('2d');
  let view3d, pick, diffraction;
  return {
    destroy:()=>view3d?.destroy(),
    pick:(x,y)=>pick?.(x,y) ?? null,
    draw(s,p,info) {
      const {width:w,height:h,view,dpr=1}=info;
      const profile=profileFor(p), frame=frameFor(s,p);
      begin(g,info);
      if(view==='volume') {
        view3d ??= volumeView();
        pick=view3d.draw(g,info,s,p,profile,frame);
        return;
      }
      const top=graphBox(w,h,.115,.6), bottom=graphBox(w,h,.63,Math.max(.085,24/h));
      if (view==='profile') {
        const xs=profile.radius.map(r=>logPosition(profile,r));
        const qr=profile.radius.map((r,i)=>r*frame.radial[i]);
        let n=0;
        const running=frame.radial.map((q,i)=>n+=q*profile.weight[i]);
        const i=nearest(xs,s.r);
        const opts={left:profile.radius[0].toExponential(1),right:profile.radius.at(-1).toFixed(1),axis:'log radius · a₀'};
        graph(g,top,xs,[{values:qr,colour:AQUA}],i,{...opts,title:'r q(r)',value:qr[i].toFixed(3)+' e'});
        graph(g,bottom,xs,[{values:running,colour:GOLD}],i,{...opts,title:'Inside radius',value:running[i].toFixed(3)+' e'});
        pick=x=>({x:xs[graphIndex(top,xs,x*w)],y:.5});
      } else if(view==='scatter') {
        const edge=.53*h, res=Math.round(cap(edge*dpr,180,720));
        if(diffraction?.frame!==frame || diffraction?.res!==res) {
          const xs=momenta.map(k=>formFactor(profile,frame,k*BOHR_ANGSTROM));
          const img=field(res,res,(u,v)=>{
            const r=Math.hypot(2*u-1,2*v-1);
            if(r>1)return 0;
            const t=120*r, a=Math.min(119,Math.floor(t)), f=t-a;
            const intensity=(((1-f)*xs[a]+f*xs[a+1])/profile.z)**2;
            return Math.log1p(50*intensity)/Math.log(51);
          },15);
          diffraction={frame,res,img,xs};
        }
        const cx=w/2,cy=h*.335;
        const box=graphBox(w,h,.73,Math.max(.085,24/h)), k=s.scattering??p.k;
        const i=nearest(momenta,k);
        g.drawImage(diffraction.img,cx-edge/2,cy-edge/2,edge,edge);
        ring(g,cx,cy,edge/2,'#60828c',1);
        ring(g,cx,cy,edge*k/12,ICE,1);
        label(g,'|F / Z|²',box.x,.065*h,AQUA);
        label(g,k.toFixed(2)+' Å⁻¹',w-box.x,.065*h,ICE,'right');
        graph(g,box,momenta,[{values:diffraction.xs,colour:GOLD,points:false}],i,{
          title:'Amplitude',axis:'k · Å⁻¹',value:diffraction.xs[i].toFixed(3)+' e',
        });
        pick=(x,y)=>({x:y<.64?cap(Math.hypot(x*w-cx,y*h-cy)*2/edge):graphIndex(box,momenta,x*w)/120,y:.5});
      } else {
        const xs=elements.map(a=>a.z);
        const log=p.arm==='shared'||p.arm==='unscreened';
        const y=a=>a==null?null:log?Math.log10(a):a;
        const row=elements[s.reference-1];
        const box=graphBox(w,h,.22,.20);
        graph(g,box,xs,[
          {values:elements.map(a=>y(a[p.arm])),colour:AQUA,points:w>700},
          {values:elements.map(a=>y(a.nist)),colour:GOLD,points:w>700},
        ],row.z-1,{axis:'Atomic number',title:curves[p.arm],value:row.symbol+' · '+row[p.arm].toFixed(3)+' eV'});
        label(g,log?'log₁₀ eV':'eV',box.x,h*.093,SKY);
        label(g,'NIST · '+row.kind,w-box.x,h*.093,GOLD,'right');
        label(g,row.converged?'Screened runs converged':'Incomplete convergence',w/2,h*.935,row.converged?MUTED:PINK,'center',10);
        pick=x=>({x:graphIndex(box,xs,x*w)/117,y:.5});
      }
    },
  };
}
