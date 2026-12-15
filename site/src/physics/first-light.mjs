// Learner text and initial conditions live together. All displayed numbers
// come from the instruments, except the explicit predictions below.
function chapter({steps,...data}) {
  return {...data,lessons:steps.map(([title,idea,attempt,notice,preset])=>({title,idea,try:attempt,notice,preset}))};
}
const proof=name=>'/lean/explorer.html?node=Foundation.Rung0.CliffordMotherPrimitive.'+name;
export const earlyChapters=[
 chapter({
  slug:'motion',title:'Everything moves',question:'What does a swing have in common with a song?',
  lead:'Watch a weight on a spring. Follow the light at its centre from one end of a swing to the other. As time goes by, the trace of that one point draws a wave.',
  controls:[['Mass',.5,4,.1,'kg'],['Spring stiffness',2,24,.5,'N/m'],['Starting displacement',0,25,1,'cm']],
  action:'Hear the wave', canvas:'A mass on a horizontal spring above a rotating arrow. The height of its tip traces the spring’s displacement.',
  caption:'An ideal spring without friction. The pendulum is drawn schematically for small swings. Sound plays a pure tone 512 times the spring frequency so you can hear the change.',
  steps:[
   ['A return to the beginning','A cycle ends when the weight comes back to the same place moving the same way. The time for one cycle is the period.','Pause near the centre. Take small steps until the weight next crosses the centre. Has a full cycle passed?','It crosses in the opposite direction. A photograph of the position loses half the story. Velocity tells you which crossing you saw.',[1,10,20]],
   ['Why it turns around','Pull a spring away from its resting length and it pulls back. The farther you pull, the harder it tries to return. At the centre the pull vanishes.','Pause at the right edge. Step through the turnaround. Where is speed largest and where is the pull largest?','Speed peaks at the centre. At either extreme the pull is strongest, but the weight has an instant of stillness before it turns.',[1,10,25]],
   ['How heavy is a beat?','The same force changes the motion of a heavier object more slowly. Frequency counts cycles in one second.','Set mass to 1 kg, then 4 kg. Predict whether one cycle takes twice as long or four times as long.','Four times the mass doubles the period. The square root in the equation is something you can see in the spacing of the peaks.',[1,8,18]],
   ['From a circle to a sound','The position of a point turning steadily around a circle casts a shadow that moves like the weight. Its angle is the phase.','Play, choose Hear the wave and slowly increase stiffness. Then change the starting displacement.','Stiffness changes the pitch. Displacement changes the height of the trace and loudness. At zero displacement the tone is silent.',[1.4,6,13]],
   ['Two kinds of clock','A pendulum has a different source of restoring force. Gravity pulls it towards the bottom of its arc. At small angles its motion nearly matches a spring.','Watch the gold pendulum. Adjust stiffness and see which length it takes to keep the same beat.','A stiffer spring needs a shorter pendulum to match. We choose the length each time. A large pendulum swing would break this close match.',[1,16,19]],
   ['Make a prediction','A model earns trust by surviving a change it has not been shown. Try to make a different spring keep exactly the same time.','Double both mass and stiffness. Predict the period before you move the second control.','Both changes cancel because the frequency depends on the ratio. Imagine hearing two clocks of different materials tick together. Could one nudge the other into time?',[1,7,15]],
  ],
  known:'For a linear spring, acceleration points back towards the resting position and grows in proportion to displacement. Its ideal motion is sinusoidal. A real swing is only approximately harmonic.',
  proposal:'We use phase as a common language for very different systems. A further question is whether allowing their connections to change can explain how collective rhythms form.',
  evidence:'Time ten small swings of a pendulum, then try a much larger arc. The large swing takes longer per cycle. An ideal linear spring cannot explain that difference.',
  links:[['From a turning arrow to a wave','/curriculum/maths/04-unit-circle.html'],['Build two clocks by hand','/curriculum/workshop/'],['Listen to standing waves','/curriculum/sound-workshop/sections/02-chladni.html']],
 }),
 chapter({
  slug:'order',title:'The birth of order',question:'Who tells the clocks when to agree?',
  lead:'Each hand sees only the two beside it. Give the clocks different natural speeds. Then let their connections change as they turn.',
  controls:[['Initial pull',.1,2.4,.1,''],['Spread of speeds',0,1.5,.05,'rad/s']],
  action:'Nudge one clock',compare:true,canvas:'A ring of phase arrows around their mean vector. Line width gives the current coupling of neighbours.',
  caption:'Each slider starts a matched trial. Cyan hands are individual directions. The gold arrow is their average. The fixed control keeps every connection at its initial strength.',
  steps:[
   ['One clock, two neighbours','Each hand runs on its own beat. A neighbour a little ahead pulls it forward. A neighbour behind slows it down.','Nudge the clock at the top, then press Step once. Which clocks notice first?','Only the immediate neighbours feel the nudge in the first update. Changes can reach the far side only after further local exchanges.',[1,.15]],
   ['A collective direction','Move all the arrows to a common starting point in your imagination and average their tips. A long average arrow means many are pointing together.','Set spread to zero. Let the ring gather. Does the gold arrow have to stop turning for the clocks to agree?','Agreement can travel. A cluster of hands can keep moving at a common pace while their relative angles barely change.',[2,0]],
   ['When a link remembers','A connection has its own changing state. Sustained agreement can strengthen a link, while disagreement weakens it.','Start with a large speed spread. Watch for links that grow faint. Compare the strongest and weakest link.','The starting strengths were equal. Every difference in their later values records a different local history.',[.7,1.35]],
   ['What a mean can hide','Two nearby groups can each agree internally while pulling the average in different directions. Local order and global order answer different questions.','Look for a time when neighbours agree more than the whole ring. Pause and inspect adjacent arrows.','A small global average alone cannot tell a disordered ring from a structured arrangement of opposing groups.',[1.2,.6]],
   ['Run the control','To learn what changing links add, begin again with the very same directions and speeds but hold every link fixed.','Restart and advance five steps. Switch to the fixed control and repeat the five steps. Compare the link ranges.','At the first instant the forces match. The adaptive update changes the links, so only later can the trajectories diverge. Either arm might synchronise.',[.8,.45]],
   ['Is perfect agreement enough?','A population pointing in one direction has little directional variety. Coherence Capital asks us to measure organisation while also accounting for variety.','Compare a near-unison ring with a split one. Watch the number of effective axes. What information would copying a single hand destroy?','The effective number of axes approaches one for a line, even if some arrows point backwards. The two indicators here are ingredients for thought. Neither is the full capital objective.',[2.3,.05]],
  ],
  known:'Coupled oscillators can settle to a shared frequency even when their phases differ. Local agreement, global alignment and the diversity of directions are distinct observables.',
  proposal:'The Coherence Learning Rule lets a connection change in response to alignment and its own strength. We ask when this supports useful structure over longer times.',
  evidence:'This ring tests consequences of its update rule. Synchrony can also arise with fixed links. A biological explanation would need an independently measured change in the coupling and a prediction that the fixed model misses.',
  links:[['Coherence Capital','/foundations/sections/02-capital.html'],['Work through the CLR','/foundations/sections/03-clr.html'],['What ascent guarantees','/foundations/sections/04-coherence-theorem.html'],['A fixed point in Lean','/lean/explorer.html?node=Foundation.Rung0.CLRFixedPointRatio.clrDrift_eq_zero_iff']],
 }),
 chapter({
  slug:'geometry',title:'The geometry of reality',question:'Can you turn without twisting?',
  lead:'Carry a small arrow around the globe. Keep it tangent to the surface and give it no extra twist in its own plane. When you return, compare it with the arrow you left behind.',
  controls:[['Latitude',-75,75,1,'°'],['Distance around the globe',0,360,1,'°']],
  action:'Complete the loop',canvas:'A latitude circle on a sphere with a parallel transported arrow and a close view of its direction relative to local east and north.',
  caption:'The view looks down from north. The circle at right shows the direction in a local tangent plane. Gold marks the initial eastward direction. Cyan follows parallel transport.',
  steps:[
   ['How many numbers?','A point on a globe has a location in three-dimensional space. To tell a sailor where it is on the surface, latitude and longitude usually suffice.','Move latitude alone, then change distance around the globe. Can either control take you off the surface?','The two independent motions stay on the surface. Two is its intrinsic dimension. The space around the globe has an extra direction.',[24,32]],
   ['Maps have edges','A chart gives a patch of a surface a reversible address. The meridian where longitude wraps is a seam in the map.','Move from 359° to 360°, then back to 0°. What jumped, the traveller or the address?','The position at 360° is the position at zero. A different chart can put the seam elsewhere. A continuous path can cross it smoothly.',[0,359]],
   ['A rule for straight ahead','Comparing directions at nearby points needs a rule. On a round sphere we can slide the arrow, discarding only the part that sticks out of the next tangent plane in the infinitesimal limit.','Travel along the equator. What happens to the direction shown on the local compass?','Along the equator the eastward arrow stays eastward. Its direction in the surrounding room still changes.',[0,0]],
   ['Bring the arrow home','A parallel arrow keeps its length. It can still return pointing somewhere else. This change around a loop is called holonomy.','Set latitude to 30° north. Predict the direction after one full circuit. Complete the loop.','The traveller returns to the same point with the arrow reversed. A half turn has accumulated relative to the moving east and north directions.',[30,0]],
   ['Which way did it turn?','A signed angle remembers which way the arrow turned. Reversing the latitude reverses the accumulated turn in this frame.','Stop at a quarter circuit. Compare 30° north and 30° south.','The positions project onto the same ring in this north view. The signed compass angles are opposite. A projection can hide a distinction that transport reveals.',[30,90]],
   ['A trace of curvature','On a unit sphere the area of the northern cap gives the loop turn up to whole revolutions. A full revolution leaves the final direction unchanged.','Complete a loop close to the north pole. Compare the visible turn with the number of degrees accumulated relative to east.','As the cap shrinks the final arrows nearly agree, even though the local east basis turns almost a full circle relative to the arrow. A small residual records the enclosed curvature.',[75,360]],
  ],
  known:'A manifold has local coordinates. A metric adds lengths and angles. Here the round metric determines parallel transport. On a sphere the net turn around a simple loop equals the enclosed signed curvature modulo a whole turn.',
  proposal:'Can the interactions in a network support their own meaningful way to compare directions? The next chapters replace the smooth surface with local frames and links.',
  evidence:'The sphere is an exact worked example with prescribed curvature. To infer geometry from data, one would need independent probes of distances or transport along several paths.',
  links:[['Open the atlas of manifolds','/curriculum/topology-manifolds/sections/02-manifolds.html'],['Follow parallel transport','/curriculum/gauge-holonomy/sections/01-parallel-transport.html'],['Measure a closed loop','/curriculum/gauge-holonomy/sections/03-holonomy.html']],
 }),
 chapter({
  slug:'rotation',title:'The mathematics of rotation',question:'When does a full turn leave a trace?',
  lead:'Turn a little constellation through space. Look at its three coloured arms, then at the gold point that records the rotation. They have different ideas of what it means to come home.',
  controls:[['First axis · z',0,720,1,'°'],['Second axis · x',0,180,1,'°']],
  action:'Reverse the order',canvas:'Three axes rotate in space alongside a half-angle circle showing the sign of a lifted rotation.',
  caption:'The frame shows the rotation of ordinary vectors. The ring tracks the first rotation at half angle. The four signed components below give the combined unit quaternion.',
  steps:[
   ['A motion you can compose','A rotation can be followed by another. There is a do-nothing turn, and every turn has an undo. These are clues to a mathematical structure called a group.','Move the first slider to 90°, then bring it back to zero. Which arm stayed on its original line?','The blue z axis stays fixed during a pure z turn. Every length and angle between arms stays unchanged.',[0,0]],
   ['Order matters','In three dimensions a turn about the room’s vertical axis and a roll about a horizontal axis generally fail to commute.','Make two quarter turns. Reverse their order. Follow just the gold x arm.','The roll about x leaves an initial x arm alone. When z has already moved that arm, the same roll carries it elsewhere.',[90,90]],
   ['From a tiny turn to a Lie group','A Lie group lets us change a transformation smoothly. A tiny turn describes the direction in which the transformation begins to move.','Step the first slider one degree at a time with the arrow keys, then press Play.','A continuous family of finite rotations grows from an infinitesimal generator. Its axis and speed tell you how to start.',[0,0]],
   ['The hidden half angle','A unit quaternion stores a rotation using four numbers. For a turn around one axis the scalar and axial components trace a circle at half the angle.','Set x to zero and move z from 0° to 360°. Compare the arms and the gold point.','The frame returns. The quaternion goes from plus one to minus one. Opposite unit quaternions rotate every ordinary vector identically.',[0,0]],
   ['Twice around','Keeping track of the lifted path lets you distinguish a full turn from two full turns. This two-to-one relation is a double cover.','Continue from 360° to 720°. At which endpoint is the gold point back where it began?','Only after the second revolution has the continuous lift returned. A sign change of a spinor is observable through a relative phase, never by looking at these three arms alone.',[360,0]],
   ['The plane of a turn','Clifford algebra describes a rotation by its oriented plane. The plane spanned by x and y corresponds to the z axis in three dimensions. A rotor acts on both sides of a vector.','Apply the same x roll after z values of 0° and 360°. Compare the four components.','The quaternion changes sign. Zero components stay zero. The two signs in the rotor action cancel. In higher dimensions a plane still defines a turn even when a unique perpendicular axis is unavailable.',[0,60]],
  ],
  known:'Unit quaternions form a double cover of the orientation-preserving rotation group in three dimensions. In Euclidean three-space the even Clifford algebra gives the quaternion description with an appropriate basis.',
  proposal:'We use rotors to describe local orientations and their transport within the same algebra. This is a starting point for a physical model of coupled frames.',
  evidence:'The double cover is mathematics. Its use in physics needs a specific system and observable. The display rotates classical vectors and records a mathematical lift. It does not simulate a particle.',
  links:[['Study continuous rotation groups','/curriculum/sections/07-rotation-groups.html'],['Clifford rotors and frames','/learn/02-frames-and-frame-sector.html'],['Spin and centre symmetry in Lean','/lean/explorer.html?node=Foundation.Rung2.MotherPrimitivePhysicsBridges.bridge7_spin_double_cover_lorentz_and_center_symmetry_on_spine_su2']],
 }),
 chapter({
  slug:'primitive',title:'The Mother Primitive',question:'How do two clocks agree on what “together” means?',
  lead:'Imagine two observatories. Each has drawn a different mark for zero. Send the gold arrow to the blue clock, translating its angle along the way. Only then can you measure their agreement.',
  controls:[['Gold direction',-180,180,1,'°'],['Link turn',-180,180,1,'°'],['Gold zero mark',-180,180,1,'°']],
  action:'Align the arrows',compare:true,canvas:'Two local clocks with a variable reference mark. A third comparison circle shows the transported angle and its mismatch with the blue clock.',
  caption:'Each slider change begins a trial with unit coupling. The blue arrow starts at zero. During play both hands move and the link strength adapts. The fixed control holds that strength at one.',
  steps:[
   ['Make a comparison','A direction is an answer to a question about a reference mark. Two identical answers could refer to different physical directions.','With the experiment paused, turn only the gold zero mark. Watch the local reading and the comparison circle.','The reading changes. The physical direction does not. Translating between the two frames must include the zero mark.',[60,0,0]],
   ['A link carries a turn','A link specifies how to bring a direction from one place to the other. Its rotation is part of the model.','Point the gold arrow at 60°. Which link turn would cancel that offset?','A turn of minus 60° brings gold to blue. You can have agreement after transport even when the original arrows differ.',[60,0,0]],
   ['Measure a cost','The cosine of the gap is one at agreement and minus one at opposition. With positive coupling, a minus sign in the energy rewards agreement.','Start with a right angle. Align the arrows. Now try a half turn. Read the energy at each point.','With unit strength the energies are zero, minus one and plus one respectively. Opposition can be stationary even though it has the highest energy.',[90,0,0]],
   ['Change the language','A gauge change relabels directions at one site. To describe the same physical link we must translate its coordinates too.','Change the gold zero mark by 40°. Compare the gold reading with the coordinate turn printed for the link.','One loses 40° and the other gains 40°. The transported direction and the energy are unchanged. This cancellation is exact.',[70,-25,0]],
   ['Allow the bond to live','A fixed interaction changes the hands. An adaptive one can also change how strongly they respond next time.','Play from a large gap. Watch strength fall or rise, then repeat with the fixed control.','Weak initial agreement can reduce the strength. As the hands move closer the link can grow. The simple energy at fixed strength alone does not prove ascent for this coupled evolution.',[120,0,0]],
   ['From circles to matrices','A planar turn is the simplest case of a frame. More general frames can be compared by composing the inverse of one, a transport and the other. The real part of the trace scores alignment.','Cancel a 75° offset. Open the equation and match each of its three factors to a feature of the drawing.','For complex unit phases the product is a single turn. Its real part is exactly the cosine of the gap. With matrices the order of the factors matters.',[75,-75,0]],
  ],
  known:'Under a consistent change of basis the transported comparison transforms by conjugation. Its trace stays the same. This gives a way to make a scalar energy independent of local coordinates.',
  proposal:'The Mother Primitive uses this comparison on many bonds. The Clifford formulation studies a common mathematical description of phase and spin models. A shared form invites comparisons between systems.',
  evidence:'Check the cancellation in the instrument and its stated algebraic conditions in Lean. A shared energy alone cannot identify the field, coupling law or dimension realised in nature.',
  links:[['Build a gauge transformation','/curriculum/gauge-holonomy/sections/02-gauge.html'],['Specialisation to phase and spin in Lean',proof('cliffordMotherPrimitive_specializes_u1_and_su2')],['Gauge invariance in Lean',proof('cliffordMotherPrimitive_gauge_and_holonomy_invariant')]],
 }),
 chapter({
  slug:'vacuum',title:'The living vacuum',question:'What would you see if you could disturb empty space?',
  lead:'Start with a single light. Give it a neighbour. Let each connection keep a little of the history of the two ends. Now send a disturbance across the field and watch where it goes.',
  steps:[
   ['A first beat','Each point has an internal direction. Its light brightens and fades once per turn. The hand and the pulse are two views of the same phase.','Begin at One. Play, then pause at the brightest instant. Where is the hand pointing?','The glow follows the horizontal component of the hand. The model supplies the clock, its pace and the rule for drawing light. None of them appeared from nothing.',0],
   ['Two islands','Independent clocks can happen to agree for a moment. If their natural speeds differ, the agreement drifts.','Choose Two and press Play. Wait for the hands to pass one another. Will they stay together?','With the link still absent each clock advances at its own rate. A single instant of agreement is weak evidence of interaction.',1],
   ['A living link','The clocks now pull one another. The size of that pull depends on their gap and a strength that also changes.','Select Connect and press Play. Trace the link strength as they draw together. Freeze links and replay the same start.','Aligned hands exert little instantaneous pull even when the connection is strong. A fixed connection can also synchronise clocks.',2],
   ['The neighbours of neighbours','Every point in this patch sees at most four neighbours. We supply an initial wave. How far does a new disturbance travel in one step?','Select 256 and pause. Pick one light, send a pulse and step forward. Where do rose rings appear? Compare a near and a distant light.','The instrument keeps an untouched copy. A rose ring marks a detectable change from that copy. The kick turns one hand. In the first solver step only incident links and immediate neighbours can respond to the change. Repeated local steps spread it.',3],
   ['A loop with a twist','Walk around a tiny square and count the shortest signed turn between successive phases. A full turn signals a defect in this discrete field.','Choose 4,096. Show winding. Find an amber mark and a cyan one. Zoom into a bond and follow the local pattern.','The colours mark opposite signs of winding. They can move or cancel. On a grid a turn crossing the half-turn convention can also change the count.',4],
   ['What has been assumed?','Here the square grid, time step, natural frequencies and initial texture are all inputs. The dynamics can organise these ingredients.','Select 102,400. Follow one region. Compare it with a reset using fixed links. Could this experiment decide the dimension of space?','Changing scale starts a fresh grid. Two dimensions were chosen in advance. Deriving a geometry would demand a separate test where the answer was free to differ.',5],
  ],
  known:'In field models a disturbance can travel through exchanges between neighbours. The quantum vacuum is the lowest-energy state of a quantum field in a specified setting. These classical clocks are a teaching model.',
  proposal:'Could dynamical couplings and local frame transport give rise to large-scale physical behaviour? Our candidate models test specific consequences. This two-dimensional sketch leaves out their higher-dimensional geometry.',
  evidence:'The patterns here are computed from chosen initial conditions. They are neither a reconstruction of the Big Bang nor evidence for an oscillator medium in space. A prediction would need to distinguish this idea from ordinary field physics.',
  links:[['Inspect changing links','/curriculum/living-k/sections/02-the-rule.html'],['Coupling specialisation in Lean',proof('cliffordCLR_U1_eq_spine_clr')],['Cosmology and its tests','/physics/cosmology/'],['Read the living vacuum study','/papers/07c-living-vacuum-cosmology-axion-leptogenesis/']],
 }),
];

