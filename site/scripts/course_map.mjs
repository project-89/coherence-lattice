// Concept labels double as search terms. The same order is exported for tutors,
// used by the reading plan, and rendered as ordinary links without JavaScript.
const blocks = [
  ['first-light','Core journey','From one blink to a memory', 'Follow one light through five experiments. Give it a neighbour, invent a message and look for a trace of the past.', 'fireflies', [
    ['01-coherence-theorem','How do two lights blink together?'],['02-frames-and-frame-sector','Which turn came first?'],
    ['03-transformers-and-meaning','Who follows whom?'],['04-native-in-the-universe','How does a wave travel?'],['05-native-in-the-living-mind','Can a nudge leave a trace?']]],
  ['maths','Mathematics from the beginning','How can a number turn?', 'Start with a step on a line. By the end you can read a rotating wave, follow a gradient and ask how much evidence one success gives you.', 'spiral', [
    ['01-number-line','Signed numbers, ratios and units'],['02-functions','Functions, rates and derivatives'],['03-vectors','Vectors, coordinates and length'],
    ['04-unit-circle','Radians, sine and cosine'],['05-complex-numbers','Complex numbers and multiplication'],['06-phasors','Euler’s formula and phasors'],
    ['07-matrices','Matrices, area and orientation'],['08-chance','Probability and evidence'],['09-gradients','Gradients, step size and stability']]],
  ['tier-beginner','Waves and sound','Can you hear two clocks agree?', 'Listen for the slow pulse inside two nearby notes. Then find the places on a vibrating plate where the sand can rest.', 'wave', [
    ['00-phase-and-sound','Phase, beats and frequency locking'],['01-harmonograph','The Harmonograph'],['02-chladni','Chladni plates'],['03-why-the-pattern','Driven resonance'],['04-chladni-lab','Modes and boundary conditions']]],
  ['tier-intermediate','Rotations and spaces','What stays the same when the map turns?', 'Turn a star map, then try to match its reflection. Find which shapes let you close a loop and which leave a trace.', 'rotation', [
    ['01-rotations','Rotations and dot products'],['07-rotation-groups','Rotation groups in two, three and many dimensions'],['svd-procrustes','SVD and orthogonal Procrustes'],
    ['01-topology','Topology'],['02-manifolds','Manifolds and local coordinates'],['03-counting-loops','Winding number']]],
  ['frames','Transport and curvature','Can you return facing a new direction?', 'Carry an arrow around a sphere. Change the local compasses and see which part of the turn belongs to the path.', 'loop', [
    ['01-parallel-transport','Parallel transport'],['02-gauge','Gauge transformations'],['03-holonomy','Holonomy']]],
  ['networks','Networks and collective motion','Where does a network bend?', 'Pluck a chain and watch which parts move together. Find a weak connection using only the shape of the motion.', 'network', [
    ['01-modes','Normal modes'],['02-laplacian','The graph Laplacian'],['03-fiedler','Fiedler vectors and connectivity']]],
  ['coherence','The physics of intelligence','How can a group agree and stay diverse?', 'Build the case for coherence ascent from interacting clocks. Change the couplings, then ask what the mathematics actually guarantees.', 'clock', [
    ['06-von-mises','Circular statistics and the von Mises distribution'],['01-oscillators','Coupled oscillators and Kuramoto dynamics'],
    ['02-capital','Coherence Capital'],['03-clr','The Coherent Learning Rule'],['04-coherence-theorem','Coherence ascent and its assumptions'],['05-memory-basins','Attractors and memory basins']]],
  ['tier-advanced','Adaptive networks','Could a bond remember?', 'Compare a network that changes with one that stays fixed. Test which effects survive a cut and which rely on a cue.', 'bond', [
    ['01-quenched','Frozen and adaptive coupling'],['02-the-rule','Local plasticity'],['03-repair','Recovery after a cut']]],
  ['scales','Order, noise and scale','Which details can we forget?', 'Follow a pair of vortices, then group a field into larger blocks. Keep track of what each change of scale costs.', 'scale', [
    ['free-energy-entropy','Entropy and free energy'],['01-vortices','Vortex pairs'],['02-the-argument','The BKT transition'],['03-the-wall','Correlations and finite size'],
    ['01-squinting','Coarse-graining'],['02-flows','Renormalisation flows'],['03-universality','Testing universality']]],
  ['language-path','Inside a transformer','What happens to a word as you read?', 'Follow a token through attention and the residual stream. Compare its motion to interacting directions on a sphere.', 'language', [
    ['01-tokens','Tokenisation and embeddings'],['02-attention','Attention weights'],['03-residual-stream','The residual stream'],['04-sphere','Normalisation and geometry'],
    ['01-sphere-dynamics','Lohe oscillators on a hypersphere'],['02-effective-coupling','Effective coupling'],['03-tokens-as-paths','Token trajectories']]],
  ['meaning','The geometry of language','Could different systems find a common map?', 'Try aligning two representations. Leave examples out of the fit and see whether the map still works on them.', 'map', [
    ['01-platonic-rotation','The Platonic rotation'],['02-nematic-lohe-equivalence','Contrastive learning and nematic order'],
    ['03-causal-steering-e1-e5','Causal steering'],['04-zero-nn-frontier-e6-e7','ZeroNN and oscillator geometry'],['05-molecular-electron-density-r3d','Molecular geometry and electron density']]],
  ['anatomy','Transformer anatomy and memory','What can travel between models?', 'Follow a direction through a layer, a compressed memory and a second model. Find where information disappears.', 'fold', [
    ['01-transformer-anatomy','Transformer anatomy, RoPE and layer normalisation'],['02-spectral-collapse-and-bundle','Spectral collapse and bundles'],
    ['03-fold-kv-and-ir-radar','Fold-KV and retrieval'],['04-gate18-portable-memory','Portable memory'],['05-lohecore-architecture','LoheCore and causality']]],
  ['proof-path','Mathematical proof','What would have to be true?', 'Take a small argument apart. Read its assumptions, change one and follow a proof back to its Lean source.', 'proof', [
    ['lean','A first proof'],['primer','Proof structure'],['formal-proof-lean','Formal reasoning in Lean 4'],['explorer','The proof explorer']]],
  ['mind','Memory and living systems','What would count as learning?', 'Follow an experience into a changing system, then try to separate a useful memory from simple persistence.', 'memory', [
    ['01-the-edge','The edge between order and noise'],['02-holonomy-strange-loop','Closed paths and self-reference'],['03-criteria-c1-c4','Testing proposed criteria'],['04-living-mind-arch','Living Mind architecture'],['10-transfer','A controlled test of learning']]],
  ['tier-cosmos','A proposed physics of space','Could waves tell us about the universe?', 'Explore five thought experiments. Separate the familiar physics in each illustration from the proposal it helps explain.', 'cosmos', [
    ['01-liquid-crystal-spacetime','A model of spacetime'],['02-black-holes-cosmic-hard-drives','Black holes and information'],['03-cosmic-sudoku-three-families','Particle families'],['04-cosmic-timeline','Cosmic history'],['05-how-to-prove-us-wrong','Tests and alternatives']]],
  ['evidence','Testing the physics','Where could the theory fail?', 'Compare the candidate framework with observations and competing explanations. Look for a measurement that could settle a disagreement.', 'signal', [
    ['gravity','Gravity and observational tests'],['standard-model','Matter and the Standard Model'],['cosmology','Cosmology'],['falsification','Falsification and retired hypotheses']]],
];

