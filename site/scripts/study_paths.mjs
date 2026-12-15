// Each row is a distinct reading sequence, from a first encounter to a research
// question. Short visits sample the sequence. Courses also include its foundations.
const topics = {
  maths: {
    label: 'Mathematics', question: 'What does it mean to multiply by a turn?',
    inquiry: 'Find a rule that preserves the distance between every pair of points. Does it preserve handedness too?',
    new: '01-number-line 02-functions 03-vectors 04-unit-circle 05-complex-numbers 06-phasors 07-matrices 08-chance 09-gradients',
    familiar: '03-vectors 04-unit-circle 05-complex-numbers 06-phasors 07-matrices 01-rotations 07-rotation-groups 08-chance 09-gradients',
    research: '06-phasors 07-matrices 09-gradients 08-chance 07-rotation-groups svd-procrustes 04-coherence-theorem',
  },
  coherence: {
    label: 'Coherence', question: 'When does a rising score tell us that something learned?',
    inquiry: 'Keep the same starting state and sensory input. Compare learned and fixed couplings on a second task. What observation would distinguish learning from synchronization?',
    new: '00-phase-and-sound 01-oscillators 02-capital 03-clr 04-coherence-theorem 05-memory-basins 10-transfer',
    familiar: '06-phasors 01-oscillators 02-capital 03-clr 04-coherence-theorem 05-memory-basins 10-transfer',
    research: '04-coherence-theorem 03-repair 05-memory-basins 10-transfer 04-living-mind-arch',
  },
  sound: {
    label: 'Music', question: 'Why does a sound have a shape?',
    inquiry: 'Record two patterns from the same plate. Can another person tell which frequency made each one without hearing either note?',
    new: '00-phase-and-sound 01-harmonograph 02-chladni 03-why-the-pattern 04-chladni-lab 01-modes 02-laplacian 03-fiedler',
    familiar: '01-harmonograph 02-chladni 01-modes 03-why-the-pattern 04-chladni-lab 02-laplacian 03-fiedler',
    research: '04-chladni-lab 01-modes 02-laplacian 03-fiedler 01-oscillators 04-coherence-theorem',
  },
  memory: {
    label: 'Memory', question: 'Where does a memory go when everything goes quiet?',
    inquiry: 'Compare a quiet interval with the same interval under frozen couplings. Which earlier experience still changes the response to an identical cue?',
    new: '05-native-in-the-living-mind 01-coherence-theorem 01-oscillators 02-capital 03-clr 05-memory-basins 01-quenched 02-the-rule 03-repair',
    familiar: '01-oscillators 02-capital 03-clr 05-memory-basins 01-quenched 02-the-rule 03-repair 04-living-mind-arch',
    research: '05-memory-basins 02-the-rule 03-repair 04-living-mind-arch 03-fold-kv-and-ir-radar 04-gate18-portable-memory',
  },
  life: {
    label: 'Living systems', question: 'How can a living network repair itself?',
    inquiry: 'Try the same cut in a changing network and a frozen one. Does the network recover a useful function, or only a familiar pattern?',
    new: '01-coherence-theorem 05-native-in-the-living-mind 01-oscillators 02-capital 03-clr 01-quenched 02-the-rule 03-repair 01-the-edge',
    familiar: '01-quenched 02-the-rule 03-repair 01-the-edge 02-holonomy-strange-loop 03-criteria-c1-c4 04-living-mind-arch',
    research: '03-repair 01-the-edge 02-holonomy-strange-loop 03-criteria-c1-c4 04-living-mind-arch 05-molecular-electron-density-r3d',
  },
  language: {
    label: 'Language', question: 'Can two languages share a shape?',
    inquiry: 'Align two sets of examples and hide a third set. How well does the map transfer compared with a shuffled dictionary?',
    new: '03-transformers-and-meaning 01-rotations 01-tokens 02-attention 03-residual-stream 04-sphere 01-sphere-dynamics 02-effective-coupling 03-tokens-as-paths 01-platonic-rotation',
    familiar: '01-tokens 02-attention 03-residual-stream 04-sphere 03-tokens-as-paths 01-platonic-rotation 02-nematic-lohe-equivalence 03-causal-steering-e1-e5 04-zero-nn-frontier-e6-e7',
    research: '01-platonic-rotation 02-nematic-lohe-equivalence 03-causal-steering-e1-e5 04-zero-nn-frontier-e6-e7 01-transformer-anatomy 02-spectral-collapse-and-bundle 03-fold-kv-and-ir-radar 04-gate18-portable-memory 05-lohecore-architecture',
  },
  geometry: {
    label: 'Geometry', question: 'What changes on a journey back to the same point?',
    inquiry: 'Walk the same loop in opposite directions. Which change survives when you turn every local compass by a different angle?',
    new: '02-frames-and-frame-sector 01-rotations 01-parallel-transport 02-gauge 03-holonomy 01-topology 02-manifolds 03-counting-loops lean',
    familiar: '01-parallel-transport 02-gauge 03-holonomy 07-rotation-groups 01-topology 02-manifolds 03-counting-loops 01-vortices 02-the-argument 03-the-wall',
    research: '03-holonomy 07-rotation-groups svd-procrustes 01-platonic-rotation 05-molecular-electron-density-r3d 02-holonomy-strange-loop lean',
  },
  space: {
    label: 'The universe', question: 'What could a wave tell us about space?',
    inquiry: 'Choose a model of space. Find one observation it would struggle to explain and a second model that might explain it. What would separate them?',
    new: '04-native-in-the-universe 01-liquid-crystal-spacetime 02-black-holes-cosmic-hard-drives 03-cosmic-sudoku-three-families 04-cosmic-timeline 05-how-to-prove-us-wrong falsification',
    familiar: '01-vortices 02-the-argument 03-the-wall 01-squinting 02-flows 03-universality 05-how-to-prove-us-wrong falsification',
    research: 'gravity standard-model cosmology falsification 01-squinting 02-flows 03-universality',
  },
  proof: {
    label: 'Proof', question: 'How do we know a pattern must hold?',
    inquiry: 'Take one assumption out of a theorem. Find a small example where the conclusion fails, or write down why you suspect it still holds.',
    new: 'lean primer explorer formal-proof-lean 01-oscillators 02-capital 04-coherence-theorem',
    familiar: 'primer explorer formal-proof-lean 01-modes 02-laplacian 03-fiedler 04-coherence-theorem',
    research: 'explorer formal-proof-lean 03-fiedler 04-coherence-theorem 03-holonomy 02-nematic-lohe-equivalence',
  },
};

