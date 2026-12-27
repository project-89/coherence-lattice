import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const guidePath = '/data/platonic-manifold.json';
export const programme = '/research/platonic-manifold/';
export const programmeGuide = '/data/platonic-manifold-research.json';
const receiptPath = '/data/platonic-manifold-steering.json';
const slug = 'the-platonic-manifold';
// The receipt and the release it came from stay paired even on shallow builds.
const revision = '3b47d7660ab53ae518f5d77b8ca8f07566ec881c';
const source = `https://github.com/project-89/platonic-manifolds/blob/${revision}`;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function emitFlagshipGuide(distDir, papers) {
  const paper = papers.find(p => p.slug === slug);
  if (!paper) throw Error('Missing Platonic Manifold paper in the public catalogue');
  const bytes = fs.readFileSync(path.join(distDir, receiptPath));
  const sha256 = digest(bytes);
  if (sha256 !== 'd98b95690115ecf950aea65cf7fa659b352db4c15275544969b0b7b260997cf3') {
    throw Error('Check the steering receipt against its cited source before publishing');
  }
  const { meta, pooled } = JSON.parse(bytes);
  const companions = {
    study: '/data/platonic-manifold-files/FINDINGS_E6_v4.md',
    exporter: '/data/platonic-manifold-files/export_platonic_manifold_essay_data.py.txt',
    notebook: '/data/platonic-manifold-files/cpu-notebook.zip',
    source_license: '/data/platonic-manifold-files/LICENSE.txt',
  };
  function recorded(name, expected, original) {
    const data = '/data/platonic-manifold-' + name + '.json';
    const file = fs.readFileSync(path.join(distDir, data));
    if (digest(file) !== expected) throw Error('Check the ' + name + ' data against the pinned paper');
    return [{data, sha256: expected, original: source + '/results/' + original}, JSON.parse(file)];
  }
  const [oscillators, scaling] = recorded('oscillators',
    '7bd8c853719046c9287e6dccd828f48244a2d031d271de51f5ace5a994c7f30f',
    'results_zero_nn_scaling_laws_300m.json');
  const [insertion, timing] = recorded('insertion',
    '555def0de3e7813e67160c3993e64055ec33a63697656397ce4c2de93c9b4e32',
    'results_zero_nn_platonic_rotation_7embedders.json');
  const solution = scaling.by_scale['300M'].cc_dirjw_zero_svd['512'];
  const shuffle = '/data/platonic-manifold-shuffle.json';
  const shuffleHash = digest(fs.readFileSync(path.join(distDir, shuffle)));
  if (shuffleHash !== 'd2c64a76d1406d7d1abe04b1e42efbb5e2c8b4d44cef9f138b7ea91f84847a0c') {
    throw Error('Check the word shuffle data against its cited source before publishing');
  }
  const arms = [
    ['cc_300M_D256_red', 'Oscillator map with redacted profile'],
    ['spec_300M_D768_unred', 'Unredacted Wikipedia profile'],
    ['spec_300M_D768_red', 'Redacted Wikipedia profile'],
    ['ORACLE_donor_hidden', 'Same model’s own state for the donor'],
    ['ORACLE_object_centroid', 'Reference using the answer class'],
    ['CTRL_SubjOnly_300M_D256', 'Name only, at a different width'],
    ['spec_300M_D256_red', 'Redacted profile at that same narrower width'],
  ].map(([key, label]) => ({
    key, label, projection_dimension: pooled[key].d_proj, hit_rate: pooled[key].mean_acc,
  }));
  const guide = {
    schema_version: 1,
    title: paper.title,
    version: paper.version,
    question: 'How much of the geometry a language model learns can coupled oscillators recover from English?',
    start: [
      'Ask whether the reader wants to play, check the evidence or contribute. Resolve paths beginning with / against this site.',
      'Try the star and moon sentence, then switch on the tide sentence too. Follow the height of each hand into its sine wave. Play the same clocks with and without a reward for diversity. Optional audio shifts the common rotation to 220 Hz while preserving phase differences. An alternate mode maps angular gaps to pitch. These are teaching examples.',
      'For the measurements, explore scaling. Hold the map at 256 dimensions while increasing text. Then hold text at 300 million tokens while increasing dimensions. Compare first choices within each task.',
      'Check the oscillator arm of Table 5 against geometry.data. Distinguish map construction from fitting the alignment. Then examine the kernel identity, the insertion benchmark and, optionally, Table 7. Link each result to a table or data key. Report anything you could not inspect.',
      'For collaboration, propose one test with a control and an outcome that would count against the claim. Leave publication and contact to the reader.',
    ],
    links: {
      essay: paper.interactive_exhibit.href,
      word_clocks: paper.interactive_exhibit.href + '#why-oscillators',
      diversity: paper.interactive_exhibit.href + '#oscillator-math',
      scaling: paper.interactive_exhibit.href + '#scaling',
      phase_lesson: '/curriculum/sections/00-phase-and-sound.html#fig-lock',
      sphere_lesson: '/curriculum/lohe-hypersphere/sections/01-sphere-dynamics.html#fig-ladder',
      paper: `/papers/${slug}/`,
      pdf: paper.pdf_url,
      verification_prompt: '/agents/#verify-flagship',
      introduction: '/study/?interest=language&level=new&length=short',
      curriculum: '/data/curriculum.json',
      catalogue: '/data/papers_catalog.json',
      proof_sources: '/data/lean_sources.json',
      research: '/research/',
      research_programme: programme,
      research_guide: programmeGuide,
      contribute: '/contribute/#open-problems-heading',
      author_guide: '/PAPER_PUBLISHING_PROTOCOL.md',
      ...companions,
    },
    geometry: {
      ...oscillators, tier: 'PRELIMINARY / EXPLORATORY',
      provenance: 'The paper labels Section 6 an exploratory follow-up. Archived results and independent numerical checks allow verification of the reported values. The scaling study was not preregistered.',
      study_record: source + '/audits/FINDINGS_SCALING_AND_CONFOUND_AUDIT_2026-12-10.md',
      source: 'PDF p. 23, Table 5. by_scale["300M"].cc_dirjw_zero_svd["512"]',
      experiment: source + '/experiments/exp_zero_nn_scaling_laws.py',
      task: 'Coherence Capital on word associations, p=0.5. Build the map before comparison to neural vectors. Use the GPT-2 vocabulary. Fit a separate orthogonal alignment after preprocessing for each target.',
      units: 'top1 and top10 are percentages of correct matches by rank. Tokens were withheld from the alignment fit, not from the text.',
      gpt2_wte: { ...solution.gpt2_wte, alignment_pairs: 8000, candidates: 2000 },
      openai_3_large: { ...solution.openai_3_large, alignment_pairs: 1400, candidates: 600 },
      scaling: {
        key: 'by_scale[text].cc_dirjw_zero_svd[width][target].top1',
        targets: ['gpt2_wte','openai_3_large'],
        text_at_256: scaling.meta.scale_labels,
        widths_at_300M: Object.keys(scaling.by_scale['300M'].cc_dirjw_zero_svd).map(Number),
        interpretation: 'Each map was aligned afresh in up to 256 dimensions. The curves report observed retrieval rates. No points from the separate spectral sweep or extrapolations are included.'
      },
      internal_states: {
        alignment_pairs: scaling.meta.n_e6_train, candidates: scaling.meta.n_e6_test,
        profiles: solution.llm5_unred_mean, redacted_profiles: solution.llm5_redacted_mean,
        units: 'Mean percentages across five language models, one layer each.'
      },
      map_solve_seconds: solution.solve_s,
      limit: 'This establishes shared, recoverable structure on tested language tasks. Whole-model reconstruction, a unique geometry and an origin outside language remain open.'
    },
    mathematics: {
      tier: 'ALGEBRAIC IDENTITY', pages: [10,14],
      statement: 'The average second-order Taylor polynomial of the exponential kernel in spherical InfoNCE equals a constant plus a mean term and a term proportional to the average squared cosine. Coherence Capital uses the reciprocal of that last geometric quantity as its participation ratio. The full logarithmic loss is outside this identity.',
      lean: 'Foundation.Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic',
    },
    insertion: {
      ...insertion, tier: 'PRELIMINARY / EXPLORATORY', source: 'PDF p. 17, regime_a_inductive_cc',
      experiment: source + '/experiments/zero_nn_platonic_rotation_7embedders.py',
      batch_mean_ms: timing.regime_a_inductive_cc.settle_ms_per_sentence,
      anchor_drift: timing.regime_a_inductive_cc.anchor_drift,
      conditions: 'Separate 128-dimensional map, 1,400 fixed anchors and 600 new sentences. Time for the settling step averaged over a batch. Single-request latency and total construction cost are different quantities.'
    },
    steering: {
      tier: 'PRELIMINARY / EXPLORATORY',
      source: 'Table 7, steering with a map built from 300 million tokens of English',
      task: 'Each model could already recall the facts. Researchers replaced an internal state at the subject position during a prompt. A hit required the other subject’s answer and excluded the original answer.',
      pairs_per_model: meta.n_fresh_pairs,
      models: meta.recipients,
      interventions_per_arm: meta.recipients.length * meta.n_fresh_pairs,
      units: 'hit_rate is a fraction. Multiply pooled[key].mean_acc by 100 for the reported percentage. The same pairs recur across models.',
      arms,
      first_comparison: {
        key: 'CTRL_SubjOnly_300M_D256', target: pooled.CTRL_SubjOnly_300M_D256.mean_acc,
        wrong_name: pooled.CTRL_SubjOnly_300M_D256.mean_null_b,
        control: 'Replace the target cue with a different subject while keeping the answer used for scoring fixed.',
        location: '/labs/the-platonic-manifold/#steering',
        context: 'The 256-dimensional name-only map is spectral. The alignment used 900 paired examples per model. The 768-dimensional profile arms have no corresponding wrong-subject test.'
      },
      limits: [
        'The alignment used paired examples. The experiment tested steering of known answers. Learning a new fact would require a different test.',
        'The same-model donor is a reference. An answer-class reference scored higher. The test for steering to a particular entity over a different entity with the same answer did not survive correction for 11 comparisons.',
        'The 400-sentence visual replay, the 600-sentence retrieval benchmark and the steering experiment answer different questions. Check Section 6.6 for the effect of how a sentence is summarised.',
      ],
    },
    visuals: [
      { asset: '/press/platonic-manifold/the-manifold.mp4', kind: '400-sentence simulation replay, 128 dimensions. The three-dimensional turn illustrates alignment. The last saved score used 280 calibration pairs and 120 test candidates, with 117 correct among the ten nearest.',
        data: '/labs/the-platonic-manifold/data/manifold_demo_data.json', original: source + '/experiments/export_platonic_manifold_essay_data.py' },
      { asset: '/press/platonic-manifold/the-swap.mp4', kind: 'Illustration followed by pooled name-only results. Kyoto and Venice are illustrative. No individual transcript is claimed.' },
      { asset: '/press/platonic-manifold/growth.png', kind: 'GPT-2 first choices among 2,000 test tokens. Coherence Capital maps at fixed width and at fixed text size, as described in geometry.scaling.', ...oscillators },
      { asset: '/press/platonic-manifold/two-sentences.mp4', kind: 'Separate simulation replay with time interpolation and a fixed camera. Follow sentences 0 and 36 in a 3D projection.',
        data: '/labs/the-platonic-manifold/data/manifold_demo_data.json', original: source + '/experiments/export_platonic_manifold_essay_data.py' },
      { asset: '/press/platonic-manifold/every-word.mp4', kind: 'Word retrieval. The phrase is illustrative. Dots show sorted totals out of 2,000. No per-word trajectories are implied.',
        data: shuffle, sha256: shuffleHash, original: source + '/results/results_corpus_scramble_ablation_50m.json' },
      { asset: '/press/platonic-manifold/scramble.png', kind: 'Separate word retrieval test. First choices out of 2,000 held-out words. See arms[condition].spectral["768"].gpt2_wte.',
        data: shuffle, sha256: shuffleHash, original: source + '/results/results_corpus_scramble_ablation_50m.json' }
    ],
    evidence: {
      data: receiptPath, sha256, revision,
      credit: 'Michael Sharpe, The Platonic Manifold. Unmodified oscillator, insertion, steering and word shuffle summaries, CC BY 4.0. The accompanying visuals are adaptations.',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      original: source + '/results/results_zero_nn_scaling_steering_5llm.json',
      experiment: source + '/experiments/eval_zero_nn_scaling_steering_gpu.py',
      verifier: source + '/papers/the_platonic_manifold/reproduce.py',
      audit: source + '/audits/AUDIT_THE_PLATONIC_MANIFOLD_V1_1_0_REMEDIATION_2026-12-10.md',
      pdf_sha256: digest(fs.readFileSync(path.join(distDir, paper.pdf_url))),
      catalogue_source: paper.github_url,
      checks: [
        'The CPU notebook download includes zero_nn, README, pyproject and the source licence from the cited revision. Unzip and open notebooks/the_platonic_manifold_quickstart.ipynb from that tree. Installing Python dependencies or retrieving GPT-2 may require a connection.',
        'Check both retrieval ranks in the specified oscillator arm of Table 5. Explain what was fitted and what was held out. Use the separate timing data for insertion.',
        'Compare each arm with pooled[key].mean_acc and its per_model values. Check the name-only target against mean_null_b and compare the redacted profile at the same dimension separately.',
        'From the matching platonic-manifolds checkout with dependencies installed, run python3 papers/the_platonic_manifold/reproduce.py with assertions enabled. It checks the saved results and selected calculations. Rerunning the model interventions is a separate experiment.',
        'Use the paper’s lean_decls in the catalogue and the proof source index for formal claims. A proof alone cannot validate a measurement.',
      ],
    },
  };
  fs.writeFileSync(path.join(distDir, guidePath), JSON.stringify(guide, null, 2) + '\n');
  return guide;
}
