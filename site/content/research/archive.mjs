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
    'What can a small disturbance reveal about a mind that a still picture misses?',
    ['Conscious experience', 'HYPOTHESIS'], ['Passive test', 'FALSIFIED / RETIRED'],
    ['Simulated responses', exploratory],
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

// Each clarification accompanies one exact historical text. A revision
// needs a new reading. No archival wording carries over to submissions.
export const mindV4 = 'ef0c3039bac1667933b15e5d49a415712e735f116121cca04ba361d37b1a7848';
const sourceNotes = new Map([
  // zero-nn-platonic-manifold
  ['9d7c51c68040b1d919b975dccd01084d97cb4bce61da0143fb3a91cf0c0a22ec',
    'The paper compares a map built from text by oscillator dynamics with maps from existing language models. The algebraic match is for a particular term in the objective. It leaves open how closely the final maps agree.'],
  // 3d-molecular-resonance
  ['7eb8db11f75f603d39644b4e3fc1e5fe6ffbf2f55d1fb7e29bb3fc158243a695',
    'In the title, Schur fusion means multiplying two sets of scores entry by entry, with no fitted weight. Other steps use chosen settings, and one exploratory comparison fits weights.'],
  // living-platonic-dynamics
  ['6f15d3f02b5f5eab3d47b21d03d7d658ef603e614d9ec8cc97252e4d9716b275',
    'The first batch of observations gives the map its reference points. The proof concerns how to update a matrix. Whether an old point remains easy to find has to be measured separately.'],
  // coherence-capital-gauge-atlas
  ['794bf3a77be21b6a8af087ba3ac3feb080ab4eb8bec7b2fd53dce72313e76fdf',
    'Watch which examples helped set the reference frame and which were kept for the test. The mathematical result about changing scale cannot tell us how well a system will predict the next word.'],
  // geometric-extraction-gauge-capital
  ['6094f6339777a4ac5a49e5fccc1f19085d13baca4b64a588f8d6464da7c85334',
    'An existing language model supplied examples for the geometric construction. Check which information came from those examples before interpreting the tests on unfamiliar phrases.'],
  // cross-company-stage-s3-transplant
  ['d36daef2676e8ce420c2174ec1bab7e83a4657ab19514ae431cc0304d36e0908',
    'The authors use existing language models as donors. Whether their mistakes cancel depends on how often the donors make the same mistake. The proof gives conditions for cancellation.'],
  // knife-edge
  ['7066ea8410f95c8ec2754bc4109218ae8286c629581c334ce24f217d0f28c8eb',
    'The alarm has access to the compressed memory. Look for the two cases that look the same to that alarm and still lead to different decisions.'],
  // geometry-of-consciousness
  [mindV4,
    'The preprint asks what we can learn from the shape of activity in brain recordings and language models. The later protocol studies responses to interventions. Its calibration used simulations. Neither approach establishes what a system experiences.'],
  // zero-nn-neural-language-manifold
  ['f873831c6bbb7e0ae33481da181911cd74fc9065d069cd2e19546606f9cbc74c',
    'Some observations set the reference values for later comparisons. Check what the listener heard and when, then ask what the recording tells us beyond the stimulus.'],
  // pure-physics-low-ppl-text-geometry
  ['eae6140e42416dfc78881c874e6da5eb66c067f94051b163155ed92baa51575e',
    'The comparisons include existing language models. The authors build their own map from text and test how much probability it gives the next word.'],
]);

export function sourceNote(sha256) {
  return sourceNotes.get(sha256);
}