const raw=String.raw;
function mathematics(slug) {
  const glossary={};
  function sym(key,role,tex,name,pronounce,description) {
    const id='journey_'+key;
    glossary[id]={name,pronounce,description};
    return raw`\htmlData{symbol=${id}}{\htmlClass{eq-symbol ${role}}{${tex}}}`;
  }
  const equations=[];
  const equation=(label,tex,reading)=>equations.push(`<div class="math-block" id="eq-${slug}-${equations.length}">
    <span class="status-pill identity">ALGEBRAIC IDENTITY · ${label}</span>$$ ${tex} $$</div><p>${reading}</p>`);
  const strength=()=>sym('K','struct','K','Bond strength','capital kay','The current strength of the connection. During a fixed-control trial it stays at its starting value.');
  const gap=()=>sym('gap','state',raw`\delta`,'Phase gap','delta','The neighbour’s angle after transport minus the local angle. A full turn does not change its sine or cosine.');
  const sinGap=()=>sym('pull','op',raw`\sin\delta`,'Signed response','sine of delta','The sine points a clock towards its neighbour along the shorter arc. At exact opposition there is no preferred way around.');
  const cosGap=()=>sym('score','state',raw`\cos\delta`,'Agreement','cosine of delta','One for agreement, zero at a right angle and minus one for opposite directions.');
  if(slug==='motion') {
    equation('Ideal linear spring',raw`${sym('T','state','T','Period','tee','The time in seconds for the motion to repeat. A motionless mass still has a natural period for small disturbances.')} =
      ${sym('full','op',raw`2\pi`,'One revolution','two pi','A full turn in radians.')} \sqrt{\frac{
      ${sym('m','struct','m','Mass','em','Mass in kilograms. Increasing it slows the beat.')}}{
      ${sym('k','param','k','Stiffness','lowercase kay','Force per metre of stretch. A stiffer spring accelerates the weight more strongly.')}}}`,
      'Divide mass by stiffness. Take the square root, then multiply by one full turn in radians. To match the small swings of a pendulum, multiply the same mass-to-stiffness ratio by gravitational acceleration to get its length.');
  }
  if(slug==='order'||slug==='vacuum') {
    equation('One neighbour’s contribution',raw`${sym('p','state','p','Pull','pee','The extra angular speed this neighbour adds. The other hand receives its negative.')} = ${strength()} \, ${sinGap()}`,
      'Start with the natural angular speed. Add one signed pull for each neighbour. Equal and opposite pulls cancel when summed over the whole network.');
  }
  if(slug==='geometry') {
    equation('Round sphere, eastward path',raw`${sym('alpha','state',raw`\alpha`,'Carried angle','alpha','Angle of the carried arrow from local east towards north. We start at zero.')} =
      -${sym('longitude','struct',raw`\Delta\lambda`,'Longitude travelled','delta lambda','Eastward travel in angular units, measured at the centre around the polar axis.')}
      ${sym('latitude','op',raw`\sin\varphi`,'Latitude factor','sine of phi','The rate at which the east and north frame rotates within the tangent plane per unit longitude. It vanishes at the equator.')}`,
      'Multiply the travelled longitude by minus the sine of the latitude. At 30° north that sine is one half. A full eastward circuit turns the carried arrow through minus 180° relative to east.');
  }
  if(slug==='rotation') {
    equation('Lift of one axis rotation',raw`${sym('quat','state','q','Unit quaternion','cue','One real component and three imaginary components, with total squared length one.')} =
      ${sym('real','op',raw`\cos(\theta/2)`,'Real component','cosine of half theta','The horizontal coordinate of the gold point on the ring.')}+
      ${sym('axis','struct',raw`\mathbf{n}`,'Rotation axis','bold en','A unit direction represented by a pure imaginary quaternion.')} \,
      ${sym('imag','param',raw`\sin(\theta/2)`,'Axial component','sine of half theta','The vertical coordinate of the gold point. It multiplies the direction of the axis.')}`,
      'Halve the desired angle before taking sine and cosine. Rotate a vector by multiplying it on the left by the quaternion and on the right by its inverse. Changing both signs has no effect.');
  }
  if(slug==='primitive') {
    const energy=()=>sym('H','state','H','One bond’s energy','aitch','Lower energy means stronger agreement when the coupling is positive and held constant.');
    equation('Matrix bond, unnormalised trace',raw`${energy()}=-${strength()}\,
      ${sym('trace','op',raw`\mathrm{Re}\,\mathrm{Tr}`,'Alignment score','real part of the trace','Add the diagonal entries and take the real part. A change of basis by conjugation leaves the trace unchanged.')}
      (${sym('a','state',raw`U_i^\dagger`,'Blue inverse','you sub eye dagger','For a unitary frame the conjugate transpose undoes the local orientation.')}
      ${sym('link','struct',raw`R_{ij}`,'Transport','are sub eye jay','Bring a direction from the gold frame into the blue frame.')}
      ${sym('b','state',raw`U_j`,'Gold frame','you sub jay','The orientation at the sending site in its own coordinates.')} )`,
      'Read the product from right to left. Take gold, carry it over the link, then undo blue. The result measures a relative rotation.');
    equation('One complex component',raw`${energy()}=-${strength()}\,${cosGap()}`,
      'For planar unit phases the real part is the cosine of the remaining angle. Add these energies over distinct bonds to describe a network.');
  }
  if(['vacuum','primitive','order'].includes(slug)) {
    equation('Local CLR used here',raw`${sym('rate','state',raw`\dot K`,'Rate of adaptation','kay dot','The instantaneous change of strength in one model time unit.')}
    =${sym('learning','param','0.65','Adaptation rate','zero point six five','This example sets the pace of the bond dynamics. It is a model choice.')}
    \Big(${cosGap()}\,${sym('R0','op','R_0(K)','Circular response','are zero of kay','The ratio of the modified Bessel functions I one and I zero at this strength. For weak links it is approximately half the strength.')}
    -${sym('cost','struct','K/4','Cost','kay over four','A linear decay term. Without enough agreement it weakens this bond.')} \Big)`,
    'Multiply agreement by the circular response and subtract the cost. Positive means the bond grows. The dot describes a continuous rate. The instrument takes finite steps, so numerical error remains.');
    equation('Local angle difference',raw`${gap()} = ${sym('there','param',raw`\theta_{j\to i}`,'Arriving angle','theta from jay to eye','The direction carried from the neighbour into the local frame. In the simple unturned lattice it is just the neighbouring hand.')} - ${sym('here','state',raw`\theta_i`,'Local angle','theta sub eye','The angle at this end of the link.')}`,
      'A change of zero on the local clock shifts both readings equally. Subtraction removes their common shift.');
  }
  return {glossary,math:`<details class="pj-math"><summary>Open the mathematics · select any coloured term</summary>
    <p>Choose a term to see its name, pronunciation and role. Read one line at a time.</p>${equations.join('')}</details>`};
}

