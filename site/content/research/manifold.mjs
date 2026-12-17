// The essay and its guide carry the released measurements. The other entries
// describe dated research notes. They don't add manuscripts to the catalogue.
// Use repository-relative locators for branch work that readers may not have.
export const edition = '2026-12-16';
const exploratory = 'PRELIMINARY / EXPLORATORY';
const main = '83290fa411e04d68718b0fe356bcb8fb2cb9da1f';
const reading = 'dd1b7f8a109d6c8d86fa09a09340c6fc2841dde7';
const notebook = (revision, path, label) => ({ revision, path, label, access: 'research checkout' });

// One matched pair in R-U10. These are the observed turns, in row order.
// Vary the permitted measurement error while keeping both histories fixed.
const turns = [0.0009070935476419062, -0.0009070935476419062];
const bounds = [
  ['Exact', 0, 'The two clean readings have opposite signs.'],
  ['Fine', 0.0001, 'Even with a small error, one turn is always positive and one is always negative.'],
  ['Coarse', 0.001, 'Both ranges now include zero. Each instrument could honestly report no turn.'],
];
const finite = '715753b1ce78e3b31b13240bbcaab1dda94da3e0';
const theory = 'PROVEN (Lean 4)';

export function investigations(paper, shuffle) {
  const spectral = key => shuffle.arms[key].spectral['768'].gpt2_wte;
  const compare = paper.steering.first_comparison;
  const percent = n => Number((100 * n).toFixed(2)) + '%';
  return [
    {
      id: 'language', title: 'Language', tier: paper.geometry.tier,
      question: 'What disappears when the words stay?',
      lead: 'Keep every word in a library and pour them all onto the floor. You still know how often “moon” appears. You have lost the company it keeps.',
      result: 'We built a map from the neighbours of words in English. We lined it up with GPT-2 using known pairs, then looked for the remaining words. The nearest point was usually the right one. When we shuffled the entire library, almost all of that ability disappeared.',
      limit: 'In this test, knowing which words appear on the same page still helped after the sentences fell apart. Word counts alone were a poor guide.',
      next: 'Would the neighbourhood around “moon” survive a translation into a language with very different grammar?',
      prompt: 'Change which neighbours survive',
      views: [
        ['intact', 'Keep the text', 'Each word keeps its usual neighbours.'],
        ['within_doc_scramble', 'Shuffle each text', 'The words still share a document. The local order is gone.'],
        ['global_scramble', 'Mix everything', 'Word counts are unchanged. Even the document a word came from can change.'],
      ].map(([key, label, caption]) => {
        const { top1, n_test } = spectral(key);
        const hits = Math.round(n_test * top1 / 100);
        return { label, caption, key, hits, total: n_test,
          value: hits.toLocaleString('en-US') + ' of ' + n_test.toLocaleString('en-US') + ' first choices correct' };
      }),
      method: 'Each light counts one test token. Gold counts correct matches, packed together for counting. Here a spectral method factors a table of word associations into a map with 768 dimensions, using about 50 million tokens. The main oscillator result used 300 million tokens. In both tests we fitted the alignment on other pairs.',
      sources: [{ label: 'Recorded shuffle comparison', url: '/data/platonic-manifold-shuffle.json', key: 'arms[condition].spectral[768].gpt2_wte', access: 'on site' }],
      related: {
        name: 'Why should oscillators and language models agree at all?', tier: paper.mathematics.tier,
        text: 'A term that measures how much a cloud of directions crowds together also appears when we expand a function used in contrastive learning. The equality holds for the second-order approximation to the exponential kernel in spherical InfoNCE. A full learning rule contains other operations.',
        source: { label: 'The identity and its limits', url: paper.links.essay + '#oscillator-math', access: 'on site' },
      },
      links: [['See the oscillator result', paper.links.essay + '#result-title'], ['Explore scaling', paper.links.scaling], ['Learn about rotations', '/manifold/01-platonic-rotation.html']],
      papers: ['the-platonic-manifold', 'platonic-rotation', 'zero-nn-platonic-manifold', 'coherence-capital-gauge-atlas'],
    },
    {
      id: 'transfer', title: 'Transfer', tier: paper.steering.tier,
      question: 'Can a model use someone else’s map?',
      lead: 'Recognising a familiar coastline is one thing. Could you steer by it?',
      result: 'We gave a language model an internal signal for a different subject while it was answering a question. Sometimes its answer followed the new subject. Giving it an unrelated name rarely produced the answer we were looking for.',
      limit: 'The models already knew the facts. The test measures whether a signal can redirect an answer. Teaching a new fact would need a different experiment.',
      next: 'Can a map separate two cities that share a country, even when guessing the country would earn full marks?',
      prompt: 'Change the cue, keep the target',
      views: [
        { label: 'Target name', value: percent(compare.target) + ' target answers', rate: compare.target,
          caption: 'Give the map the name whose answer we want. The original question stays on screen.' },
        { label: 'Unrelated name', value: percent(compare.wrong_name) + ' target answers', rate: compare.wrong_name,
          caption: 'Change only the incoming name. We still score against the same target answer.' },
      ],
      method: 'The line marks the share of successful substitutions on a scale from zero to one hundred percent. We used a 256-dimensional spectral map and fitted an alignment with 900 examples per model. The same 437 pairs recur across five models. A hit requires the target answer and excludes the original one.',
      sources: [{ label: 'Steering comparison', url: '/data/platonic-manifold.json', key: 'steering.first_comparison', access: 'on site' }, { label: 'Recorded interventions', url: paper.evidence.data, access: 'on site' }],
      related: {
        name: 'What counts as a successful swap?', tier: exploratory,
        text: 'If we ask for the country of a city, a signal for a different city in that same country can still earn a hit. In a follow-up comparison, the evidence for moving the individual subject beyond its answer class did not survive correction for multiple tests.',
        source: { label: 'Answer classes and control tests', url: '/data/platonic-manifold.json', key: 'steering.limits', access: 'on site' },
      },
      links: [['Try a substitution', compare.location], ['Study the intervention', '/manifold/03-causal-steering-e1-e5.html']],
      papers: ['geometric-extraction-gauge-capital', 'cross-company-stage-s3-transplant'],
    },
    {
      id: 'molecules', title: 'Molecules', tier: exploratory,
      question: 'Can a molecule tell us its name?',
      lead: 'Take two almost identical molecules. Where one has a fluorine atom, the other has chlorine. Can a map built from their structures tell us which description goes with which?',
      result: 'When we showed the program examples of this exact kind of change, it could spot the swap almost every time. When we gave it structures paired with ordinary English descriptions, it did no better than guessing. Systematic chemical names helped, but so did clues in the spelling.',
      limit: 'There’s a shortcut here. The heavier molecule always contains the heavier of the two possible elements. Even a perfect score would leave us wondering what the map had picked up.',
      next: 'What if the same atom moves to a different position, so the mass and the list of elements stay the same?',
      prompt: 'Choose the clues we give the map',
      views: [
        { label: 'English', value: '47.16% paired correctly', caption: 'Examples connect structures to English descriptions. The two answers use the same words. Only the element described as present changes.' },
        { label: 'Chemical names', value: '74.34% paired correctly', caption: 'These examples use systematic names and a different set of reference molecules. How much work is the spelling doing?' },
        { label: 'Swap spellings', value: '15.28% paired correctly', caption: 'Keep the reference structures. Swap the two fragments of the chemical names before aligning the maps again. The answer often flips. This was a follow-up check.' },
        { label: 'Labelled swaps', value: '722 of 723 pairs correct', caption: 'We show a separate program labelled examples of each substitution. It can use the structural difference directly, without language.' },
      ],
      method: 'The sketch illustrates one swap. Scores cover 723 unseen pairs with changes between fluorine, chlorine and bromine. We used each answer once per pair, supplied the word roles and averaged the language results over two draws. Guessing gives 50% on average. The primary English test failed. The English and systematic references used different sets of molecules. The spelling test kept the systematic set fixed and changed its names separately for each swap. Fixed connections scored 721 of 723 on the labelled control.',
      sources: [notebook(main, 'experiments/molecular_2d_minimal_pairs/README.md', 'One-atom substitutions · M2D-L7'),
        notebook(main, 'results/molecular_2d_minimal_pairs/analysis/decision.json', 'Pair assignment and direct control'),
        notebook(main, 'results/molecular_2d_minimal_pairs/wording.json', 'Post hoc spelling check')],
      related: {
        name: 'Does the resemblance reach the physical world?', tier: exploratory,
        text: 'Molecules close together on a structural map tended to have similar measured costs of moving from gas into water. A rule fitted to descriptions struggled to tell which of two close cases had the higher value. Distance alone gives no direction.',
        source: notebook(main, 'experiments/molecular_2d_hydration_external/README.md', 'Measured hydration · I5P'),
      },
      links: [['Follow the chemistry lesson', '/manifold/05-molecular-electron-density-r3d.html']],
      papers: ['3d-molecular-resonance'],
    },
    {
      id: 'motion', title: '3D shape', tier: exploratory,
      question: 'How hard is it to bend a molecule?',
      lead: 'A drawing on paper tells you which atoms touch. Move the same atoms a little closer together. How much does that change the effort it takes to bend them?',
      result: 'We tried to predict the resistance to bending in unfamiliar molecules. Giving the map examples with a wider range of bond lengths helped, especially examples of stretched bonds.',
      limit: 'A simpler method that matched examples directly did slightly better overall. The range of examples mattered more here than the choice of solver.',
      next: 'Can the map predict a bend when one bond stretches while its neighbour shortens?',
      prompt: 'Change the reference library',
      views: [
        { label: 'Original', value: '0.024108 error', caption: 'The adaptive map starts with a narrow range of examples.' },
        { label: 'Wider range', value: '0.016899 error', caption: 'Same number of examples, twice the spread of bond lengths. Average error fell, though some predictions got worse.' },
        { label: 'Direct match', value: '0.016094 error', caption: 'Use the wider library and match by similarity alone. This simple comparison has the lowest error here.' },
      ],
      method: 'The sketch exaggerates the range of reference lengths. The values are root mean squared errors in bending curvature, in Hartree per squared bohr. Lower is better. These are comparisons with electronic structure calculations across 16 forecasts on four held-out compositions, using the 6-31+G(d,p) basis.',
      sources: [notebook(main, 'experiments/molecular_3d_reconstructed/SPREAD_RESULTS.md', 'Stretch and compression · M3D-13'), notebook(main, 'experiments/molecular_3d_reconstructed/TENSION_RESULTS.md', 'Where a prediction ran out of examples · M3D-12'),
        notebook(main, 'results/molecular_3d_reconstructed/spread01/summary.json', 'Bending forecasts · primary basis')],
      related: {
        name: 'What changed when the atoms came from our lattice?', tier: exploratory,
        text: 'We tried replacing conventional atomic data with densities calculated in our own physics experiments. For this first set of molecules, switching from bond counts to distances in space changed the resulting pattern far more. The test could not distinguish adaptive atoms from the frozen control.',
        source: notebook(main, 'experiments/molecular_3d_reconstructed/README.md', 'Reconstructed atoms · M3D-01'),
      },
      links: [['Explore bonds and matter', '/physics/'], ['Visit the molecular laboratory', '/genesis/?scene=molecule']],
      papers: ['3d-molecular-resonance'],
    },
    {
      id: 'reading', title: 'Brain signals', tier: exploratory,
      question: 'Do two readers travel the same path?',
      lead: 'The sentence says that the bakery has taken the lead. Does it matter whether the bakery just overtook a pharmacy or a bookshop?',
      result: 'In a study of people reading stories, scalp recordings and text agreed slightly about which passages resembled each other. Simple word cues did better. To ask what a reader carries forward, we designed stories that reach the same sentence by different routes.',
      limit: 'The election task uses synthetic signals. Nobody was recorded reading them. Similarity between recordings and text cannot tell us what someone privately experienced.',
      next: 'If the words on screen are identical, can a blinded test detect which earlier event changed their meaning?',
      prompt: 'Look at the same election update',
      views: [
        { label: 'Now', value: 'The bakery leads both counts', caption: 'A reader who sees only the latest announcement can give both answers correctly.' },
        { label: 'One count earlier', value: 'Different leaders came before', caption: 'Ask who lost the lead. The current sentence alone can no longer settle the question.' },
      ],
      method: 'In the separate EEG study, the similarity comparison across nonadjacent 32-word blocks was positive for 20 of 22 readers. Repeated word fragments encoded with random labels recovered much of the pattern. We still need to separate the effects of repeated words, timing and interpretation.',
      sources: [notebook(reading, 'experiments/eeg_manifold_i/result.json', 'Scalp EEG and stories'), notebook(reading, 'experiments/eeg_ordered_routes/README.md', 'Order controls · synthetic signals')],
      related: {
        name: 'Can a headset tell when to trust a signal?', tier: exploratory,
        text: 'In a separate replay from one volunteer, the system appeared to pick easier moments for recognising a word. We held the recording still and changed only the random draw used for calibration. On average, almost half the decisions about which moments to trust changed.',
        source: notebook(reading, 'experiments/muse_geometry_gate/README.md', 'Headset calibration and stability'),
      },
      links: [['How would we test experience?', '/labs/what-shape-is-a-mind.html']],
      papers: ['zero-nn-neural-language-manifold'],
    },
    {
      id: 'memory', title: 'Living maps', tier: exploratory,
      question: 'Can a map keep learning in the quiet?',
      lead: 'A new sentence can find its place among familiar ones. What happens if we let the connections in the map keep changing after the last sentence ends?',
      result: 'We invented a tiny language and gave each word a fresh, meaningless symbol. In these miniature worlds a map that settled in silence was better at anticipating unfamiliar pairs than the same design tested immediately.',
      limit: 'A simpler control that kept a network of neighbours and switched off two update rules did even better. We have yet to show a benefit from silence alone in everyday prose.',
      next: 'Would the improvement survive a new grammar and the same time budget for every comparison?',
      prompt: 'When should we test the map?',
      views: [
        { label: 'Immediately', value: '3.202 prediction loss', caption: 'Test as soon as the last example ends. A larger loss means a more surprising next symbol.' },
        { label: 'After quiet', value: '2.942 prediction loss', caption: 'Let the map settle for 18 steps with no new symbols and no replay. The held-out pairs become easier to anticipate.' },
        { label: 'Simpler control', value: '2.818 prediction loss', caption: 'Keep the neighbour structure, disable the adaptive and directional bond updates, and allow the same quiet interval.' },
      ],
      method: 'The sketch illustrates the timing. The numbers are mean negative log likelihoods on unseen adjacent pairs in 20 simulated worlds, each with a 19-symbol grammar. Lower is better. The simpler control was a diagnostic. The comparison with immediate testing also gives the quiet arm extra computation.',
      sources: [notebook('c231bd5296d0f05d7b8d29d8610e8b50e62eddb4', 'experiments/sprint7_layer23_blank_slate_v18/receipts/sprint7_v18_confirmatory_receipt.json', 'Living ZeroNN · family C')],
      related: {
        name: 'Can a new sentence join a map without moving the others?', tier: paper.insertion.tier,
        text: 'In a separate experiment, we kept the old sentences fixed and let new ones find positions among them. The settling step averaged less than a millisecond per new sentence in a batch. Building the original map took separate work.',
        source: { label: 'Timing and anchor check', url: paper.insertion.data, key: 'regime_a_inductive_cc', access: 'on site' },
      },
      links: [['Add a sentence to a map', paper.links.essay + '#live'], ['Study memory', '/mind/']],
      papers: ['living-platonic-dynamics', 'pure-physics-low-ppl-text-geometry'],
    },
    {
      id: 'clocks', title: 'Hidden time', tier: exploratory,
      question: 'If the hands return to twelve, what remembers the turn?',
      lead: 'We made two copies of a network of clocks. We turned a group one way in the first copy and the other way in the second. Then we reset the hands. Every clock looked the same.',
      result: 'Their connections had changed. A gentle tap made one group turn a little to the right and the other to the left. After a long wait the turns grew so small that both could fit inside the error of a single reading.',
      limit: 'The marks show one recorded pair. Across the full test of single early visits, the clean readings gave close estimates. Our rule failed the planned accuracy test once we allowed for instrument error.',
      next: 'Could a second, different tap recover a distinction the first one missed?',
      prompt: 'How precise is your instrument?',
      views: bounds.map(([label, error, caption]) => ({
        label, error, turns, caption,
        value: Math.abs(turns[0] - turns[1]) <= 2 * error
          ? 'One reading fits both histories' : 'The readings stay apart',
      })),
      method: 'Each dot marks a turn in a simulation of 16 clocks linked by a rule of arithmetic. A bar spans every reading allowed by the instrument. The two turns measure about +0.000907 and −0.000907. The second measurement, the pull back, was identical. Fine allows an error of ±0.0001 and coarse allows ±0.001. Across all 28 early visits we asked for a timing estimate within 10% for every allowed error. Our rule guaranteed 24 at fine precision and none at coarse precision.',
      sources: [notebook(main, 'experiments/geometry_of_number/offset_probe/README.md', 'Riemann · outside probe · R-U10'),
        { ...notebook(main, 'results/geometry_of_number/offset_probe/run/report.json', 'Pair of opposite visits'), key: 'rows.live[112:114]' }],
      related: {
        name: 'What can no instrument recover?', tier: theory,
        text: 'If two histories can give exactly the same report, a reader given only that report must give the same estimate. For at least one history its error is at least half the gap between the two true values. This bound applies even to a reader that knows all the possible histories.',
        source: notebook(finite, 'experiments/geometry_of_number/offset_bound/OffsetBound.lean', 'Observation bound · half_gap'),
      },
      links: [['Send a pulse through the lattice', '/research/'], ['Study oscillators', paper.links.phase_lesson]],
      papers: [],
    },
    {
      id: 'number', title: 'Number', tier: theory,
      question: 'Which question would reveal the rule?',
      lead: 'Erase the numbers from a multiplication table. Leave a letter on each row. A blank might mean that a product lies outside the table. How many questions will it take to tell which table you have?',
      result: 'In a small world with precise rules, you can identify every table by asking for three squares. Even if you change your second question after hearing the first reply, two questions cannot guarantee success.',
      limit: 'This proof assumes 13 possible tables, known ingredients and exact replies, including a reliable report of absence. It says nothing about where the primes occur.',
      next: 'Can we identify the rules when the labels give us no hints about their ingredients?',
      prompt: 'Ask about one square at a time',
      method: 'The puzzle follows the table in which each of four ingredients can occur only once. The alternatives pair two ingredients with two others. Squaring a lower one returns its partner. The remaining squares are absent. Count the alternative tables that survive each reply. The proof covers any choice of two products.',
      sources: [notebook(finite, 'experiments/geometry_of_number/minimum_proof/Minimum.lean', 'Euler · finite table theorem')],
      related: {
        name: 'When does a missing product count?', tier: exploratory,
        text: 'We also enumerated all the tables and tried every pair of questions. Being told that a square falls outside the table is useful information. An observer who simply missed a measurement would face a different problem.',
        source: notebook(main, 'experiments/geometry_of_number/primes/depth/README.md', 'Euler · exhaustive search · R-P6'),
      },
      links: [['Explore how a proof works', '/lean/'], ['Send a pulse through the lattice', '/research/']],
      papers: [],
    },
  ];
}
