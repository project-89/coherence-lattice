// These are short reading prompts and the scope of the evidence a card
// highlights. The manuscript, review and receipt fields stay with the owner.
const exploratory = 'PRELIMINARY / EXPLORATORY';
const proven = 'PROVEN (Lean 4)';
const identity = 'ALGEBRAIC IDENTITY';
const hypothesis = 'HYPOTHESIS';
const cards = {
  'the-platonic-manifold': [
    'What can simulated oscillators reconstruct from the words that appear together in English?',
    ['Scaling and name-only steering', exploratory], ['Sentence insertion (AI-assisted audit; reviewed hash not recorded)', exploratory],
  ],
  'platonic-rotation': [
    'After we align two language models using examples, can we find the same passages in both?',
    ['Passage matching', exploratory], ['Closed-form Procrustes optimality', proven],
  ],
  'zero-nn-platonic-manifold': [
    'Why does a term in a learning rule also appear in the geometry of oscillators?',
    ['Second-order term', identity], ['Lean 4 InfoNCE–Lohe equivalence', proven],
    ['Empirical benchmarks and live 5-LLM steering', exploratory],
  ],
  '3d-molecular-resonance': [
    'What can a cloud of electrons tell us that a drawing of a molecule might miss?',
    ['Molecular comparisons', exploratory], ['Mirror-image distance theorem', proven],
  ],
  'living-platonic-dynamics': [
    'Can a new observation find its place while old landmarks stay put?',
    ['Matrix update rule', proven], ['Frozen-bath and anchor benchmarks (AI-assisted audit; reviewed hash not recorded)', exploratory],
  ],
  'coherence-capital-gauge-atlas': [
    'Can a map keep track of the order in which we read its words?',
    ['Scale invariance', proven], ['Perplexity and gauge benchmarks (AI-assisted audit; reviewed hash not recorded)', exploratory],
  ],
  'geometric-extraction-gauge-capital': [
    'How much of a transformation can we reconstruct from the answers a model gives us?',
    ['Geometric identities', proven], ['Extraction and cross-company benchmarks (AI-assisted audit; reviewed hash not recorded)', exploratory],
  ],
  'cross-company-stage-s3-transplant': [
    'When models disagree, can a shared geometric rule bring useful information across?',
    ['Cancellation bounds', proven], ['Cross-company and transplant benchmarks (AI-assisted audit; reviewed hash not recorded)', exploratory],
    ['Stage S3 pilot (unaudited)', exploratory],
  ],
  'knife-edge': [
    'Can compressing a memory change a rare decision without leaving a warning in the compressed copy?',
    ['Universal alarm (unresolved limited negative)', hypothesis],
  ],
  'geometry-of-consciousness': [
    'What can a small disturbance reveal about a mind that a still picture misses?',
    ['Conscious experience', 'HYPOTHESIS'], ['Passive test (unresolved; not formally fired)', hypothesis],
    ['Simulated responses', exploratory],
  ],
  'coherence-lattice-physics-cosmology': [
    'Which attempts to build a physical world from a lattice have survived their tests? Which have we retired?',
    ['Physical interpretation', exploratory], ['Retired models', 'FALSIFIED / RETIRED'],
  ],
  'living-5d-gauge-flavor-slabs': [
    'What changes when the links in a simulated five-dimensional lattice can adjust their own strength?',
    ['Physics model', exploratory], ['Lean 4 theorem foundations', proven],
  ],
  'zero-nn-neural-language-manifold': [
    'Which patterns in brain recordings line up with speech or text, and where does the comparison break down?',
    ['Signal comparisons', exploratory], ['Lean 4 brain-language theorems', proven],
    ['Empirical brain-language benchmarks (AI-assisted audits; reviewed hash not recorded)', exploratory],
  ],
  'pure-physics-low-ppl-text-geometry': [
    'How well can a geometric map predict the next piece of a sentence?',
    ['Text prediction', exploratory],
  ],
  '07b-living-4d-simplicial-gravity': [
    'Can a changing network of small geometric cells reproduce features of gravity?',
    ['Gravity model', exploratory], ['Lean 4 theorem foundations', proven],
  ],
  '07c-living-vacuum-cosmology-axion-leptogenesis': [
    'How would a model with a changing vacuum fare across the history of the universe?',
    ['Cosmological model', exploratory], ['Lean 4 theorem foundations', proven],
  ],
  '07d-living-gauge-unification-closure': [
    'How far can one lattice model connect the strengths of forces at different scales?',
    ['Unification model', exploratory], ['Lean 4 theorem foundations', proven],
  ],
};