function cosmos(home) {
  return `<div class="pj-glass pj-cosmos" data-start="${home?'story':'field'}">
    <div class="pj-stagehead"><button type="button" data-begin class="pj-primary">Begin the story</button>
    <div class="pj-scales" role="group" aria-label="Choose a scale and reset">${['One','Two','Connect','256','4,096','102,400'].map((l,i)=>`<button type="button" data-scale="${i}" aria-pressed="false">${l}</button>`).join('')}</div>
    </div>
    <canvas class="pj-screen" tabindex="0" aria-label="An adaptive lattice of luminous clocks. Click or use arrow keys to inspect a bond. Space sends a pulse."></canvas>
    <div class="pj-read"><span data-cue></span><span class="pj-inspector" data-inspector></span></div>
    <div class="pj-controls">
      <button type="button" data-play class="pj-primary">Play</button><button type="button" data-step>Step</button>
      <button type="button" data-pulse>Pulse</button><button type="button" data-zoom>Zoom in</button>
      <button type="button" data-wind>Show winding</button><button type="button" data-compare>Freeze links</button>
      <button type="button" data-reset>Reset</button></div>
  </div>
  <p class="pj-caption">A model universe of coupled clocks. Brightness and height show phase. Pick a scale for a fresh grid. Select a light with the pointer or arrow keys, then send a pulse. Choose Freeze links to repeat the trial with fixed strengths. ${home?'We supply the initial waves and twists. This is a thought experiment about order. <a href="{{ROOT}}/physics/vacuum/">Explore its equations and limits →</a>':'The initial waves and twists are supplied. The inspector shows the phase and the strength of one adjoining bond. Amber and cyan rings mark positive and negative winding.'}</p>
  <noscript>To move the clocks, enable JavaScript. The chapter texts, predictions and explanations are readable without it.</noscript>`;
}

