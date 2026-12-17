// These are short reading prompts and the scope of the evidence a card
// highlights. The manuscript, review and receipt fields stay with the owner.
const measured = 'MEASURED (Audited)';
const exploratory = 'PRELIMINARY / EXPLORATORY';
const proven = 'PROVEN (Lean 4)';
const cards = {
  'the-platonic-manifold': [
    'What can simulated oscillators reconstruct from the words that appear together in English?',
    ['Scaling and name-only steering', exploratory], ['Sentence insertion', measured],
  ],
  'platonic-rotation': [
    'After we align two language models using examples, can we find the same passages in both?',
    ['Passage matching', measured],
  ],
  'zero-nn-platonic-manifold': [
    'Why does a term in a learning rule also appear in the geometry of oscillators?',
    ['Second-order term', 'ALGEBRAIC IDENTITY'],
  ],
  '3d-molecular-resonance': [
    'What can a cloud of electrons tell us that a drawing of a molecule might miss?',
    ['Molecular comparisons', exploratory],
  ],
  'living-platonic-dynamics': [
    'Can a new observation find its place while old landmarks stay put?',
    ['Matrix update rule', proven],
  ],
  'coherence-capital-gauge-atlas': [
    'Can a map keep track of the order in which we read its words?',
    ['Scale invariance', proven],
  ],
  'geometric-extraction-gauge-capital': [
    'How much of a transformation can we reconstruct from the answers a model gives us?',
    ['Geometric identities', proven],
  ],
  'cross-company-stage-s3-transplant': [
    'When models disagree, can a shared geometric rule bring useful information across?',
    ['Cancellation bounds', proven],
  ],
  'knife-edge': [
    'Can compressing a memory change a rare decision without leaving a warning in the compressed copy?',
    ['Universal alarm', 'FALSIFIED / RETIRED'],
  ],
  'geometry-of-consciousness': [
    'How could a small disturbance help us tell where one system ends and another begins?',
    ['Conscious experience', 'HYPOTHESIS'],
  ],
  'coherence-lattice-physics-cosmology': [
    'Which attempts to build a physical world from a lattice have survived their tests? Which have we retired?',
    ['Physical interpretation', exploratory], ['Retired models', 'FALSIFIED / RETIRED'],
  ],
  'living-5d-gauge-flavor-slabs': [
    'What changes when the links in a simulated five-dimensional lattice can adjust their own strength?',
    ['Physics model', exploratory],
  ],
  'zero-nn-neural-language-manifold': [
    'Which patterns in brain recordings line up with speech or text, and where does the comparison break down?',
    ['Signal comparisons', exploratory],
  ],
  'pure-physics-low-ppl-text-geometry': [
    'How well can a geometric map predict the next piece of a sentence?',
    ['Text prediction', measured],
  ],
  '07b-living-4d-simplicial-gravity': [
    'Can a changing network of small geometric cells reproduce features of gravity?',
    ['Gravity model', exploratory],
  ],
  '07c-living-vacuum-cosmology-axion-leptogenesis': [
    'How would a model with a changing vacuum fare across the history of the universe?',
    ['Cosmological model', exploratory],
  ],
  '07d-living-gauge-unification-closure': [
    'How far can one lattice model connect the strengths of forces at different scales?',
    ['Unification model', exploratory],
  ],
};

export function archiveNote(paper) {
  const [question, ...highlights] = cards[paper.slug] ?? [paper.plain_hook || paper.title];
  // Only an approved registry entry supplies a formal publication status.
  const kind = paper.status ?? (paper.number?.startsWith('Preprint') ? 'Preprint'
    : paper.number === 'Falsification Report' ? 'Falsification report'
    : paper.slug === 'coherence-lattice-physics-cosmology' ? 'Technical archive'
    : 'Manuscript');
  const evidence = highlights.length && !paper.status
    ? highlights.map(([scope, tier]) => ({ scope, tier }))
    : (paper.evidence_tiers ?? []).map(tier => ({ scope: 'Evidence in the paper', tier }));
  if (!evidence.length) throw Error('Missing evidence for archive entry ' + paper.slug);
  return { kind, publication_status: paper.status ?? null, question, evidence };
}