// Public audit records that justify an Audited label for archived papers.
// Paths are relative to the pinned source repository; reviewer kind and
// independence are explicit so automated model reviews are not mistaken for
// independent human peer review.
const promptNote = 'Reviewer prompt/context is not archived in the pinned source repository; the public audit file is the record.';
const auditRevision = 'f9992cb00b1ab94b81915a81be7fa46c788b536b';
const auditRecord = (round, reviewer, verdict, path, metadata = {}) => ({
  round, reviewer, verdict, path,
  kind: 'automated-model-audit',
  independence: 'internal/author-commissioned',
  provenance: [
    `public source audit file: ${path}`,
    'author-commissioned automated model review; NOT independent human peer review',
  ],
  prompt_note: promptNote,
  // Archived audits legitimately lack a recorded hash of the reviewed bytes.
  // Never synthesize one from the current edition; mark it not recorded so
  // these records stay displayable but do not support MEASURED (Audited).
  hash_status: 'not-recorded',
  revision: auditRevision,
  ...metadata,
});
const audits = new Map([
  ['the-platonic-manifold', [
    auditRecord('Adversarial audit (2026-12-09)',
      'Cold-start adversarial referee (AI-assisted public record)',
      'FAIL — 5 blockers, 9 majors; remediation required',
      'audits/ADVERSARIAL_AUDIT_THE_PLATONIC_MANIFOLD_2026-12-09.md', {
        date: '2026-12-09',
        model: 'cold-start adversarial AI referee (model not named in audit file)',
        reviewed_artifact: 'main.pdf (25-page version; current edition is 45 pages)',
        status: 'blocking',
      }),
    auditRecord('Audit & remediation log (2026-12-10)',
      'Multi-model AI review passes (Opus 5.5 / Fable 5.2 / quantitative integrity audit)',
      'v1.1.0 remediation log recorded; findings addressed; final verification checklist PASS (reproduce.py 5/5; build/tests 79/79) — automated record, not independent human re-audit',
      'audits/AUDIT_THE_PLATONIC_MANIFOLD_V1_1_0_REMEDIATION_2026-12-10.md', {
        date: '2026-12-10',
        model: 'Fable 5.2 cross-check + Opus 5.5 / Quantitative Integrity Auditor',
        reviewed_artifact: 'main.pdf v1.1.0 delivered edition and remediation log (reviewed bytes hash not recorded)',
        closure: 'remediated',
      }),
  ]],
  ['zero-nn-platonic-manifold', [
    auditRecord('Paper 1 R1–R4 adversarial audit', 'Claude Fable 5.2 (automated model audit)',
      'Round-3 CONDITIONAL PASS (0 P0 / 2 P1 / 12 P2); Round-4 verification confirmation PASS (0 P0 / 0 P1 / 2 P2)',
      'audits/FABLE_AUDIT_PAPER1_v2_2026-11-29.md', {
        date: '2026-11-29',
        model: 'Claude Fable 5.2',
        reviewed_artifact: 'MANUSCRIPT.md v2.1.0 (reviewed bytes hash not recorded in audit file)',
      }),
    auditRecord('Paper 1 E6 v4 audit (2026-11-27)', 'Claude Opus 5.5 (automated model audit)',
      'CONDITIONAL PASS (0 P0; 7 wording/scope edits required; session had no file access, so hashes, timestamps and code were not checked)',
      'audits/OPUS_ADVERSARIAL_VERIFICATION_E6_v4_2026-11-27.md', {
        date: '2026-11-27',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'E6 v4 pasted JSON/markdown (static-only; no manuscript or PDF bytes hash recorded)',
      }),
    auditRecord('Paper 1 E7 audit (2026-11-27)', 'Claude Opus 5.5 (automated model audit)',
      'CONDITIONAL PASS (0 P0; 11 P1 items to fix before release; E7a, H-E7b.1 and H-E7c.2 not passing)',
      'audits/OPUS_ADVERSARIAL_VERIFICATION_E7_2026-11-27.md', {
        date: '2026-11-27',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'FINDINGS_E7.md and raw E7 JSON (reviewed bytes hash not recorded)',
      }),
  ]],
  ['living-platonic-dynamics', [
    auditRecord('Paper 3 R1–R3 audit', 'Fable 5.2 (automated model audit)',
      'R3 PASS (0 P0 / 0 P1 / 3 P2; R1/R2 in record)',
      'audits/FABLE_AUDIT_PAPER3_v1_2026-11-29.md', {
        date: '2026-11-29',
        model: 'Claude Fable 5.2',
        reviewed_artifact: 'MANUSCRIPT.md v1.0.2 (reviewed bytes hash not recorded in audit file)',
      }),
  ]],
  ['coherence-capital-gauge-atlas', [
    auditRecord('Paper 4 R2 verification audit', 'Claude Opus 5.5 (automated model audit)',
      'R2 PASS (0 P0 / 0 P1; R1 P1s closed)',
      'audits/OPUS_AUDIT_PAPER4_v1_R2_2026-11-30.md', {
        date: '2026-11-30',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'MANUSCRIPT.md v1.0.1 (reviewed bytes hash not recorded in audit file)',
      }),
  ]],
  ['geometric-extraction-gauge-capital', [
    auditRecord('Paper 5 R1→R2 audit', 'Cold Neon Xhigh (automated model audit)',
      'R2 PASS (0 P0 / 0 P1 / 0 P2)',
      'audits/NEON_XHIGH_AUDIT_PAPER5_2026-12-01.md', {
        date: '2026-12-01',
        model: 'Cold Neon Xhigh',
        reviewed_artifact: 'MANUSCRIPT.md v1.0.0 (reviewed bytes hash not recorded in audit file)',
      }),
  ]],
  ['cross-company-stage-s3-transplant', [
    auditRecord('Paper 6 R3 final sign-off audit', 'Claude Opus 5.5 (automated model audit)',
      'R3 PASS (0 P0 / 0 P1 / 0 P2)',
      'audits/OPUS_AUDIT_PAPER6_2026-12-01.md', {
        date: '2026-12-01',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'MANUSCRIPT.md v1.2.0 (reviewed bytes hash not recorded in audit file)',
      }),
  ]],
  ['3d-molecular-resonance', [
    auditRecord('Paper 02 R3D v0 adversarial audit', 'Claude Opus 5.5 (automated model audit)',
      'REVISE-BEFORE-PUBLICATION — P0/P1 findings; revision required',
      'audits/OPUS_ADVERSARIAL_AUDIT_R3D_v0_2026-11-27.md', {
        date: '2026-11-27',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'R3D v0 findings, scripts and result JSONs (static-only; reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v1 follow-up audit', 'Claude Opus 5.5 (automated model audit)',
      'REVISE-BEFORE-PUBLICATION — P0/P1 findings; revision required',
      'audits/OPUS_ADVERSARIAL_AUDIT_R3D_v1_2026-11-27.md', {
        date: '2026-11-27',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'R3D v1 findings, scripts and result JSONs (static-only; reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v1.1 re-audit', 'Claude Opus 5.5 (automated model audit)',
      'MINOR-REVISIONS — P0 fixed; open P1 disclosure, provenance and secondary issues',
      'audits/OPUS_ADVERSARIAL_AUDIT_R3D_v1_1_2026-11-27.md', {
        date: '2026-11-27',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'R3D v1.1 findings and secondary artifacts (static-only; reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v2 adversarial audit', 'Claude Opus 5.5 (automated model audit)',
      'Reject in present form — P0-1 false gate PASS; mandatory fixes blocking',
      'audits/OPUS_ADVERSARIAL_AUDIT_R3D_v2_2026-11-28.md', {
        date: '2026-11-28',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'R3D v2 findings, gates, scripts and dependency modules (static-only; reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v2.1 verification audit', 'Claude Fable 5.2 (automated model audit)',
      'MINOR REVISION — no P0/P1 remaining; P2 editorial harmonizations',
      'audits/FABLE_VERIFICATION_AUDIT_R3D_v2_1_2026-11-28.md', {
        date: '2026-11-28',
        model: 'Claude Fable 5.2',
        reviewed_artifact: 'FINDINGS_R3D_v2.md v2.1.0, gates JSON, Lean verification log and Paper 02 draft v2.0.0 §6 (reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v3 adversarial audit', 'Claude Fable 5.2 (automated model audit)',
      'NEEDS REVISION — P0 = 1 · P1 = 6 · P2 = 14',
      'audits/FABLE_ADVERSARIAL_AUDIT_R3D_v3_2026-11-28.md', {
        date: '2026-11-28',
        model: 'Claude Fable 5.2',
        reviewed_artifact: 'R3D v3 findings, scripts and deposited artifacts (reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 02 R3D v3.1 Round 2 verification audit', 'Claude Fable 5.2 (automated model audit)',
      'NEEDS REVISION (narrow) — P0 = 0 · P1 = 2 · P2 = 7',
      'audits/FABLE_VERIFICATION_AUDIT_R3D_v3_1_2026-11-28.md', {
        date: '2026-11-28',
        model: 'Claude Fable 5.2',
        reviewed_artifact: 'R3D v3.1 post-remediation findings and re-derived artifacts (reviewed bytes hash not recorded)',
      }),
  ]],
  ['zero-nn-neural-language-manifold', [
    auditRecord('Paper 8 R3 adversarial audit', 'Claude Opus 5.5 (automated model audit)',
      'Round-3 PASS WITH MINOR CAVEATS (conditional; no P0; 5 P1 wording/labeling fixes required before external citation)',
      'experiments/zero_nn_eeg_manifold/audits/OPUS55_ADVERSARIAL_AUDIT_ROUND3_2026-12-03.md', {
        date: '2026-12-03',
        model: 'Claude Opus 5.5',
        reviewed_artifact: 'earlier MANUSCRIPT.md draft reviewed 2026-12-03 (static-only; reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 8 R3 independent audit', 'Cold Neon Xhigh (automated model audit)',
      'Round-3 PASS WITH MINOR CAVEATS (all Round-2 P0 closed; 4 P1 issues must be corrected before external/paper citation)',
      'experiments/zero_nn_eeg_manifold/audits/NEON_ADVERSARIAL_AUDIT_ROUND3_2026-12-03.md', {
        date: '2026-12-03',
        model: 'Cold Neon Xhigh',
        reviewed_artifact: 'earlier MANUSCRIPT.md draft reviewed 2026-12-03 (reviewed bytes hash not recorded)',
      }),
    auditRecord('Paper 8 Pilot L2 audit', 'Cold Neon Xhigh (automated model audit)',
      'APPROVE WITH CAVEATS (0 P0 · 6 P1 · 5 P2)',
      'experiments/zero_nn_eeg_manifold/audits/NEON_ADVERSARIAL_AUDIT_PILOT_L2_2026-12-06.md', {
        date: '2026-12-06',
        model: 'Cold Neon Xhigh',
        reviewed_artifact: 'Pilot L2 artifacts and earlier MANUSCRIPT.md draft (reviewed bytes hash not recorded)',
      }),
  ]],
]);

export function archiveAudits(paper) {
  return audits.get(typeof paper === 'string' ? paper : paper?.slug) || [];
}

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
export const mindV4 = 'c1b97fdd26f48fb5b7eba068c9d63f96593759979e52201a04a1b01dba444253';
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
  // knife-edge (archived paper.md plus dated errata; old pre-errata hash)
  ['7066ea8410f95c8ec2754bc4109218ae8286c629581c334ce24f217d0f28c8eb',
    'The alarm has access to the compressed memory. Look for the two cases that look the same to that alarm and still lead to different decisions.'],
  ['4709e980580f9cbf87143124ffa70567e8b73bc56ac3a37cd391e16f2f865468',
    'This archived report is a limited negative from a 26-sample test and is not an established falsification; see the dated errata appended to the document.'],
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