export function earlyLab(chapter,home=false) {
  const {slug}=chapter;
  const {math,glossary}=mathematics(slug);
  if (slug==='vacuum') return {html:cosmos(home)+(home?'':math),script:'universe',glossary};
  const html=`<div class="pj-glass pj-instrument" data-kind="${slug}">
    <canvas class="pj-screen" role="img" aria-label="${chapter.canvas}"></canvas>
    <div class="pj-read"><strong data-primary></strong><span data-secondary></span></div>
    <div class="pj-tune">${chapter.controls.map(([label,min,max,step,unit],i)=>`<label><output for="knob-${i}"></output>${label}
      <input id="knob-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${chapter.lessons[0].preset[i]}" data-unit="${unit}"></label>`).join('')}</div>
    <div class="pj-controls">
      <button type="button" class="pj-primary" data-play>Play</button><button type="button" data-step>Step</button>
      <button type="button" data-action>${chapter.action}</button>
      ${chapter.compare?'<button type="button" data-compare>Use fixed control</button>':''}
      <button type="button" data-reset>Reset</button>
    </div>
    <script type="application/json" class="pj-presets">${JSON.stringify(chapter.lessons.map(l=>l.preset))}</script>
  </div><p class="pj-caption">${chapter.caption}</p>${math}`;
  return {html,script:'instruments',glossary};
}