// Let a reader search in the terms they remember, including common US spellings.
const keywords = {
  '01-coherence-theorem':'oscillator firefly phase coupling synchronization synchronisation rhythm coherence variety',
  '02-frames-and-frame-sector':'turns frame rotation order noncommutative double cover SO(3) SU(2)',
  '03-transformers-and-meaning':'language sentence word order meaning word maps Procrustes order',
  '04-native-in-the-universe':'waves and space pulse wave speed inertia reflection',
  '05-native-in-the-living-mind':'adaptive links memory and change history learning CLR coupling',
  '02-functions':'calculus slope velocity tangent',
  '03-vectors':'linear algebra Pythagoras components',
  '04-unit-circle':'trigonometry trig wave',
  '05-complex-numbers':'imaginary unit complex plane',
  '06-phasors':'complex exponential Euler phasor interference',
  '07-matrices':'linear algebra matrix determinant shear reflection',
  '08-chance':'statistics probability binomial multiple testing',
  '09-gradients':'calculus gradient ascent optimisation optimization',
  '00-phase-and-sound':'coupled oscillators synchronization synchronisation audio',
  '01-rotations':'linear algebra cosine similarity',
  '07-rotation-groups':'SO(2) SO(3) SO(D) axes noncommutative',
  'svd-procrustes':'linear algebra singular value decomposition Kabsch',
  '02-manifolds':'manifold dimension atlas charts',
  '03-counting-loops':'torus winding topology Möbius',
  '02-gauge':'compass frames Foucault',
  '03-holonomy':'parallel transport Gauss Bonnet',
  '02-capital':'diversity agreement order parameter',
  '03-clr':'CLR adaptive couplings',
  '01-tokens':'tokenization language model LLM',
  '02-attention':'queries keys values softmax',
  '04-sphere':'normalization unit sphere RMSNorm',
  '01-transformer-anatomy':'LayerNorm normalization transformers rotary positional embeddings',
  '02-nematic-lohe-equivalence':'InfoNCE energy',
  '03-fold-kv-and-ir-radar':'FoldCore compression cache',
  '04-zero-nn-frontier-e6-e7':'Zero NN zero-nn Platonic manifold',
  '10-transfer':'fixed controls learning adaptation',
  'lean':'Lean 4 gauge invariance',
  'explorer':'Lean 4 registry theorems',
};

