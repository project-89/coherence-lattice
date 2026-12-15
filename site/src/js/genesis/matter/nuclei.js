import {binding, shell, stretch} from '../../physics/nuclei-model.js';
import {proof, readData} from './physics.js';
import {direction, peak} from './nuclear-art.js';
import {contribution, nuclearViews, orders, shapeSpectrum, strength} from './spectrum.js';

let cells;
function comparison(s,p) {
  const cell = cells.find(c=>c.b===s.b);
  const row = cell.energies.find(a=>a.wall===p.boundary && a.size===(p.charge==='fine'?40:32));
  const living=binding(s.b,row.living), frozen=binding(s.b,row.frozen);
  return {living,frozen,row,cell,shift:100*(living.deficit-frozen.deficit)};
}
const shapes = {2:'a ring',3:'four tetrahedral peaks',4:'eight corners of a cube'};
export const nuclei = {
  id:'nuclei',title:'Winding and binding',question:'Can a twist hold matter together?',
  lead:'Turn a shell of winding density and compare the binding energies of adaptive and frozen lattices.',
  kind:'hybrid',rate:24,accent:'#78e9ed',
  controls:[
    {id:'charge',label:'Winding and box',value:'4',restart:true,options:[['2','2 wraps · 32³'],['3','3 wraps · 32³'],['4','4 wraps · 32³'],['fine','4 wraps · 40³']],
      help:'The analytic map depends only on winding. Box size selects an archived binding calculation. Only winding four has both sizes.'},
    {id:'relief',label:'Surface relief',min:0,max:1,step:.01,value:.82,
      help:'At zero the globe stays round. At one the radius follows the square root of normalized angular stretch.'},
    {id:'boundary',label:'Boundary',options:[['PBC','Periodic'],['Dirichlet','Fixed wall']],value:'PBC',
      help:'Switch the archived energies between a repeating box and a fixed boundary. The angular reference map stays the same.'},
    {id:'mesh',label:'Coordinate grid',value:true,advanced:true,help:'Draw latitude and longitude guides over the angular map.'},
  ],
  views:[['body','Relief'],['map','Equal area'],['spectrum','Shape spectrum']],
  actions:[
    {id:'crest',label:'Sample a peak',help:'Inspect a direction of maximal area stretch. The flat map shows both hemispheres.'},
    {id:'node',label:'Sample a zero',help:'Inspect one direction where the map has zero area stretch.'},
    {id:'order',label:'Next order',help:'Cycle the four measured angular orders in Shape spectrum.'},
  ],
  presets:[
    {title:'A belt around the sphere',params:{charge:'2',relief:1},try:'Inspect the poles in Equal area.',notice:'A two-fold map has a bright equator and two zeros.'},
    {title:'The tetrahedral case',params:{charge:'3',relief:.75},try:'Set relief to zero and count the peaks.',notice:'Four bright regions remain even when the surface is round.'},
    {title:'A larger box',params:{charge:'fine',boundary:'Dirichlet'},try:'Compare four wraps in 32³ and 40³ boxes with a fixed wall.',notice:'The angular map and its mean stay fixed while the living minus frozen binding shift changes sign.'},
  ],
  steps:[
    {title:'Trace the pattern',try:'Rotate the surface or open Equal area. Switch from two to four wraps.',notice:'A bright belt gives way to separate peaks. The display is a reference geometry.'},
    {title:'Count by area',try:'Probe a peak and a zero, then compare with the mean.',notice:'The mean counts wraps even though the local stretch is uneven.'},
    {title:'Separate the angular orders',try:'Open Shape spectrum and tap the bars below the globes. Turn both globes together.',notice:'The left globe shows all variation from the mean. The right keeps just one order on the same scale. Four wraps have almost no order two or three. Order four carries the cubic pattern.'},
    {title:'Test the energy',try:'Switch the box boundary. Check the energy saved in both arms.',notice:'Both the cluster and isolated reference can soften. Binding can weaken even when the cluster energy falls.'},
  ],
  science:{
    principle:'A rational map wraps one sphere around another. Local area stretch reveals how winding is distributed over directions. An independent lattice calculation compares a cluster with the same number of separated unit solitons.',
    equations:[{
      tex:String.raw`[[binding|D_B]]=1-\frac{[[whole|E_B]]}{[[count|B]]\,[[single|E_1]]}`,
      terms:{
        binding:['Binding fraction','D sub B','The fraction of the separated energy saved by forming the cluster.','state'],
        whole:['Cluster cost','E sub B','Energy of the combined object in lattice units.','state'],
        count:['Winding number','B','Number of times the angular map covers the sphere.','struct'],
        single:['Isolated cost','E one','Energy of one unit in the same box under the same rule.','state'],
      },
      note:'Changing the coupling rule also changes the single-unit reference energy.',
    },{
      tex:String.raw`[[moment|M_\ell^2]]=\frac{\sum_{i,j}[[weights|w_i w_j]]\,[[polynomial|P_\ell]]([[angle|\mathbf n_i\cdot\mathbf n_j]])}{(\sum_i w_i)^2}`,
      terms:{
        moment:['Angular strength squared','M ell squared','The power in one angular order. Taking the square root gives the bar height.','state'],
        weights:['Area weights','w i times w j','Each direction is weighted by its local area stretch.','state'],
        polynomial:['Legendre polynomial','P ell','A function of angular separation that selects a particular degree of spherical variation.','op'],
        angle:['Separation cosine','n i dot n j','Dot product of two unit vectors on the reference sphere.','struct'],
      },
      note:'The browser uses real spherical harmonics to evaluate this sum. The selected globe shows the signed contribution relative to the mean. Opposite signs can occur even though the full stretch is nonnegative.',
    }],
    method:'PRELIMINARY / EXPLORATORY · LP-094. The browser evaluates the analytic rational map and averages its Jacobian over 16,384 nearly equal-area directions. Gold marks high stretch. Relief exaggerates it and playback turns the view. Shape spectrum compares the resulting angular strengths against the archived quadrature. The energy and shape tests are recorded CliffordCLR and frozen-control runs. Their grids are reported separately.',
    limits:'The globe is an angular reference, independent of the box energies. It does not replay a fusion trajectory. Both arms pass the shape check equally often here. Positive fractional binding alone cannot rule out splitting into smaller clusters. The effective field theory bridge to measured nuclear masses remains open.',
    challenge:'At fixed winding, does the sign of the living-minus-frozen binding difference persist on a finer grid and with both boundary conditions?',
    proofs:[proof(94,'exact_fractional_binding_shift_and_fission_law','For positive reference energies, relative softening of the isolated and composite states determines the sign of the binding shift. A counterexample separates positive binding from fission stability.')],
    sources:[{label:'LP-094 · paired lattice energies and shape counts',url:'/data/physics/nuclei-results.json'}],
    links:[{label:'Nuclei and topological charge',url:'/physics/nuclei/'}],
  },
  async prepare() {
    if (!cells) cells=(await readData('physics/nuclei-results')).cells;
  },
  init(p) {
    const b = p.charge==='fine'?4:Number(p.charge);
    const sample = shell(b,16384);
    const modes=shapeSpectrum(sample);
    return {t:0,b,u:.5,v:.5,probed:false,mean:sample.reduce((sum,a)=>sum+a.j,0)/sample.length,
      modes,selectedMode:orders.indexOf(b)};
  },
  step(s) { s.t++; },
  event(s,p,e) {
    if (e.id==='order') { s.selectedMode=(s.selectedMode+1)%orders.length; return; }
    if (e.id==='point' && e.view==='spectrum' && e.y>.5) {
      s.selectedMode=Math.min(orders.length-1,Math.floor(e.x*orders.length));
      return;
    }
    if (e.id==='point') { s.u=e.x; s.v=e.view==='spectrum'?2*e.y:e.y; }
    else if (e.id==='crest') {
      s.u=s.b===2 ? .5 : .875;
      s.v=s.b===2 ? .5 : (1-1/Math.sqrt(3))/2;
    } else if (e.id==='node') {
      s.u=s.b===3 ? .625 : .5;
      s.v=s.b===3?(1-1/Math.sqrt(3))/2:0;
    } else return;
    s.probed=true;
  },
  measure(s,p) {
    const {living,frozen,shift,cell}=comparison(s,p);
    const mode=s.modes[s.selectedMode];
    return {mean:s.mean,saved:100*living.deficit,shift,control:100*frozen.deficit,
      local:s.probed?stretch(s.b,...direction(s.u,s.v)):null,maximum:peak(s.b),
      order:mode.l,magnitude:strength(mode),archived:cell.angular['M'+mode.l],
      component:s.probed?contribution(mode,...direction(s.u,s.v)):null,
      whole:living.whole,reference:living.reference,shape:cell.shape.living[0],staticShape:cell.shape.frozen[0]};
  },
  metrics:{
    mean:['Mean stretch','',5,'Numerical mean of the angular Jacobian over the sphere.'],
    saved:['Living binding','%',4,'Fraction saved relative to isolated units in the adaptive calculation.'],
    shift:['Shift','pp',4,'Living minus frozen binding, in percentage points.'],
    control:['Frozen binding','%',4,'Static control with its own separated reference.'],
    local:['Probe stretch','',4,'Local area magnification on the selected direction.'],
    maximum:['Peak stretch','',1,'Stretch at a high-symmetry maximum of this angular map.'],
    order:['Selected order','',0,'Degree of the angular variation shown in Shape spectrum.'],
    magnitude:['Angular strength','',7,'Size of the selected component, independent of orientation.'],
    archived:['Source strength','',7,'The same moment calculated in the archived Gauss–Legendre quadrature. Small numerical differences remain.'],
    component:['Signed probe','',5,'Contribution of this order to the angular stretch divided by its spherical mean.'],
    whole:['Cluster','',3,'Adaptive model energy in lattice units.'],
    reference:['Separated','',3,'Winding count times the adaptive single-unit energy.'],
    shape:['Living successes','of 8',0,'Independent starts passing the primary shape test.'],
    staticShape:['Frozen successes','of 8',0,'Corresponding static-control starts.'],
  },
  probe(s,p) {
    const {cell,shift}=comparison(s,p);
    const point=s.probed?'Stretch '+stretch(s.b,...direction(s.u,s.v)).toFixed(4)+' · ':'';
    const mode=s.modes[s.selectedMode];
    return point+s.b+' wraps give '+shapes[s.b]+'. M'+mode.l+' = '+strength(mode).toFixed(5)+'. Shape test at '+cell.shapeGrid+'³ · both arms '+cell.shape.living.join('/')+
      '. Binding '+(shift>0?'rises':'falls')+' by '+Math.abs(shift).toFixed(4)+' percentage points with living links.';
  },
  rows(s) {
    const c=cells.find(c=>c.b===s.b);
    return {columns:['B','Grid','Wall','Couplings','Single','Cluster','Binding fraction','Shape grid','Successes','Trials',
      ...orders.flatMap(l=>['M'+l,'Archived M'+l])],
      rows:c.energies.flatMap(a=>['living','frozen'].map(k=>[s.b,a.size,a.wall,k,...a[k],binding(s.b,a[k]).deficit,c.shapeGrid,...c.shape[k],
        ...s.modes.flatMap(m=>[strength(m),c.angular['M'+m.l]])]))};
  },
  camera:true,point:'Tap the globe or the map to probe stretch. In Shape spectrum, tap a bar to isolate one order.',
  renderer:nuclearViews,
};