export const levels = { new: 'I’m new to this', familiar: 'I know the basics', research: 'I do research' };
export const lengths = { one: 'One lesson', short: 'Four lessons', course: 'Full course' };

export function makePaths(lessons) {
  const bySlug = new Map();
  for (const url of Object.keys(lessons)) {
    const id = url.split('/').filter(Boolean).pop().replace(/\.html$/, '');
    if (bySlug.has(id)) throw Error('Ambiguous study step ' + id);
    bySlug.set(id, url);
  }
  // Prerequisites that point at a workshop refer to all its numbered sections.
  function expand(url, result, visiting = new Set()) {
    if (result.has(url)) return;
    if (visiting.has(url)) throw Error('Circular prerequisite ' + url);
    visiting.add(url);
    for (const { href } of lessons[url].prerequisites) {
      if (lessons[href]) expand(href, result, visiting);
      else if (href.endsWith('/') && href !== '/physics/') {
        for (const key of Object.keys(lessons).sort()) if (key.startsWith(href)) expand(key, result, visiting);
      }
    }
    visiting.delete(url);
    result.add(url);
  }
  const paths = {};
  for (const [id, topic] of Object.entries(topics)) {
    const { label, question, inquiry } = topic;
    const routes = {};
    for (const level of Object.keys(levels)) {
      const route = topic[level].split(' ').map(key => {
        if (!bySlug.has(key)) throw Error('Unknown study step ' + key);
        return bySlug.get(key);
      });
      const result = new Set();
      for (const url of route) expand(url, result);
      routes[level] = { one: route.slice(0, 1), short: route.slice(0, 4), course: [...result] };
    }
    paths[id] = { label, question, inquiry, routes };
  }
  return paths;
}