export function syllabus(lessons) {
  const pending = new Map(Object.keys(lessons).map(url=>[url.split('/').filter(Boolean).pop().replace(/\.html$/,''),url]));
  const courses = blocks.map(([id,title,question,intro,illustration,rows])=>({
    id,title,question,intro,illustration,lessons:rows.map(([key,subject])=>{
      const url = pending.get(key);
      if (!url) throw Error('Unmapped or repeated lesson in '+id+': '+key);
      pending.delete(key);
      return {url,subject,keywords:keywords[key] || ''};
    })
  }));
  if (pending.size) throw Error('Add these lessons to the syllabus: '+[...pending.keys()].join(', '));
  return courses;
}

function drawing(figure) {
  // Small original line engravings. All numerical diagrams live in the chapters.
  const {cos,sin,PI} = Math, tau=2*PI;
  const xy=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
  const curve=(f,steps=66)=>Array.from({length:steps+1},(_,i)=>(i?'L':'M')+xy(...f(i/steps))).join('');
  let ink='';
  const line=(d,gold=false,opacity=1)=>{ink+=`<path stroke="${gold?'var(--brass)':'currentColor'}" opacity="${opacity}" d="${d}"/>`;};
  const dot=(x,y,r=2)=>{ink+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="var(--brass)" stroke="none"/>`;};
  if (['network','language','proof','fireflies'].includes(figure)) {
    const n = figure==='proof'?3:5;
    for(let i=0;i<n;i++){
      let x = 9+i*76/(n-1), y=figure==='fireflies'?23+16*sin(4*x):12;
      for(let j=0;j<n;j++){
        if(figure==='proof' && j!==1)continue;
        line(`M${xy(x,y)}L${xy(9+j*76/(n-1),figure==='fireflies'?y+11:53)}`,i===j,figure==='language'?.2+.7*+(j===i):.4);
      }
      dot(x,y);dot(x,53);
    }
  } else for(let k=0;k<7;k++){
    const a=k*PI/7;
    line(curve(u=>{
      const t=tau*u;
      switch(figure){
        case 'spiral': return [47+34*u*cos(1.6*t+a*.4),33+30*u*sin(1.6*t+a*.4)];
        case 'wave': return [4+86*u,33+22*sin(t*1.5+a)*sin(t*.5)];
        case 'rotation': return [47+28*cos(t)*cos(a)-9*sin(t)*sin(a),33+28*cos(t)*sin(a)+9*sin(t)*cos(a)];
        case 'loop': return [47+32*cos(t),33+25*sin(t)*cos(a)];
        case 'clock': return [47+24*cos(t)+6*cos(6*t+a),33+24*sin(t)-6*sin(6*t+a)];
        case 'bond': return [47+39*cos(t),33+(16+12*cos(a))*sin(2*t)];
        case 'scale': return [47+26*Math.sign(cos(t))*Math.abs(cos(t))**(.3+.26*k),33+26*Math.sign(sin(t))*Math.abs(sin(t))**(.3+.26*k)];
        case 'map': return [47+34*cos(t)*cos(.35)+7*sin(a+t),33+24*sin(t)*sin(a+t)];
        case 'fold': return [47+32*sin(t),33+23*cos(3*t+a)];
        case 'memory': return [47+33*cos(t),33+21*sin(t)+6*sin(t*4+a)];
        case 'cosmos': return [47+31*cos(t)*cos(a),33+25*sin(t)];
        default: return [4+86*u,33+24*sin(4*t+a/3)*Math.exp(-45*(u-.48)**2)];
      }
    }),k===5,.45+k*.065);
  }
  return `<svg class="engraving" viewBox="0 0 94 66" fill="none" stroke-width="1.1" aria-hidden="true">${ink}</svg>`;
}
export function renderMap(guide,esc) {
  const {courses,lessons}=guide;
  const total=Object.keys(lessons).length;
  return `<section class="syllabus" aria-labelledby="courses">
    <div class="chapter-label">The full syllabus</div>
    <h2 id="courses">From a number line to a <em>living mind.</em></h2>
    <p>Follow the chapters in order or find a question of your own. Each lesson opens with something to try. A <a href="{{ROOT}}/study/">personal study plan</a> can bring in the background you need.</p>
    <nav class="syllabus-more" aria-label="Beyond the syllabus">
      <a href="{{ROOT}}/curriculum/workshop/">Try the equation workshop →</a>
      <a href="{{ROOT}}/curriculum/map/">Explore planned courses →</a>
    </nav>
    <div class="syllabus-tools" hidden>
      <label><span>Find a lesson</span><input type="search" id="find-lesson" placeholder="Try complex numbers, attention, or memory" autocomplete="off"></label>
      <output id="lesson-count" for="find-lesson">${total} lessons</output>
      <button type="button" id="expand-courses" aria-expanded="false">Show all lessons</button>
    </div>
    <p id="no-lessons" hidden>Try a broader term or <button type="button">clear your search</button>.</p>
    ${courses.map(({id,title,intro,question,illustration,lessons:rows},i)=>`<details class="course-part" id="${id}">
      <summary>${drawing(illustration)}<span><small>${String(i+1).padStart(2,'0')} &nbsp; · &nbsp; ${rows.length} lessons</small>
      <strong>${esc(title)}</strong><span>${esc(question)}</span></span></summary>
      <div class="part-body">
      <p>${esc(intro)}</p>
      <ol>${rows.map(({url,subject,keywords})=>`<li data-topics="${esc(keywords)}"><a href="{{ROOT}}${url}"><strong>${esc(subject)}</strong><span>${esc(lessons[url].objective)}</span></a></li>`).join('')}</ol>
      </div>
    </details>`).join('')}
  </section>`;
}
