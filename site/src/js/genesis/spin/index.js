import {linkProof} from '../notation.js';
import {contact,event,face,init,measure,positions,rows,step} from './lattice.js';
import {renderer} from './view.js';

const clifford=(decl,note)=>({
  repo:'foundation',rev:'8991bf39354599224e3a1d93f606bccffdbddafa',
  file:'Foundation/Rung0_Substrate/CliffordMotherPrimitive.lean',
  decl:'Foundation.Rung0.CliffordMotherPrimitive.'+decl,note
});

export const spin={
  id:'spin',title:'Two routes around a square',kind:'model',rate:30,accent:'#83e8da',
  question:'Does the order of turns matter?',
  lead:'Tap the sphere to swap two turns, or tap a little wheel to nudge the lattice.',
  point:'Drag to orbit. Tap a wheel to turn it in both trials. Tap the sphere to exchange the x and y turns.',
  init,step,event,measure,renderer,rows,contact,accepts:['pulse'],camera:true,
  beat(s,p){
    if(s.changed)return {lead:'The wheels use new coordinates. Check the loop trace and frame residual in Measure.'};
    if(!p.axes||!p.turn)return {lead:'The two routes agree. Increase both angles in Controls to separate the endpoints.'};
    if(p.axes===90&&p.turn===180)return {lead:'Opposite spin signs give the same ordinary rotation. Compare the two gaps in Measure.'};
    if(s.swap)return {lead:'The endpoints traded places. Try closing the angle between axes in Controls.'};
    return {};
  },
  views:[['routes','Lattice and routes'],['sphere','Spin sphere'],['pair','Living and frozen']],
  actions:[
    {id:'swap',label:'Swap turns',help:'Exchange the turns assigned to the two lattice directions.'},
    {id:'frame',label:'Change frames',help:'Switch between the original coordinates and a different local frame at every site.'},
    {id:'kick',label:'Nudge spin',help:'Apply the same phase kick to the selected wheel and its frozen counterpart.'}
  ],
  controls:[
    {id:'turn',label:'Turn per edge',min:0,max:180,step:1,value:108,unit:'°',
      help:'The ordinary rotation angle on each x or y edge. A spin uses half this angle internally.'},
    {id:'axes',label:'Angle between axes',min:0,max:90,step:1,value:90,unit:'°',
      help:'At zero, both steps turn about a common axis like a clock. Open the angle to separate the paths.'},
    {id:'kick',label:'Phase kick',min:-180,max:180,step:5,value:110,unit:'°',advanced:true,
      help:'A right multiplication in the clock plane. Both trials receive the same intervention.'}
  ],
  presets:[
    {title:'From clocks to spins',params:{axes:0,turn:90},
      events:Array.from({length:45},(_,i)=>({tick:36+3*i,id:'param',key:'axes',value:2*(i+1)})),
      try:'Play from zero. The two axes slowly open to a right angle.',
      notice:'The paths part as the axes separate. Two quarter-turns about perpendicular axes give a spin gap of one.'},
    {title:'Same arrow, opposite spin',params:{turn:180,axes:90},
      try:'In Measure, compare Spin gap with 3D rotation gap.',
      notice:'The two spins are opposites. Their signs cancel when acting on an ordinary arrow, so every arrow agrees.'},
    {title:'A matched disturbance',params:{turn:108,axes:90},view:'pair',events:[{tick:150,id:'kick'}],
      try:'Watch Living and frozen past tick 150. Compare both alignments in Measure.',
      notice:'The fixed-strength trial can have higher mean alignment. Keeping only the strongest bonds would change the question.'}
  ],
  metrics:{
    gap:['Spin gap','',4,'Straight distance between the two transported unit quaternions. Zero means identical and two means opposite.'],
    W:['Loop trace','',4,'Half the real matrix trace around the square, from −1 to 1. The value is 1 exactly when both transports agree.'],
    link:['Living mean K','',4,'Mean strength of all 144 bonds. The matched frozen control keeps every bond at 1.2.'],
    angle:['3D rotation gap','°',3,'Smallest ordinary rotation taking one transported frame to the other. Opposite quaternions give the same frame.'],
    live:['Living alignment','',4,'Mean agreement across every bond after transport, with equal weight even for weak links.'],
    frozen:['Frozen alignment','',4,'Same signed mean over the matched fixed-strength control. Higher means better alignment.'],
    error:['Frame residual','',15,'Largest change of a bond alignment or loop trace at the last frame switch, across both trials. Initially zero.']
  },
  probe(s,p){
    const [a,b,c,d]=face(s.selected);
    return 'Site '+s.selected+' at ('+positions[s.selected].join(', ')+'). The solid path runs '+a+' → '+b+' → '+c+
      ', the dashed path '+a+' → '+d+' → '+c+'. Both turns are '+p.turn+'°. '+
      (s.changed?'Local frames changed.':'Original frames.')+(s.swap?' The turns are exchanged.':'');
  },
  steps:[
    {title:'Follow the square',try:'Find the bright square in the lattice. Drag to look from another side. Tap the sphere.',
      notice:'The solid and dashed routes carry the same spin to the same corner. Swapping the turns exchanges their endpoints on the sphere. The distance between them stays the same.'},
    {title:'Recover a clock',try:'In Controls, slide Angle between axes to zero. Slowly open it again.',
      notice:'Clock turns simply add. With two different axes, changing the order can change the answer. The white dotted line joins the two results.'},
    {title:'Change only the coordinates',try:'Pause and choose Change frames. Compare the wheels, the sphere and the frame residual in Measure.',
      notice:'Each wheel has its own new coordinates. The links change with them. The loop trace and neighbour agreements survive to rounding precision.'},
    {title:'Disturb a spin',try:'Choose Living and frozen. Tap the same wheel a few times and resume.',
      notice:'Each bright bead marks a direction on a turning wheel. Link width tracks strength. Rose links join spins with negative agreement. Only the living links can weaken.'}
  ],
  science:{
    principle:'A clock turns about one axis. A spin can turn about several. Carry a spin across a square by two routes and compare the answers. The turn left over after going out one way and back the other is called holonomy.',
    equations:[
      {tex:String.raw`[[rotor|U]]=\cos([[half|\theta/2]])+[[axis|\mathbf n]]\sin([[half|\theta/2]])`,
        terms:{
          rotor:['Unit quaternion','U','Four real coordinates whose squares add to one. Multiplication composes turns.','state'],
          half:['Half angle','theta over two','An ordinary arrow turns through theta when acted on by this spin and its inverse. A full turn changes the spin sign.','param'],
          axis:['Choice of axis','bold n','A unit imaginary quaternion. Like the imaginary unit of a clock, its square is minus one.','struct']
        },note:'Choose i as the axis and the half angle as the phase. That gives the familiar circle clock. In the even Clifford algebra of three dimensions, i, j and k represent oriented planes. Their order matters because i times j gives k and j times i gives −k.'},
      {tex:String.raw`[[P|P]]= [[B|B]] [[A|A]],\qquad [[Q|Q]]=[[A|A]] [[B|B]]`,
        terms:{
          P:['Solid path','P','Take the x step, then y. Products act from right to left.','state'],
          Q:['Dashed path','Q','Take the y step, then x. Both paths start at the same corner.','state'],
          A:['x step','A','The unit quaternion for a turn on an x edge in the original frame.','struct'],
          B:['y step','B','A turn of the same size on a y edge. The axis can differ.','struct']
        },note:'A unit quaternion is a point on a sphere in four coordinates. These equal turns have symmetric axes. Their products lie on the three-coordinate sphere shown here. The curves sweep the turn angle from zero. Faint fans use smaller axis separations.'},
      {tex:String.raw`[[W|W]]=[[real|\mathrm{Re}]]([[loop|Q^{-1}P]])=1-\tfrac12 [[gap|\lVert P-Q\rVert]]^2`,
        terms:{
          W:['Loop trace','W','One half of the SU(2) trace. It reads +1 for identical spins and −1 for opposites.','state'],
          real:['Real part','real part','Keep the scalar coordinate of the quaternion.','op'],
          loop:['Round trip','Q inverse times P','Go out along the solid path and return along the dashed one.','struct'],
          gap:['Spin gap','length of P minus Q','A straight chord. Applying both transports to the same starting spin preserves this length.','state']
        },note:'ALGEBRAIC IDENTITY · The dotted chord measures separation in the spin representation. At a gap of two the endpoints are antipodes. The two ordinary rotations then agree.'},
      {tex:String.raw`[[spin|q'_i]]=[[left|g_i]][[site|q_i]],\quad [[link|U'_{ji}]]=[[right|g_j]][[edge|U_{ji}]][[undo|g_i^{-1}]]`,
        terms:{
          spin:['Same spin in a new frame','q prime sub i','The four coordinates change when each site chooses its own reference.','state'],
          left:['Starting frame','g sub i','A unit rotor chosen at the start of this edge.','struct'],
          site:['Starting spin','q sub i','The original spin coordinates at the start of this edge.','state'],
          link:['Updated transport','U prime sub j i','The modified edge carries the re-expressed spin to the same physical result.','struct'],
          right:['Arrival frame','g sub j','Convert the result to coordinates used by the next site.','struct'],
          edge:['Original transport','U sub j i','The original step carrying a spin from i to j.','struct'],
          undo:['Cancel the starting frame','g inverse sub i','Return to the original coordinates before turning.','op']
        },note:'Every intermediate frame change cancels with its inverse. A loop changes by conjugation at its starting site and keeps its real part. This is local gauge symmetry. The sphere always uses the original coordinates.'},
      {tex:String.raw`[[v|v_{ij}]]=[[adj|(U_{ji}q_i)^{-1}]] [[q|q_j]],\quad [[c|c_{ij}]]=[[real|\mathrm{Re}]]([[v|v_{ij}]])`,
        terms:{
          v:['Relative spin','v sub i j','Multiply the prediction on its right by this rotor to obtain the actual spin.','state'],
          adj:['Undo the prediction','inverse of U sub j i times q sub i','Carry spin i to j with the link U, then invert that result.','op'],
          q:['Neighbour','q sub j','The actual spin at site j, a unit quaternion in the even Clifford algebra of three negative generators.','state'],
          c:['Alignment','c sub i j','Agreement after transport. A common change of coordinates at the receiver leaves it unchanged.','state'],
          real:['Scalar part','real part','The dot product of the two four-component unit spins.','op']
        },note:'The Clifford bond energy is minus strength times alignment, counting each edge once here. Its pull on spin i is K times the imaginary part of v in the moving frame. Spin j gets the opposite torque.'},
      {tex:String.raw`[[rate|\dot K]]=[[speed|\eta]]\left([[c|c]]\,[[ratio|\frac{I_2(2K)}{I_1(2K)}]]-[[loss|\frac{2K}{r}]]\right)`,
        terms:{
          rate:['Adaptive coupling','K dot','How quickly a bond changes under the SU(2) coherence learning rule, CliffordCLR.','state'],
          speed:['Response rate','eta','Set to 0.65 in dimensionless units.','param'],
          c:['Bond agreement','c','Recomputed at each tick from the two spins and their transport.','state'],
          ratio:['Spin response','I two of two K over I one of two K','Modified Bessel functions account for the geometry of unit quaternions. The ratio tends to zero with K.','op'],
          loss:['Relaxation','two K over r','Use the bulk coordination r of six on all links, including the boundary.','param']
        },note:'At fixed positive alignment a positive equilibrium exists exactly when c exceeds two thirds for this r. In the live lattice c changes too. The frozen control sets the entire rate to zero.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · An open 4 × 4 × 4 cube starts with seeded circle phases. The x and y links carry prescribed turns about axes symmetric around i in the i,j plane. The z links carry identity in the original frame. Each tick uses the old state for exponential Euler spin motion and Euler bond motion, with step 0.04. The spin velocity adds a seeded free clock rate in [0.46, 1.08) to the neighbour torques. The Bessel ratio uses a convergent power series. Both trials start with K = 1.2 and share every input. A pulse sets the middle two layers in x-fastest order. Output keeps their living complex phases in the original frame, using the other complex pair if the first has length at most 10⁻¹².',
    limits:'This is an exploratory classical rotor model. The prescribed connection fixes the loop geometry independently of the evolving spins and bond strengths. At common axes the transports commute, while the bond response remains SU(2). The smaller wheels show ordinary directions and lose the spin sign. Passing a phase onward discards two components and all bond history. No quantum state, emergent spacetime or material particle follows from this illustration.',
    challenge:'Can the frozen lattice align better after the same kick? Compare all bonds at tick 360 across the same seeds. A frame switch alone should leave the answer unchanged to numerical precision.',
    proofs:[
      clifford('cliffordMotherPrimitive_specializes_u1_and_su2','The Clifford energy includes clock and quaternion models. Spin(2) commutes and Spin(3) has an explicit noncommuting pair.'),
      clifford('cliffordMotherPrimitive_gauge_and_holonomy_invariant','Under local unit rotors, transforming both site states and links preserves the energy and closed-loop scalar trace.'),
      linkProof('alignedCliffordCLR_SU2_existsUnique_iff','For fixed positive alignment, positive response rate and positive coordination, the spin rule has a unique positive equilibrium exactly when their alignment–coordination product exceeds four.')
    ],
    links:[{url:'/curriculum/sections/07-rotation-groups.html',label:'Rotation groups and quaternions'},
      {url:'/physics/primitive/',label:'One energy for clocks and spins'}]
  }
};

export default [spin];
