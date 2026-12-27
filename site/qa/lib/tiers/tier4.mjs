import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { decodePng, pixelDiffRatio } from '../png.mjs';
import { archivedQuote } from '../archived_quote.mjs';
import {
  chronologicalAudits,
  verdictStatus,
  auditHashBoundToCurrent,
  auditHashStatus,
  reviewedAuditHash,
  isHistoricalAudit,
  hasBlockingAudit,
} from '../../../scripts/paper_manifest.mjs';

// ============================================================================
// 1. Two-Stage Standing Principle Framing Linter
// ============================================================================

const STAGE_A_PATTERNS = [
  { id: 'A01', re: /\btraining\s+was\s+its\s+life\b/i },
  { id: 'A02', re: /\binference\s+is\s+its\s+afterlife\b/i },
  { id: 'A03', re: /\bthink\s+of\s+it\s+as\s+training\b/i },
  { id: 'A04', re: /synchronization\s*\(\s*training\s*\)/i },
  { id: 'A05', re: /\bheads\s+learning\s+to\s+cohere\b/i },
  { id: 'A06', re: /\btrained\s+by\s+a\s+dynamics\s+principle\b/i },
  { id: 'A07', re: /\btrained\s+weights\s+are\s+(?:a|the)\s+coupling\s+field\b/i },
  { id: 'A08', re: /\btwo\s+(?:minds|models|systems)\s+trained\s+in\s+isolation\b/i },
  { id: 'A09', re: /\bfor\s+a\s+trained\s+(?:network|model)\b/i },
  { id: 'A10', re: /\btrained\s+(?:networks|models)\s+(?:do\s+not\s+compute|encode\s+meaning)\b/i },
  { id: 'A11', re: /\bgradient\s+descent\s+sculpting\s+the\s+coupling\s+field\b/i },
  { id: 'A12', re: /\b(?:we|this\s+method|our\s+model)\s+train(?:s|ed)?\s+(?:a|the|our)\s+(?:neural\s+network|model|transformer|lattice)\b/i },
  { id: 'A13', re: /\bClaude\s*\(\s*an\s+AI\s+model/i },
  { id: 'A14', re: /\b(?:brain|mind)\s*,?\s*or\s+of\s+an\s+AI\s+model\b/i },
  { id: 'A15', re: /\bnot\s+a\s+verdict\s+on\s+AI\b/i },
  { id: 'A16', re: /\bAI\s+model'?s\s+internal\s+activity\b/i },
];

// Remove historical/economic uses only from the T1 check. Other mechanisms
// mentioned in the same sentence still need their own scientific context.
const T1_SAFE_STRIP_PATTERNS = [
  /\bhistory of artificial intelligence\b/gi,
  /\bmachines of artificial intelligence(?= cost\b)/gi,
];

const T4_SAFE_STRIP_PATTERNS = [
  /\btrain of thought\b/gi,
  /\btrain(?:ing)?\s+(?:set|split|subset|items?|pairs?|anchors?|entities|objects|prompts?|labels?|drugs?|molecules?|cohort|countries?|capitals?|examples?|samples?|data|domain|distribution|corpus|corpora|documents?|passages?|texts?|sequences?|records?)\b/gi,
  /\btrain-?fit\b/gi,
  /\btrain\s+object-centroid\b/gi,
  /\bname-bearing\s+train\b/gi,
  /\bpre-?registered\s+train\b/gi,
  /\b(?:wave|pulse|spike|eigenstate)\s+train\b/gi,
];

const STAGE_B_TRIGGERS = [
  { id: 'T1', re: /\b(?:neural\s+networks?|artificial\s+intelligence|deep\s+learning|machine\s+learning)\b/i, strip: T1_SAFE_STRIP_PATTERNS },
  { id: 'T2', re: /\bAI\s+(?:models?|systems?|agents?|research)\b/i },
  { id: 'T3', re: /\b(?:backpropagation|gradient\s+descent|Hopfield\s+network)\b/i },
  { id: 'T4', re: /\b(?:train|trained|training|retrain|retraining)\b/i, strip: T4_SAFE_STRIP_PATTERNS },
];

const ALLOWLIST_A =
  /(?:no\s+ai|no\s+neural\s+networks?|zero\s+neural\s+networks?|zero-nn|without\s+(?:any\s+)?neural\s+networks?|without\s+(?:re)?training|zero\s+(?:re)?training|not\s+trained|never\s+trained|non-training|rather\s+than\s+(?:training|neural\s+networks?|gradient\s+descent)|instead\s+of\s+(?:training|neural\s+networks?|gradient\s+descent)|replace\s+black-box\s+neural\s+retraining|zero\s+backpropagation|zero\s+gradient\s+descent|expensive[^.]{0,60}approximation\s+of\s+(?:a\s+)?pre-existing|approaching\s+(?:a\s+)?pre-existing|discover(?:ing|s)?\s+pre-existing\s+(?:natural\s+)?geometry|converg(?:e|ing)\s+onto\s+a\s+shared)/i;

const ALLOWLIST_B_SUBSTRATE =
  /(?:pretrained|frozen|external|recipient|open-weights|benchmark)\s+(?:LLMs?|language\s+models?|encoders?|transformers?|models?)/i;

const ALLOWLIST_B_NAMED_MODEL =
  /\b(?:Qwen3|Gemma|Llama|Mistral|Falcon|DeepSeek|Pythia-410M|GPT-2|Gemini|OpenAI|BGE|E5-large|MPNet)\b/i;

const ALLOWLIST_B_PROBE_CONTEXT =
  /(?:recipient|steer(?:ing|ed)?|probe|align(?:ed|ment)?|dK\/dt\s*=\s*0|frozen|contrast|baseline|negative\s+control|400-epoch\s+SGD|BPTT_Ref|scrambled|undertrained|wall-clock)/i;

const ALLOWLIST_C =
  /(?:"Zero-NN"\s+applies\s+to\s+Z|\b(?:uses|used)\s+(?:LLM|recipient)\s+representations\s+of\s+train\s+names\s+as\s+supervision\b|\b(?:400-epoch\s+SGD|BPTT_Ref)\b)/i;

export function normalizeProse(raw) {
  return String(raw || '')
    .replace(/&rsquo;|&#39;|&apos;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&ndash;|&mdash;/g, '-')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function lintFramingText(rawText, sourceLabel = 'text') {
  const text = normalizeProse(rawText);
  const violations = [];
  if (!text) return violations;

  // Stage A — unconditional hard-fail rules
  for (const rule of STAGE_A_PATTERNS) {
    const m = rule.re.exec(text);
    if (m) {
      const start = Math.max(0, m.index - 45);
      const end = Math.min(text.length, m.index + m[0].length + 45);
      violations.push({
        stage: 'A',
        ruleId: rule.id,
        source: sourceLabel,
        match: m[0],
        snippet: text.slice(start, end),
      });
    }
  }

  // Stage B — context-gated rules checked sentence-by-sentence
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  for (const sent of sentences) {
    if (!sent) continue;
    const matchedTriggers = [];
    for (const trig of STAGE_B_TRIGGERS) {
      let target = sent;
      for (const pat of trig.strip || []) target = target.replace(pat, ' ');
      const m = trig.re.exec(target);
      if (m) matchedTriggers.push({ id: trig.id, match: m[0] });
    }
    if (matchedTriggers.length === 0) continue;

    const hasAllowA = ALLOWLIST_A.test(sent);
    const hasAllowB =
      ALLOWLIST_B_SUBSTRATE.test(sent) ||
      (ALLOWLIST_B_NAMED_MODEL.test(sent) && ALLOWLIST_B_PROBE_CONTEXT.test(sent));
    const hasAllowC = ALLOWLIST_C.test(sent);

    if (!hasAllowA && !hasAllowB && !hasAllowC) {
      violations.push({
        stage: 'B',
        ruleId: matchedTriggers.map((t) => t.id).join('+'),
        source: sourceLabel,
        match: matchedTriggers.map((t) => t.match).join(', '),
        snippet: sent.slice(0, 140),
      });
    }
  }

  return violations;
}

export const FRAMING_LINT_UNIT_CASES = {
  mustFail: [
    'Our lattice uses a neural network to study the history of artificial intelligence.',
    'The machines of artificial intelligence cost less when our substrate uses deep learning.',
    'Backpropagation sustains the inner train of thought.',
    'Training changes the train of thought.',
    'In a transformer, that epoch is training: gradient descent sculpting the coupling field.',
    'Training was its life. Inference is its afterlife.',
    'Slider: synchronization (training)',
    'Think of it as training proceeding, heads learning to cohere.',
    'A Hopfield network, made of oscillators, trained by a dynamics principle.',
    'Two minds trained in isolation encode meaning as the same space.',
    'We train a neural network to discover the Platonic manifold.',
    'The activity of a brain, or of an AI model, is confined to a manifold.',
    'Our geometry battery separates the trained model from its scrambled twin.',
    'Gradient descent finds the optimal weights for coherence capital.',
  ],
  mustPass: [
    'A different history of artificial intelligence could begin here.',
    'When the machines of artificial intelligence cost fortunes to build, access matters.',
    'I lost my train of thought.',
    'No AI, No Neural Networks, All Physics/Math/Geometry.',
    'Rather than training neural networks, we solve the convex spherical equilibrium analytically via Nematic Lohe physics.',
    'Gradient descent / contrastive learning is an expensive, high-variance iterative approximation of a pre-existing spherical equilibrium.',
    'Zero neural networks, zero backpropagation, and zero gradient descent are used to construct Z.',
    'Pretrained LLMs converge onto a shared subspace because backpropagation is iteratively approaching a pre-existing equilibrium of the co-occurrence graph.',
    '"Zero-NN" applies to Z construction only; each orthogonal Procrustes map R_m is fit in closed form on 900 train anchor pairs of the frozen recipient LLM.',
    'On 203 name-bearing train prompts (79-pair comparison), purely 2D molecular graphs steer 5 frozen recipient LLMs at 34.68% against a 62.24% zero-LLM kNN-10 baseline.',
    '2nd-order Nematic Lohe correlates at r = 0.776 with 400-epoch SGD InfoNCE Gram matrices without training any neural network.',
    'On Pythia-410M (a frozen dK/dt = 0 substrate), Arm B is underdetermined rather than a saturation claim.',
    'In d411 v3, the exponential eligibility trace decayed to 24.5% by Δ=32 (a secondary, non-significant contrast); the study-defined v4 redesign on fresh seeds 641–660 reported CONFIRMED on all three rungs, while the canonical ledger remains open and Δ=64 is untested.',
    'A living lattice has dK/dt ≠ 0, updating online in < 1 ms with zero retraining.',
    'The neural-network-free R3D v0 engine computes exact Debye electron-density spectra with zero training.',
  ],
};

// ============================================================================
// 1b. Strict Claim & Epistemic Lint (Reject Unqualified "Zero Free Parameters")
// ============================================================================

const ZERO_FREE_PARAM_RE = /\b(?:zero|0|no)\s+free\s+parameters?\b|\bparameter-?free\b/gi;
const ZERO_FREE_PARAM_PREFIX_EXEMPT =
  /\b(?:no\s+longer|not|never|avoid(?:ing)?|reject(?:ing|s|ed)?|retract(?:ing|ed)?|without\s+claiming|do\s+not\s+claim|does\s+not\s+claim|is\s+not|are\s+not|isn't|aren't|rather\s+than|deprecated|superseded)\b/i;
const ZERO_FREE_PARAM_SUFFIX_EXEMPT =
  /^\s*(?:claim(?:s)?\s+(?:is|are)\s+(?:no\s+longer|retracted|false|incorrect)|is\s+no\s+longer\s+true|is\s+false|is\s+retracted)/i;

export function lintEpistemicClaims(rawText, sourceLabel = 'text') {
  const violations = [];
  const candidates = [normalizeProse(rawText)];
  const stripped = normalizeProse(String(rawText || '').replace(/<[^>]+>/g, ' '));
  if (stripped && stripped !== candidates[0]) candidates.push(stripped);

  const seen = new Set();
  for (const text of candidates) {
    if (!text) continue;
    const segments = text.split(/(?<=[.!?])\s+|\n+/);
    for (const seg of segments) {
      if (!seg) continue;
      ZERO_FREE_PARAM_RE.lastIndex = 0;
      let m;
      while ((m = ZERO_FREE_PARAM_RE.exec(seg)) !== null) {
        const prefix = seg.slice(Math.max(0, m.index - 65), m.index);
        const clausePrefix = prefix.replace(/^[\s\S]*[,;:—–()]/, '');
        const suffix = seg.slice(m.index + m[0].length, Math.min(seg.length, m.index + m[0].length + 45));
        if (ZERO_FREE_PARAM_PREFIX_EXEMPT.test(clausePrefix) || ZERO_FREE_PARAM_SUFFIX_EXEMPT.test(suffix)) {
          continue;
        }
        const snippet = seg.slice(Math.max(0, m.index - 40), Math.min(seg.length, m.index + m[0].length + 40));
        const key = `${m[0].toLowerCase()}::${snippet}`;
        if (seen.has(key)) continue;
        seen.add(key);
        violations.push({
          source: sourceLabel,
          match: m[0],
          snippet,
        });
      }
    }
  }
  return violations;
}

export const EPISTEMIC_CLAIM_UNIT_CASES = {
  mustFail: [
    'yields α⁻¹ = 137.032 on a diamond lattice with zero free parameters.',
    'Derived with 0 free parameters from first principles.',
    'This framework has no free parameters.',
    'A parameter-free derivation of the fine-structure constant.',
    'const badge = "137.032 (zero free parameters)";',
    'This is not an approximation; it yields alpha^-1 = 137.032 with zero free parameters.',
  ],
  mustPass: [
    'Alpha is the most contestable part of our program, and zero free parameters is no longer true.',
    'It is no longer zero free parameters because the l = 1 matching scale is a convention.',
    'We do not claim zero free parameters for alpha = 1/137.',
    'This is not zero free parameters and never parameter-free.',
    'R0(2/pi) = 0.30320246 is computed analytically on the diamond lattice.',
  ],
};

function collectSiteTextFiles(rootDir) {
  const SKIP = new Set(['node_modules', '.git', 'qa']);
  const out = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const fp = path.join(d, entry.name);
      if (entry.isDirectory()) {
        walk(fp);
      } else if (entry.isFile() && /\.(?:html?|m?js)$/i.test(entry.name)) {
        // Skip vendored KaTeX bundles
        if (fp.includes(`${path.sep}katex${path.sep}`)) continue;
        out.push({ relPath: '/' + path.relative(rootDir, fp).split(path.sep).join('/'), fullPath: fp });
      }
    }
  };
  walk(rootDir);
  return out;
}

function runEpistemicClaimScan(rootDir, reviewedQuotes) {
  const files = collectSiteTextFiles(rootDir);
  const violations = [];
  for (const f of files) {
    const raw = fs.readFileSync(f.fullPath, 'utf8');
    const quote = reviewedQuotes.get(f.relPath);
    // Verbatim, annotated historical passages are audited separately below.
    // Every other byte, including all new submissions, uses the strict rules.
    const hits = lintEpistemicClaims(quote ? raw.replace(quote,'') : raw, f.relPath);
    violations.push(...hits);
  }
  return { fileCount: files.length, violations };
}

// ============================================================================
// 2. Ground-Truth Numerical & Honest-Disclosure Specifications
// ============================================================================

function normalizeNumericProse(raw) {
  return normalizeProse(raw).replace(/\u2009|\u202f/g, ' ');
}

export const GROUND_TRUTH_METRICS = [
  {
    id: 'M01_R0_BKT',
    scopes: ['/physics/alpha/', '/mind/', '/'],
    patterns: [/0\.3032(?:0246)?/],
    forbidden: [/(?:^|[^0-9])0\.2975?(?:[^0-9]|$)/],
    forbiddenExempt: /erratum|stale|superseded|previously|old\s+draft/i,
    desc: 'R0(2/pi) = 0.30320246 (rejecting 0.2975/0.297 erratum)',
  },
  {
    id: 'M02_ALPHA_BKT',
    scopes: ['/physics/alpha/', '/'],
    patterns: [/137\.032/, /29\s*ppm/i],
    desc: 'Bare BKT living endpoint 137.032 (29 ppm)',
  },
  {
    id: 'M03_ALPHA_LCE',
    scopes: ['/physics/alpha/'],
    patterns: [/137\.035999/, /1\.5\s*ppb/i, /(?:within-scheme|LCE|model)/i],
    desc: 'Within-scheme LCE 137.035999 (1.5 ppb)',
  },
  {
    id: 'M04_ALPHA_STATIC',
    scopes: ['/physics/alpha/'],
    patterns: [/143\.1(?:34)?/],
    desc: 'Static lattice path-integral 143.134',
  },
  {
    id: 'M05_G_FACTOR',
    scopes: ['/physics/alpha/'],
    patterns: [/2\.002319304355/],
    desc: 'QED electron g-factor 2.002319304355',
  },
  {
    id: 'M06_LEAN_NODES',
    // `/physics/` carries the unified node total (3,919) alongside proven/file counts.
    scopes: ['/lean/', '/', '/physics/'],
    // Populated dynamically from lean_foundation.json by currentGroundTruthMetrics().
    patterns: [],
    desc: 'Lean 4 unified node/proven/file counts derived dynamically from lean_foundation.json (0 sorry)',
  },
  {
    id: 'M07_LEAN_AXIOMS',
    scopes: ['/lean/'],
    patterns: [/propext/i, /K_?BKT/i],
    desc: 'Standard Lean 4 axiom basis & explicit assumed K_BKT',
  },
  {
    id: 'M08_NEMATIC_CKA',
    scopes: ['/manifold/', '/'],
    patterns: [/0\.9991/],
    desc: 'Nematic Lohe === Higham NCM (CKA = 0.9991)',
  },
  {
    id: 'M09_INFONCE_PREC',
    scopes: ['/manifold/'],
    patterns: [/2\.22?\s*(?:e-?16|[×x]\s*10\^?\{?-16\}?|×\s*10⁻¹⁶)/i],
    desc: 'InfoNCE 2nd-order identity |err| <= 2.22e-16',
  },
  {
    id: 'M10_CRT_ROTATION',
    scopes: ['/manifold/'],
    patterns: [/99\.3\s*%/, /(?<![0-9.])109(?![0-9.])/],
    desc: 'Platonic Rotation CRT 99.3% (D*=109/134)',
  },
  {
    id: 'M11_E6_V4',
    scopes: ['/manifold/', '/'],
    patterns: [/24\.61\s*%/, /2\.92\s*%/],
    desc: 'E6 v4 Primary Causal Steering 24.61% vs 2.92% Null (b)',
  },
  {
    id: 'M12_CAUSAL_PREFIX',
    scopes: ['/manifold/'],
    patterns: [/(?:0\.0215|0\.60(?:19)?)\s*ms/i, /1,?626(?:\.6)?\s*[×x]/i, /90\.8\s*%/],
    desc: 'Online retraction (0.0215/0.60 ms, 1,626.6x) & Causal Prefix 90.8%',
  },
  {
    id: 'M13_E7C_CHEM',
    scopes: ['/manifold/', '/'],
    patterns: [/34\.68\s*%/, /2\.03\s*%/],
    desc: 'E7c Cross-Modal Chemistry 34.68% vs 2.03%',
  },
  {
    id: 'M14_E7B_BARRIER',
    scopes: ['/manifold/'],
    patterns: [/3\.84\s*%/, /4\.11\s*%/],
    desc: 'E7b Zero-Anchor Barrier 3.84% vs 4.11%',
  },
  {
    id: 'M15_GATE18',
    scopes: ['/lohecore/', '/'],
    patterns: [/198\s*\/\s*200/, /99(?:\.0)?\s*%/],
    desc: 'Gate 18 Cross-Tokenizer 198/200 (99.0%)',
  },
  {
    id: 'M16_M7_M8',
    scopes: ['/lohecore/'],
    patterns: [/0\.39\s*%/, /4\.74\s*[×x]/i],
    desc: 'M7+M8 64K 0.39% history & 4.74x IVF',
  },
  {
    id: 'M17_D410_LATCH',
    scopes: ['/mind/', '/'],
    patterns: [/87\.08\s*%/, /48\.33\s*%/],
    desc: 'Living Mind d410 Working-Context Latch 87.08% vs 48.33%',
  },
];

function leanCountPattern(n) {
  const digits = String(n);
  if (!/^[0-9]+$/.test(digits)) throw new Error(`Invalid Lean count: ${n}`);
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',?');
  return new RegExp(`(?<![0-9,])${formatted}(?![0-9]|[.,][0-9])`);
}

function m06FromMeta(meta) {
  if (!meta || typeof meta !== 'object') return null;
  const nodes = Number(meta.node_count);
  const proven = Number(meta.proven);
  const files = Number(meta.file_count);
  if (![nodes, proven, files].every((n) => Number.isInteger(n) && n > 0)) return null;
  return {
    patterns: [
      leanCountPattern(nodes),
      leanCountPattern(proven),
      leanCountPattern(files),
      /(?:0\s*sorry|sorry[:=\s]+0)/i,
    ],
    desc: `Lean 4 unified registry (${nodes.toLocaleString('en-US')} nodes, ${proven.toLocaleString('en-US')} proven, ${files.toLocaleString('en-US')} files, 0 sorry)`,
  };
}

// Seed M06 from the canonical source registry at module load so direct
// GROUND_TRUTH_METRICS consumers never see an old loose three-digit pattern.
{
  const sourceLeanUrl = new URL('../../../src/data/lean_foundation.json', import.meta.url);
  let sourceMeta = null;
  try {
    if (fs.existsSync(sourceLeanUrl)) {
      sourceMeta = JSON.parse(fs.readFileSync(sourceLeanUrl, 'utf8')).meta || {};
    }
  } catch {
    sourceMeta = null;
  }
  const m06 = m06FromMeta(sourceMeta);
  if (m06) {
    const idx = GROUND_TRUTH_METRICS.findIndex((m) => m.id === 'M06_LEAN_NODES');
    if (idx >= 0) GROUND_TRUTH_METRICS[idx] = { ...GROUND_TRUTH_METRICS[idx], ...m06 };
  }
}

export function currentGroundTruthMetrics(rootDir) {
  const leanCandidates = [
    path.join(rootDir, 'src', 'data', 'lean_foundation.json'),
    path.join(rootDir, '..', 'src', 'data', 'lean_foundation.json'),
    path.join(rootDir, 'data', 'lean_foundation.json'),
  ];
  const leanPath = leanCandidates.find((p) => fs.existsSync(p));
  const withM06 = (m06) => GROUND_TRUTH_METRICS.map((m) => (m.id === 'M06_LEAN_NODES' ? { ...m, ...m06 } : m));
  if (!leanPath) {
    return withM06({
      patterns: [/(?!)/],
      error: `missing lean_foundation.json under ${rootDir}`,
      desc: 'Lean counts unavailable: lean_foundation.json not found',
    });
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(leanPath, 'utf8'));
  } catch (err) {
    return withM06({
      patterns: [/(?!)/],
      error: `failed to parse ${leanPath}: ${err.message}`,
      desc: 'Lean counts unavailable: lean_foundation.json parse error',
    });
  }
  const meta = data && typeof data === 'object' ? data.meta || {} : {};
  const valid = m06FromMeta(meta);
  if (!valid) {
    return withM06({
      patterns: [/(?!)/],
      error: `invalid Lean counts in ${leanPath}: node_count=${meta.node_count}, proven=${meta.proven}, file_count=${meta.file_count}`,
      desc: 'Lean counts unavailable: invalid meta counts',
    });
  }
  return withM06(valid);
}

// Honest-disclosure checks scan substantive prose. Archived quotations are
// already separated by archivedQuote() / .reading-quotation during extraction,
// and navigation or table-of-contents cards (.toc, .pillar-card, .card-grid,
// nav/sidebar) repeat chapter labels without making substantive claims; both
// exemptions are applied in the route extraction below.
export const HONEST_DISCLOSURES = [
  { id: 'D01_d411', scopes: ['/mind/', '/llms.txt', '/llms-full.txt', '/agents.txt', '/.well-known/agent.json', '/data/glossary.json', '/data/search_index.json'], anchorRe: /\bd411\b/i, statusRe: /(?=[\s\S]*(?:study[- ]defined|study[- ]status))(?=[\s\S]*(?:canonical[^.\n]{0,80}(?:open|open-negative-prior)|Δ\s*=?\s*64|delta_?64))(?=[\s\S]*\bCONFIRMED\b)/i },
  { id: 'D02_H7', scope: '/manifold/', anchorRe: /\bH7\b/, statusRe: /(?:retired|killed|0\.4624)/i },
  { id: 'D03_E7a', scope: '/manifold/', anchorRe: /\bE7a\b/, statusRe: /(?:fail|inconclusive|0\.87\s*%|underpowered)/i },
  { id: 'D04_Gate19C', scopes: ['/lohecore/', '/llms.txt', '/llms-full.txt', '/agents.txt', '/data/glossary.json'], anchorRe: /Gate\s*19C/i, statusRe: /(?:fail|3\/11|unsupported|retired|held|on[_ ]hold|pending[_ ]receipts|missed\s+its\s+targets|confounded)/i },
  { id: 'D05_E7c2', scope: '/manifold/', anchorRe: /(?:H-?E7c\.2|classcent|41\.01\s*%)/i, statusRe: /(?:fail|inconclusive|label-informed)/i },
  { id: 'D06_E6_scope', scope: '/manifold/', anchorRe: /\b(?:answer-class|Z_quant)\b/i, statusRe: /(?:Null\s*\(c\)|24\.84\s*%|scope[sd]?|ceiling|shared)/i },
  { id: 'D07_GoC_neg', scope: '/mind/', anchorRe: /(?:GPT-2|C3''|Arm\s*B)/i, statusRe: /(?:negative|failed|struck|saturates|dK\/dt\s*=\s*0)/i },
  { id: 'D08_alpha_l1', scope: '/physics/alpha/', anchorRe: /(?:l\s*=\s*1|matching\s+scale)/i, statusRe: /(?:convention|not\s+derivable|no-go|within-scheme)/i },
  { id: 'D09_XFER', scope: '/lohecore/', anchorRe: /(?:XFER|non-reciprocal|Q\s*[≠!=]\s*K)/i, statusRe: /(?:open|not\s+transfer|0\s+Lean|boundary)/i },
  { id: 'D10_R3D_quarantine', scope: '/manifold/', anchorRe: /R3D\s*v0|legacy.*2025/i, statusRe: /(?:quarantined|6\s*P0|legacy|clean-?room|T[₁1].{0,8}T[₇7]|7\/7\s+gates|pure-?SMILES|numerical\s+checks|specifications|cannot\s+establish)/i },
  { id: 'D11_Lean_boundary', scope: '/lean/', anchorRe: /HARD\s+BOUNDARY/i, statusRe: /(?:explicit\s+premises|empirical\s+measurement|axiom_basis|propext)/i },
  { id: 'D12_GoC_F3', scopes: ['/mind/', '/labs/', '/llms.txt', '/llms-full.txt', '/agents.txt', '/.well-known/agent.json', '/data/glossary.json', '/data/search_index.json'], anchorRe: /F3(?:-passive-static)?\b/i, statusRe: /(?:unresolved|not\s+(?:formally\s+)?fired|hypothesis|not\s+established)/i },
];

// Archive audit closure/history helpers shared with paper_manifest chronology
// and blocking semantics. Explicit closure values are validated rather than
// treated as truthy, and cleared verdicts must bind to the current reading
// source hash when one is published.
const ARCHIVE_CLOSED_VALUE = /^(?:closed|cleared|remediated|resolved|superseded|pass|accepted|approved|addressed|fixed)$/i;

export function auditClosureState(a) {
  if (!a || typeof a !== 'object' || !Object.hasOwn(a, 'closure')) {
    return { present: false, valid: true, closed: false };
  }
  const value = a.closure;
  if (value === true) return { present: true, valid: true, closed: true };
  if (value === false) return { present: true, valid: true, closed: false };
  if (typeof value === 'string' && value.trim()) {
    const closed = ARCHIVE_CLOSED_VALUE.test(value.trim());
    return { present: true, valid: closed, closed };
  }
  return { present: true, valid: false, closed: false };
}

function auditStatusLower(a) {
  return String(a?.status || '').trim().toLowerCase();
}

function auditBlockingClass(a) {
  const status = auditStatusLower(a);
  const verdict = String(a?.verdict || '');
  const vs = verdictStatus(a);
  const hardStatus = a?.blocking === true
    || /^(?:blocking|open|unresolved|on[-_ ]hold|held)$/.test(status);
  const hardVerdict = /\b(?:NO[- ]?GO(?![A-Za-z])|ON\s+HOLD(?![A-Za-z])|HELD(?![A-Za-z-])|REJECT(?:ED)?\b|FAIL(?:ED)?\b|REVISE(?![A-Za-z])|NEEDS?\s+REVISION\b|REVISION\s+REQUIRED\b|BLOCKED\b|REQUEST\s+CHANGES?\b)/i.test(verdict);
  if (hardStatus || hardVerdict) return 'blocking';
  const conditionalText = vs.conditional
    || status === 'conditional'
    || /conditional|with\s+(?:minor\s+)?caveats?|P1[^.]{0,40}(?:required|open|must)|must\s+be\s+corrected|required\s+before/i.test(verdict);
  if (vs.blocking || conditionalText) return 'conditional';
  return vs.conditional ? 'conditional' : 'none';
}

export function archiveAuditIssues(paper) {
  const errs = [];
  const slug = paper?.slug || 'paper';
  const audits = Array.isArray(paper?.archiveAudits) ? paper.archiveAudits : [];
  const readingSha = typeof paper?.reading?.source_sha256 === 'string'
    && /^[a-f0-9]{64}$/i.test(paper.reading.source_sha256)
    ? paper.reading.source_sha256.toLowerCase()
    : null;
  for (const a of audits) {
    const closure = auditClosureState(a);
    if (closure.present && !closure.valid) {
      errs.push(`${slug} archive audit closure ${JSON.stringify(a?.closure)} is not a recognized closed value`);
    }
    if (readingSha && a && !isHistoricalAudit(a) && auditHashStatus(a) !== 'not-recorded') {
      const hash = reviewedAuditHash(a);
      if (typeof hash === 'string' && /^[a-f0-9]{64}$/i.test(hash) && hash.toLowerCase() !== readingSha) {
        errs.push(`${slug} archive audit reviewed hash does not match current reading source_sha256`);
      }
    }
  }

  let openBlocker = false;
  let openConditional = false;
  for (const a of chronologicalAudits(audits)) {
    const status = auditStatusLower(a);
    const closure = auditClosureState(a);
    const vs = verdictStatus(a);
    const blockingClass = auditBlockingClass(a);
    if (blockingClass === 'blocking') {
      openBlocker = true;
      openConditional = false;
      continue;
    }
    if (blockingClass === 'conditional') {
      if (!openBlocker) openConditional = true;
      continue;
    }
    const explicitClosure = closure.present && closure.valid && closure.closed;
    const statusClosure = ARCHIVE_CLOSED_VALUE.test(status)
      && (!readingSha || auditHashBoundToCurrent(a, readingSha));
    const verdictClearance = vs.cleared && !vs.conditional
      && (!readingSha || auditHashBoundToCurrent(a, readingSha));
    if (explicitClosure || statusClosure || verdictClearance) {
      openBlocker = false;
      openConditional = false;
    }
  }
  if (openBlocker) errs.push(`${slug} archive audit history has unresolved blocking audit after chronological ordering`);

  const tiers = Array.isArray(paper?.evidence_tiers) ? paper.evidence_tiers : [];
  const claimsMeasuredAudit = tiers.some((t) => /MEASURED\s*\(Audited\)/i.test(String(t)))
    || /MEASURED\s*\(\s*Audited\s*\)/i.test(String(paper?.status_label || ''))
    || /MEASURED\s*\(\s*Audited\s*\)/i.test(String(paper?.status || ''));
  if (claimsMeasuredAudit) {
    if (!audits.length) {
      errs.push(`${slug} claims MEASURED/Audited but has no archive audit records`);
    } else {
      if (openConditional) {
        errs.push(`${slug} claims MEASURED/Audited but archive audit history remains conditional without closure`);
      }
      if (readingSha && hasBlockingAudit(audits, { manuscriptSha256: readingSha })) {
        errs.push(`${slug} claims MEASURED/Audited but a blocking archive audit is not cleared by a hash-bound audit`);
      }
      const hashBoundSupport = audits.some((a) => {
        const vs = verdictStatus(a);
        if (vs.blocking || !vs.cleared || vs.conditional) return false;
        if (isHistoricalAudit(a) || auditHashStatus(a) === 'not-recorded') return false;
        if (readingSha) return auditHashBoundToCurrent(a, readingSha);
        return Boolean(reviewedAuditHash(a));
      });
      if (!hashBoundSupport) {
        errs.push(`${slug} claims MEASURED/Audited without a cleared archive audit hash-bound to the current reading source`);
      }
    }
  }
  if (paper?.audit_records_support_measured === true && readingSha
      && !audits.some((a) => auditHashBoundToCurrent(a, readingSha))) {
    errs.push(`${slug} audit_records_support_measured=true but no archive audit is hash-bound to the current reading source`);
  }
  return errs;
}

// Stale-claim scan rules. Honest historical-correction wording (for example
// Paper 07's notice that earlier public text described four internal AI panel
// runs as "4 independent PRD/JHEP panels") must not be flagged as a live claim.
export const STALE_CLAIM_RULES = [
  { id: 'bkt-bypass', re: /bypassed by active 4D\/5D/i },
  { id: 'f3-failed', re: /\bpassive test failed\b|\bfailed\s+`?F3-passive-static/i },
  { id: 'stale-bci-count', re: /\b51 BCI\b/ },
  { id: 'raw-peer-reviewer', re: /\bpeer_reviewer\b/ },
  {
    id: 'stale-jhep',
    re: /\b4 independent PRD\/JHEP\b/i,
    exempt(text, index, match) {
      const before = text.slice(Math.max(0, index - 220), index);
      const after = text.slice(index + match.length, Math.min(text.length, index + match.length + 260));
      const priorWording = /(?:earlier|previous(?:ly)?|formerly|old|historic(?:al)?|prior)\s+(?:public\s+)?(?:text|version|wording|label|description|page|abstract|copy)[^.]{0,80}(?:described|said|called|claimed|reported|stated|used|presented)/i.test(before);
      const correction = /\b(?:correction|corrected|retract(?:ed|ion)?|not\s+(?:journal\s+)?peer[- ]review|were\s+(?:four\s+)?internal|internal\s+(?:claude|ai|model)|no\s+panel\s+transcripts)\b/i.test(after.slice(0, 200))
        || /\b(?:correction|corrected|retract(?:ed|ion)?|not\s+(?:journal\s+)?peer[- ]review)\b/i.test(before.slice(-120));
      return priorWording || correction;
    },
  },
];

export function findStaleClaimHits(text, sourceLabel = 'text') {
  const hits = [];
  for (const rule of STALE_CLAIM_RULES) {
    const flags = rule.re.flags.includes('g') ? rule.re.flags : rule.re.flags + 'g';
    const re = new RegExp(rule.re.source, flags);
    for (const m of text.matchAll(re)) {
      if (rule.exempt && rule.exempt(text, m.index, m[0])) continue;
      hits.push(`${sourceLabel}:${rule.id}`);
      break;
    }
  }
  return hits;
}

// ============================================================================
// 3. JSON Data Schema Validators
// ============================================================================

export function validateDataBundles(dataDir, { isSmoke = false } = {}) {
  const results = [];
  const add = (name, passed, detail) => results.push({ name, passed, detail });
  const isObject = (val) => val !== null && typeof val === 'object' && !Array.isArray(val);
  const near = (val, target, tol) => typeof val === 'number' && Number.isFinite(val) && Math.abs(val - target) <= tol;
  const at = (obj, ...keys) => keys.reduce((cur, key) => (cur !== null && typeof cur === 'object' ? cur[key] : undefined), obj);

  const readJson = (filename) => {
    const fp = path.join(dataDir, filename);
    if (!fs.existsSync(fp)) return { error: `Missing file: ${fp}` };
    try {
      return { data: JSON.parse(fs.readFileSync(fp, 'utf8')) };
    } catch (e) {
      return { error: `JSON parse failed: ${e.message}` };
    }
  };

  // 1. lean_foundation.json
  const leanRes = readJson('lean_foundation.json');
  if (leanRes.error) {
    add('schema-lean_foundation.json', false, leanRes.error);
  } else {
    const d = leanRes.data;
    const errs = [];
    if (!d.meta || typeof d.meta !== 'object') errs.push('missing meta');
    if (!Array.isArray(d.modules)) errs.push('missing modules[]');
    if (!Array.isArray(d.edges)) errs.push('missing edges[]');
    if (!Array.isArray(d.keystone_ids)) errs.push('missing keystone_ids[]');
    if (!Array.isArray(d.nodes)) errs.push('missing nodes[]');

    if (d.meta && Array.isArray(d.nodes) && Array.isArray(d.edges)) {
      const ci = d.meta.conditional_imports;
      if (!isObject(ci)) {
        errs.push('missing meta.conditional_imports');
      } else {
        const provenNodes = d.nodes.filter((n) => n.kind === 'proven' && Array.isArray(n.imports));
        const countTag = (re) => provenNodes.filter((n) => n.imports.some((im) => re.test(String(im).trim()))).length;
        const actualConditional = {
          proven_with_imports_metadata: provenNodes.filter((n) => n.imports.length > 0).length,
          proven_imported_tag: countTag(/^IMPORTED\b/i),
          proven_modelling_tags: countTag(/^modelling[- ]/i),
          proven_hypothesis_tag: countTag(/^HYPOTHESIS\b/i),
          proven_scope_tag: countTag(/^SCOPE\b/i),
          proven_model_tag: countTag(/^MODEL\b/i),
          proven_conditional_union: provenNodes.filter(
            (n) => n.imports.some((im) => /^(?:IMPORTED\b|modelling[- ]|HYPOTHESIS\b)/i.test(String(im).trim()))
          ).length,
          proven_any_tag_union: provenNodes.filter(
            (n) => n.imports.some((im) => /^(?:IMPORTED\b|modelling[- ]|HYPOTHESIS\b|SCOPE\b|MODEL\b)/i.test(String(im).trim()))
          ).length,
        };
        for (const [field, expected] of Object.entries(actualConditional)) {
          if (typeof ci[field] !== 'number' || !Number.isFinite(ci[field])) {
            errs.push(`meta.conditional_imports.${field} must be a finite number`);
          } else if (ci[field] !== expected) {
            errs.push(`meta.conditional_imports.${field}=${ci[field]} !== ${expected}`);
          }
        }
      }
      if (!isSmoke) {
        if (d.meta.node_count < 2000) errs.push(`meta.node_count=${d.meta.node_count} < 2000`);
        if (d.meta.proven + d.meta.assumed !== d.meta.node_count) {
          errs.push(`meta.proven(${d.meta.proven}) + meta.assumed(${d.meta.assumed}) !== node_count(${d.meta.node_count})`);
        }
        if (d.meta.assumed !== 1) errs.push(`meta.assumed=${d.meta.assumed} !== 1`);
        if (d.meta.sorry !== 0) errs.push(`meta.sorry=${d.meta.sorry} !== 0`);
        if (d.meta.file_count < 400) errs.push(`meta.file_count=${d.meta.file_count} < 400`);
        if (d.meta.edge_count !== d.edges.length) errs.push(`meta.edge_count=${d.meta.edge_count} !== edges.length=${d.edges.length}`);
        if (d.keystone_ids.length < 20) errs.push(`keystone_ids.length=${d.keystone_ids.length} < 20`);
        const baseNodes = d.nodes.filter((n) => !n.frontier_only);
        if (baseNodes.length !== d.meta.node_count) errs.push(`base nodes.length=${baseNodes.length} !== meta.node_count=${d.meta.node_count}`);
        const actualProven = d.nodes.filter((n) => n.kind === 'proven').length;
        const actualAssumed = d.nodes.filter((n) => n.kind === 'assumed').length;
        const actualSorry = d.nodes.filter((n) => n.sorry).length;
        const combinedTotal = Number.isFinite(d.meta.total_combined_nodes) ? d.meta.total_combined_nodes : d.meta.node_count;
        if (d.nodes.length !== combinedTotal) errs.push(`nodes.length=${d.nodes.length} !== total_combined_nodes=${combinedTotal}`);
        if (d.meta.proven !== actualProven) errs.push(`meta.proven=${d.meta.proven} !== proven nodes=${actualProven}`);
        if (d.meta.assumed !== actualAssumed) errs.push(`meta.assumed=${d.meta.assumed} !== assumed nodes=${actualAssumed}`);
        if (d.meta.sorry !== actualSorry) errs.push(`meta.sorry=${d.meta.sorry} !== sorry nodes=${actualSorry}`);
        if (Number.isFinite(d.meta.total_combined_proven) && d.meta.total_combined_proven !== actualProven) {
          errs.push(`meta.total_combined_proven=${d.meta.total_combined_proven} !== proven nodes=${actualProven}`);
        }
        if (Number.isFinite(d.meta.total_combined_assumed) && d.meta.total_combined_assumed !== actualAssumed) {
          errs.push(`meta.total_combined_assumed=${d.meta.total_combined_assumed} !== assumed nodes=${actualAssumed}`);
        }
        if (d.meta.file_count !== d.modules.length) errs.push(`meta.file_count=${d.meta.file_count} !== modules.length=${d.modules.length}`);
        const uniqueModulePaths = new Set(d.modules.map((m) => m && m.path)).size;
        if (uniqueModulePaths !== d.modules.length) errs.push(`modules[].path unique=${uniqueModulePaths} !== modules.length=${d.modules.length}`);
      } else {
        if (typeof d.meta.node_count !== 'number' || d.nodes.length === 0) errs.push('empty smoke lean nodes');
      }

      const kbkt = d.nodes.find((n) => n.decl === 'Foundation.Rung1.K_BKT');
      if (!kbkt || kbkt.kind !== 'assumed' || kbkt.rung !== 1 || kbkt.sorry !== false) {
        errs.push('spot invariant Foundation.Rung1.K_BKT missing or invalid');
      }
      const dircut = d.nodes.find((n) => n.decl === 'Foundation.Rung0.AnswerBalance.dirCut_spares_orthogonal');
      if (!dircut) {
        errs.push('spot invariant Foundation.Rung0.AnswerBalance.dirCut_spares_orthogonal missing');
      }
      const infonce = d.nodes.find(
        (n) =>
          typeof n.decl === 'string' &&
          /^Foundation\.(?:Rung0\.)?ZeroNNFrontier\.infonce_second_order_eq_mean_plus_nematic$/.test(n.decl)
      );
      if (!infonce || infonce.kind !== 'proven' || infonce.sorry !== false) {
        errs.push('spot invariant infonce_second_order_eq_mean_plus_nematic missing or invalid');
      }
      for (const n of d.nodes) {
        if (
          typeof n.decl !== 'string' ||
          !n.decl ||
          ![0, 1, 2, 3].includes(n.rung) ||
          !['proven', 'assumed'].includes(n.kind) ||
          typeof n.root !== 'string' ||
          !n.root ||
          typeof n.module !== 'string' ||
          !n.module ||
          typeof n.title !== 'string' ||
          !n.title ||
          !Array.isArray(n.axiom_basis) ||
          n.sorry !== false
        ) {
          errs.push(`invalid node shape: ${n.decl}`);
          break;
        }
      }
      if (!isSmoke) {
        const declSet = new Set(d.nodes.map((n) => n.decl));
        const missingKs = d.keystone_ids.filter((id) => !declSet.has(id));
        if (missingKs.length > 0) errs.push(`keystone_ids missing from nodes[]: ${missingKs.join(', ')}`);
      }
      if (!isSmoke || 'organs' in d) {
        if (!Array.isArray(d.organs) || d.organs.length === 0 || !d.organs.every((o) => o && typeof o.id === 'string' && typeof o.state === 'string')) {
          errs.push('invalid organs[]');
        }
      }
      if (!isSmoke || 'claims' in d) {
        if (!Array.isArray(d.claims) || d.claims.length === 0 || !d.claims.every((c) => c && typeof c.id === 'string' && typeof c.status === 'string')) {
          errs.push('invalid claims[]');
        }
      }
      if (Array.isArray(d.organs)) {
        const temporalOrgan = d.organs.find((o) => o?.id === 'TEMPORAL');
        if (temporalOrgan) {
          if (temporalOrgan.state !== 'open-negative-prior') {
            errs.push(`TEMPORAL canonical state=${temporalOrgan.state} !== open-negative-prior`);
          }
          const so = temporalOrgan.study_override;
          if (!isObject(so) || so.status !== 'CONFIRMED' || so.canonical_state !== 'open-negative-prior'
              || so.canonical_rungs !== 'open' || so.delta_64 !== 'untested') {
            errs.push('TEMPORAL study_override must record d411 v4 CONFIRMED while canonical state/rungs stay open and Δ=64 untested');
          }
        }
      }
      if (Array.isArray(d.claims)) {
        const temporalClaim = d.claims.find((c) => c?.id === 'LM-TEMPORAL-CREDIT');
        if (temporalClaim) {
          if (temporalClaim.status !== 'frontier') errs.push(`LM-TEMPORAL-CREDIT canonical status=${temporalClaim.status} !== frontier`);
          if (temporalClaim.study_status !== 'CONFIRMED' || temporalClaim.delta_64 !== 'untested') {
            errs.push('LM-TEMPORAL-CREDIT missing study_status CONFIRMED / delta_64 untested');
          }
        }
      }
    }
    add('schema-lean_foundation.json', errs.length === 0, errs.length === 0 ? `Valid (${d.nodes?.length} nodes)` : errs.join('; '));
  }

  // 2. e1_e7_manifold.json
  const eRes = readJson('e1_e7_manifold.json');
  if (eRes.error) {
    add('schema-e1_e7_manifold.json', false, eRes.error);
  } else {
    const d = eRes.data;
    const errs = [];
    for (const k of ['platonic_rotation', 'rotation_real', 'e1_e5_causal', 'e6_v4', 'e7_frontier', 'r3d_t1_t7']) {
      if (!(k in d)) errs.push(`missing key ${k}`);
    }
    if (isSmoke) {
      const smokeE6 = d.e6_v4;
      if (
        !isObject(smokeE6) ||
        !near(smokeE6.primary_acc, 24.61, 1e-9) ||
        !near(smokeE6.null_b_acc, 2.92, 1e-9) ||
        !near(smokeE6.cka_higham, 0.9991, 1e-12)
      ) {
        errs.push('e6_v4 fixture missing typed 24.61/2.92/0.9991 values');
      }
      const smokeE7 = d.e7_frontier;
      if (!isObject(smokeE7) || !near(smokeE7.e7c, 34.68, 1e-9) || !near(smokeE7.e7b, 3.84, 1e-9)) {
        errs.push('e7_frontier fixture missing typed 34.68/3.84 values');
      }
    } else {
      const e6 = at(d, 'e6_v4', 'E1_primary_vs_same_domain_null_b');
      if (!isObject(e6)) {
        errs.push('missing e6_v4.E1_primary_vs_same_domain_null_b');
      } else {
        if (!near(e6.mean_a, 0.2461, 1e-6)) errs.push(`e6_v4.E1_primary_vs_same_domain_null_b.mean_a=${e6.mean_a}`);
        if (!near(e6.mean_b, 0.0292, 1e-6)) errs.push(`e6_v4.E1_primary_vs_same_domain_null_b.mean_b=${e6.mean_b}`);
        if (!near(e6.diff, 0.2169, 1e-6)) errs.push(`e6_v4.E1_primary_vs_same_domain_null_b.diff=${e6.diff}`);
      }
      const e7c = at(d, 'e7_frontier', 'e7c_summary', 'H_E7c_1');
      if (!isObject(e7c)) {
        errs.push('missing e7_frontier.e7c_summary.H_E7c_1');
      } else {
        if (!near(e7c.mean_a, 0.3468, 1e-6)) errs.push(`e7_frontier.e7c_summary.H_E7c_1.mean_a=${e7c.mean_a}`);
        if (!near(e7c.mean_b, 0.0203, 1e-6)) errs.push(`e7_frontier.e7c_summary.H_E7c_1.mean_b=${e7c.mean_b}`);
        if (!near(e7c.diff, 0.3266, 1e-6)) errs.push(`e7_frontier.e7c_summary.H_E7c_1.diff=${e7c.diff}`);
      }
      const e7b = at(d, 'e7_frontier', 'e7b_summary', 'curves_vs_null_b', 'N0_gw_zero');
      if (!isObject(e7b)) {
        errs.push('missing e7_frontier.e7b_summary.curves_vs_null_b.N0_gw_zero');
      } else {
        if (!near(e7b.mean_a, 0.0384, 1e-6)) errs.push(`e7_frontier.e7b_summary.curves_vs_null_b.N0_gw_zero.mean_a=${e7b.mean_a}`);
        if (!near(e7b.mean_b, 0.0411, 1e-6)) errs.push(`e7_frontier.e7b_summary.curves_vs_null_b.N0_gw_zero.mean_b=${e7b.mean_b}`);
        if (!near(e7b.diff, -0.0027, 1e-6)) errs.push(`e7_frontier.e7b_summary.curves_vs_null_b.N0_gw_zero.diff=${e7b.diff}`);
      }
    }
    if (!d.r3d_t1_t7 || d.r3d_t1_t7.all_passed !== true || !Array.isArray(d.r3d_t1_t7.gates) || d.r3d_t1_t7.gates.length !== 7) {
      errs.push('invalid r3d_t1_t7 (expected all_passed:true and 7 gates)');
    } else if (!isSmoke && !d.r3d_t1_t7.gates.every((g) => isObject(g) && g.passed === true)) {
      errs.push('r3d_t1_t7 gates not all passed:true');
    }
    add('schema-e1_e7_manifold.json', errs.length === 0, errs.length === 0 ? 'Valid' : errs.join('; '));
  }

  // 3. lohecore_compression.json
  const lRes = readJson('lohecore_compression.json');
  if (lRes.error) {
    add('schema-lohecore_compression.json', false, lRes.error);
  } else {
    const d = lRes.data;
    const errs = [];
    for (const k of ['mechanisms', 'gates_16_17', 'gate_18', 'lohecore_gate19', 'spectra_real']) {
      if (!(k in d)) errs.push(`missing key ${k}`);
    }
    const pa = d.gate_18?.part_a_cross_tokenizer;
    if (!pa || pa.n_heldout_id !== 200) {
      errs.push(`gate_18.part_a_cross_tokenizer.n_heldout_id=${pa?.n_heldout_id} !== 200`);
    } else {
      const sweep = pa.test1_heldout_chunk_id_dstar_sweep;
      let has99Plus = false;
      if (sweep && typeof sweep === 'object') {
        for (const layer of Object.values(sweep)) {
          if (!layer || typeof layer !== 'object') continue;
          for (const method of Object.values(layer)) {
            if (!method || typeof method !== 'object') continue;
            for (const entry of Object.values(method)) {
              if (typeof entry?.procrustes?.top1 === 'number' && entry.procrustes.top1 >= 0.99) {
                has99Plus = true;
              }
            }
          }
        }
      }
      if (!has99Plus) errs.push('gate_18.part_a_cross_tokenizer missing procrustes.top1 >= 0.99');
    }

    const lg19 = d.lohecore_gate19;
    if (!lg19 || lg19.spinout_status !== 'ON_HOLD_PENDING_RECEIPTS') {
      errs.push(`lohecore_gate19.spinout_status=${lg19?.spinout_status} !== ON_HOLD_PENDING_RECEIPTS`);
    }
    if (!isSmoke) {
      if (lg19?.receipt_status !== 'NO_PUBLIC_RECEIPTS_IN_CHECKOUT') {
        errs.push(`lohecore_gate19.receipt_status=${lg19?.receipt_status}`);
      }
      const unresolved = Array.isArray(lg19?.unresolved_gates) ? lg19.unresolved_gates.join(',') : '';
      for (const g of ['19F', '20B', '23A', '23B']) {
        if (!unresolved.split(',').includes(g)) errs.push(`lohecore_gate19.unresolved_gates missing ${g}`);
      }
      if (typeof lg19?.unresolved_note !== 'string' || !/no public receipts/i.test(lg19.unresolved_note)) {
        errs.push('lohecore_gate19.unresolved_note missing no-public-receipts disclosure');
      }
      const opusAudit = d.mechanisms?.opus_pass4_gate19c_audited;
      if (opusAudit?.lohecore_spinout_status !== 'ON_HOLD_PENDING_RECEIPTS') {
        errs.push(`mechanisms.opus_pass4_gate19c_audited.lohecore_spinout_status=${opusAudit?.lohecore_spinout_status}`);
      }
      if (opusAudit?.receipt_status !== 'NO_PUBLIC_RECEIPTS_IN_CHECKOUT') {
        errs.push(`mechanisms.opus_pass4_gate19c_audited.receipt_status=${opusAudit?.receipt_status}`);
      }
      if (!Array.isArray(d.gate_18?.notes) || !d.gate_18.notes.some((n) => /Test 2/i.test(String(n)) && /negative/i.test(String(n)))) {
        errs.push('gate_18.notes missing Test-2 negative disclosure');
      }
      const byId = Object.fromEntries((d.mechanisms?.items || []).filter((x) => x && x.id).map((x) => [x.id, x]));
      const m5 = byId.M5?.key_metrics;
      if (!near(m5?.avg_kv_bits, 3.29, 1e-9)) errs.push(`mechanisms.M5.avg_kv_bits=${m5?.avg_kv_bits}`);
      if (!near(m5?.avg_kv_bits_with_norms, 3.47, 1e-9)) errs.push(`mechanisms.M5.avg_kv_bits_with_norms=${m5?.avg_kv_bits_with_norms}`);
      if (m5?.beats_uniform_4bit !== false) errs.push(`mechanisms.M5.beats_uniform_4bit=${m5?.beats_uniform_4bit}`);
      if (byId.M6?.invalid !== true || byId.M6?.status !== 'INVALID') {
        errs.push(`mechanisms.M6 invalid status=${byId.M6?.status}/${byId.M6?.invalid}`);
      }
      if (byId.M7?.key_metrics?.needle_exact_vs_stock_ceiling !== '9/9 vs 9/9 on current v12 build (pre-refactor unfold 6/9 was mislabelled stock; base26b 5/9)') {
        errs.push(`mechanisms.M7.needle_exact_vs_stock_ceiling=${byId.M7?.key_metrics?.needle_exact_vs_stock_ceiling}`);
      }
      const m8 = byId.M8?.key_metrics || {};
      if (!/65% SDEC probe/i.test(String(m8.gemma4_26b_16k_global_k8)) || !/exact_full_kv baseline 90% SDEC/i.test(String(m8.gemma4_26b_16k_global_k8))) {
        errs.push('mechanisms.M8.gemma4_26b_16k_global_k8 missing 65% probe / 90% exact-baseline split');
      }
      if (!/0\.10121/.test(String(m8.llama31_8b_16k_content_ir_box_k8)) || !/not \+0\.0133/.test(String(m8.llama31_8b_16k_content_ir_box_k8))) {
        errs.push('mechanisms.M8.llama31_8b_16k_content_ir_box_k8 missing 0.10121 correction');
      }
      if (!/MISSING\/UNVERIFIED/.test(String(m8.qwen3_30b_a3b_16k_k16_kivi3))) {
        errs.push('mechanisms.M8.qwen3_30b_a3b_16k_k16_kivi3 not marked MISSING/UNVERIFIED');
      }
    }
    const prereg = lg19?.gate19c?.prereg_family;
    if (!Array.isArray(prereg) || !prereg.some((x) => x && x.prereg_pass === false)) {
      errs.push('lohecore_gate19.gate19c.prereg_family missing prereg_pass === false');
    }
    if (Array.isArray(prereg)) {
      const audited = d.mechanisms?.opus_pass4_gate19c_audited;
      const pValues = prereg.map((x) => x?.p_holm).filter((v) => typeof v === 'number');
      if (isObject(audited) && pValues.length) {
        let matchedPValueKeys = 0;
        for (const key of Object.keys(audited)) {
          const m = /(?:^|_)p_holm_0p(\d+)/i.exec(key);
          if (!m) continue;
          matchedPValueKeys++;
          const encoded = Number('0.' + m[1]);
          if (!pValues.some((v) => Math.abs(v - encoded) < 1e-9)) {
            errs.push(`mechanisms.opus_pass4_gate19c_audited.${key} p_holm label does not match gate19c.prereg_family p_holm`);
          }
        }
        if (matchedPValueKeys === 0) {
          errs.push('mechanisms.opus_pass4_gate19c_audited missing p_holm label key (expected e.g. prereg_narrow_passes_m11_p_holm_0p011)');
        }
      }
    }
    const opusVerdict = d.mechanisms?.opus_pass4_gate19c_audited?.overall_verdict;
    if (typeof opusVerdict !== 'string' || !/FAIL/i.test(opusVerdict)) {
      errs.push('mechanisms.opus_pass4_gate19c_audited.overall_verdict missing FAIL');
    }
    if (isSmoke) {
      const sv = d.spectra_real?.singular_values;
      if (!Array.isArray(sv) || sv.length < 5 || !sv.every((n) => typeof n === 'number' && Number.isFinite(n))) {
        errs.push('spectra_real.singular_values fixture missing finite numeric spectrum');
      }
    } else {
      const s = d.spectra_real;
      const requiredSpectra = [
        'gate2_anatomy_summary',
        'gate9_uvir_svd',
        'gemma4_spectral_rope_summary',
        'gpt2_coupling_manifold',
        'gpt2_qk_bilinear_asvd',
        'smollm2_360m_asvd_phase3',
        'smollm2_qk_stack_asvd',
      ];
      if (!isObject(s)) {
        errs.push('spectra_real missing or not an object');
      } else {
        for (const k of requiredSpectra) {
          if (!isObject(s[k])) errs.push(`spectra_real.${k} missing or not an object`);
        }
        const qk = s.gpt2_qk_bilinear_asvd;
        if (isObject(qk)) {
          if (qk.model !== 'gpt2' || qk.method !== 'asvd') errs.push(`spectra_real.gpt2_qk_bilinear_asvd model/method=${qk.model}/${qk.method}`);
          if (!near(qk.baseline_ce, 4.287174671888351, 1e-9)) errs.push(`spectra_real.gpt2_qk_bilinear_asvd.baseline_ce=${qk.baseline_ce}`);
          if (!Array.isArray(qk.results) || qk.results.length !== 9) {
            errs.push(`spectra_real.gpt2_qk_bilinear_asvd.results.length=${qk.results?.length}`);
          } else {
            const r0 = qk.results[0];
            if (!isObject(r0) || r0.rank !== 64 || r0.head_dim_orig !== 64 || !near(r0.spearman_mean, 1, 1e-9)) {
              errs.push(`spectra_real.gpt2_qk_bilinear_asvd.results[0] invalid (rank=${r0?.rank}, head_dim=${r0?.head_dim_orig}, spearman=${r0?.spearman_mean})`);
            }
          }
          const gs = at(qk, 'spectrum', 'global_summary');
          if (!isObject(gs) || gs.n_heads_measured !== 144 || gs.head_dim !== 64 || gs['mean_rank_for_0.9_energy'] !== 3 || gs['mean_rank_for_0.99_energy'] !== 33) {
            errs.push(`spectra_real.gpt2_qk_bilinear_asvd.spectrum.global_summary invalid (${JSON.stringify(gs)})`);
          } else {
            if (!near(at(gs, 'mean_cumulative_at_k', '1'), 0.6912443749606609, 1e-9)) {
              errs.push(`...gpt2_qk_bilinear_asvd mean_cumulative_at_k.1=${at(gs, 'mean_cumulative_at_k', '1')}`);
            }
            if (!near(at(gs, 'mean_cumulative_at_k', '32'), 0.9899116099360736, 1e-9)) {
              errs.push(`...gpt2_qk_bilinear_asvd mean_cumulative_at_k.32=${at(gs, 'mean_cumulative_at_k', '32')}`);
            }
          }
          const pl = at(qk, 'spectrum', 'per_layer');
          if (!Array.isArray(pl) || pl.length !== 12) {
            errs.push(`spectra_real.gpt2_qk_bilinear_asvd.spectrum.per_layer.length=${pl?.length}`);
          } else if (!near(at(pl, '0', 'median_condition'), 74.37951278686523, 1e-6)) {
            errs.push(`...gpt2_qk_bilinear_asvd per_layer[0].median_condition=${at(pl, '0', 'median_condition')}`);
          }
        }
        const coupling = s.gpt2_coupling_manifold;
        if (isObject(coupling)) {
          if (coupling.model !== 'gpt2' || coupling.n_heads !== 12 || coupling.head_dim !== 64 || coupling.n_layers !== 12) {
            errs.push(`spectra_real.gpt2_coupling_manifold shape invalid (${coupling.model}, ${coupling.n_heads}, ${coupling.head_dim}, ${coupling.n_layers})`);
          }
          if (!isObject(coupling.layers) || Object.keys(coupling.layers).length !== 12) {
            errs.push(`spectra_real.gpt2_coupling_manifold.layers count=${coupling.layers ? Object.keys(coupling.layers).length : coupling.layers}`);
          }
          if (!near(at(coupling, 'layers', '0', 'full_dof'), 768, 0) || !near(at(coupling, 'layers', '0', 'd_eff'), 3.75, 1e-9)) {
            errs.push(`spectra_real.gpt2_coupling_manifold.layers.0 invalid (dof=${at(coupling, 'layers', '0', 'full_dof')}, d_eff=${at(coupling, 'layers', '0', 'd_eff')})`);
          }
          if (!near(at(coupling, 'summary', 'mean_d_eff'), 8.75, 1e-9) || !near(at(coupling, 'summary', 'mean_compression'), 87.8, 1e-9)) {
            errs.push(`spectra_real.gpt2_coupling_manifold.summary invalid (mean_d_eff=${at(coupling, 'summary', 'mean_d_eff')}, mean_compression=${at(coupling, 'summary', 'mean_compression')})`);
          }
        }
        const smollm = s.smollm2_qk_stack_asvd;
        if (isObject(smollm)) {
          if (smollm.model !== 'HuggingFaceTB/SmolLM2-360M') errs.push(`spectra_real.smollm2_qk_stack_asvd.model=${smollm.model}`);
          if (!near(smollm.baseline_ce, 3.366842359304428, 1e-9)) errs.push(`spectra_real.smollm2_qk_stack_asvd.baseline_ce=${smollm.baseline_ce}`);
          if (smollm.asvd_q_rank !== 140 || smollm.asvd_o_rank !== 232) {
            errs.push(`spectra_real.smollm2_qk_stack_asvd ranks q=${smollm.asvd_q_rank}, o=${smollm.asvd_o_rank}`);
          }
          if (!near(smollm.param_savings_frac, 0.09984690777586447, 1e-9)) {
            errs.push(`spectra_real.smollm2_qk_stack_asvd.param_savings_frac=${smollm.param_savings_frac}`);
          }
          if (at(smollm, 'stage1_stats', 'layers_updated') !== 32) {
            errs.push(`spectra_real.smollm2_qk_stack_asvd.stage1_stats.layers_updated=${at(smollm, 'stage1_stats', 'layers_updated')}`);
          }
        }
        const gemma = s.gemma4_spectral_rope_summary;
        if (isObject(gemma)) {
          if (!near(gemma.extension_factor, 2, 0) || !near(gemma.swa_mean_d_eff, 93.95, 1e-9) || !near(gemma.full_mean_d_eff, 44.94, 1e-9)) {
            errs.push(`spectra_real.gemma4_spectral_rope_summary invalid (factor=${gemma.extension_factor}, swa=${gemma.swa_mean_d_eff}, full=${gemma.full_mean_d_eff})`);
          }
        }
        const g2 = s.gate2_anatomy_summary;
        if (isObject(g2)) {
          const stock = at(g2, 'smollm2_135m_stock', 'hodge_depth_atlas');
          if (
            !isObject(stock) ||
            !near(stock.spearman_depth_vs_antisym_r, -0.6974, 1e-9) ||
            !near(stock.last_layer_antisym, 0.2843, 1e-9) ||
            !Array.isArray(stock.layers) ||
            stock.layers.length !== 30
          ) {
            errs.push('spectra_real.gate2_anatomy_summary.smollm2_135m_stock.hodge_depth_atlas invalid');
          }
          if (!isObject(g2.qwen3_8b)) errs.push('spectra_real.gate2_anatomy_summary.qwen3_8b missing');
        }
        const g9 = s.gate9_uvir_svd;
        if (isObject(g9)) {
          if (g9.model_id !== 'Qwen/Qwen3-8B' || !near(g9.elapsed_sec, 560.7, 1e-9)) {
            errs.push(`spectra_real.gate9_uvir_svd header invalid (${g9.model_id}, ${g9.elapsed_sec}s)`);
          }
          if (!near(at(g9, 'exp_b1_broad_pruning_sweep', 'pristine', 'arc500_acc'), 0.56, 1e-9)) {
            errs.push(`spectra_real.gate9_uvir_svd pristine.arc500_acc=${at(g9, 'exp_b1_broad_pruning_sweep', 'pristine', 'arc500_acc')}`);
          }
        }
        const phase3 = s.smollm2_360m_asvd_phase3;
        if (isObject(phase3)) {
          if (phase3.model !== 'HuggingFaceTB/SmolLM2-360M' || phase3.d_model !== 960 || phase3.n_layers !== 32 || phase3.break_even_rank !== 480) {
            errs.push(`spectra_real.smollm2_360m_asvd_phase3 shape invalid (${phase3.model}, ${phase3.d_model}, ${phase3.n_layers}, ${phase3.break_even_rank})`);
          }
          if (!Array.isArray(phase3.rank_grid_q) || phase3.rank_grid_q.length < 8) {
            errs.push(`spectra_real.smollm2_360m_asvd_phase3.rank_grid_q.length=${phase3.rank_grid_q?.length}`);
          }
        }
      }
    }
    add('schema-lohecore_compression.json', errs.length === 0, errs.length === 0 ? 'Valid' : errs.join('; '));
  }

  // 4. living_mind_alpha.json
  const mRes = readJson('living_mind_alpha.json');
  if (mRes.error) {
    add('schema-living_mind_alpha.json', false, mRes.error);
  } else {
    const d = mRes.data;
    const errs = [];
    for (const k of ['d404', 'd405', 'd409', 'd410', 'd411', 'goc_honest', 'alpha_tiers']) {
      if (!(k in d)) errs.push(`missing key ${k}`);
    }
    const d410 = d.d410;
    if (!isObject(d410)) {
      errs.push('d410 missing or not an object');
    } else {
      if (d410.status !== 'PASS') errs.push(`d410.status=${d410.status}`);
      if (d410.n_seeds !== 20) errs.push(`d410.n_seeds=${d410.n_seeds}`);
      const activeMean = at(d410, 'w1_w2_arms', 'W1_active_wc', 'distractor_delay', 'joint_acc', 'mean');
      const passiveMean = at(d410, 'w1_w2_arms', 'W1_passive_carry', 'distractor_delay', 'joint_acc', 'mean');
      if (!near(activeMean, 0.870833, 1e-6)) errs.push(`d410.w1_w2_arms.W1_active_wc.distractor_delay.joint_acc.mean=${activeMean}`);
      if (!near(passiveMean, 0.483333, 1e-6)) errs.push(`d410.w1_w2_arms.W1_passive_carry.distractor_delay.joint_acc.mean=${passiveMean}`);
    }
    const d411 = d.d411;
    if (!isObject(d411)) {
      errs.push('d411 missing or not an object');
    } else {
      if (typeof d411.status !== 'string' || !/^CONFIRMED$/i.test(d411.status)) errs.push(`d411.status=${d411.status}`);
      if (typeof d411.verdict !== 'string' || !/^CONFIRMED$/i.test(d411.verdict)) errs.push(`d411.verdict=${d411.verdict}`);
      if (typeof d411.v3_status !== 'string' || !/^FALSIFIED$/i.test(d411.v3_status)) errs.push(`d411.v3_status=${d411.v3_status}`);
      if (!isSmoke) {
        if (d411.version !== 'v4') errs.push(`d411.version=${d411.version}`);
        if (typeof d411.audit_source !== 'string' || !d411.audit_source.includes('d411_delayed_temporal_credit_v4/audit_extract.json')) {
          errs.push(`d411.audit_source=${d411.audit_source}`);
        }
        if (d411.opus_r2_signoff !== 'PASS') errs.push(`d411.opus_r2_signoff=${d411.opus_r2_signoff}`);
        const rungVerdicts = d411.per_rung_verdicts || {};
        for (const r of ['TEMPORAL-1', 'TEMPORAL-2', 'TEMPORAL-3']) {
          if (rungVerdicts[r] !== 'CONFIRMED') errs.push(`d411.per_rung_verdicts.${r}=${rungVerdicts[r]}`);
        }
        if (!Array.isArray(d411.fresh_seeds) || d411.fresh_seeds.length !== 20 || d411.fresh_seeds[0] !== 641 || d411.fresh_seeds[19] !== 660) {
          errs.push('d411.fresh_seeds missing 641..660');
        }
        if (typeof d411.v3_note !== 'string' || !/627/.test(d411.v3_note) || !/622/.test(d411.v3_note) || !/626/.test(d411.v3_note)) {
          errs.push('d411.v3_note must record init failure seed 627 and trained failures 622/626');
        }
        const tc1Mean = at(d411, 'primary_family_tc1_tc5', 'TC1', 'mean');
        if (!near(tc1Mean, 0.594, 1e-9)) errs.push(`d411.primary_family_tc1_tc5.TC1.mean=${tc1Mean}`);
        const tc1MeanCompat = at(d411, 'primary_family_tc1_tc4', 'TC1', 'mean');
        if (!near(tc1MeanCompat, 0.594, 1e-9)) errs.push(`d411.primary_family_tc1_tc4.TC1.mean=${tc1MeanCompat}`);
        const tc5Mean = at(d411, 'primary_family_tc1_tc5', 'TC5', 'mean');
        if (!near(tc5Mean, 0.854, 1e-9)) errs.push(`d411.primary_family_tc1_tc5.TC5.mean=${tc5Mean}`);
      }
    }
    if (!isObject(d.goc_honest) || !isObject(d.goc_honest.pythia410m_armB) || !isObject(d.goc_honest.gpt2_battery_v3)) {
      errs.push('goc_honest missing pythia410m_armB or gpt2_battery_v3');
    } else {
      if (!isSmoke && d.goc_honest.gpt2_battery_v3.verdict_excerpt_verified !== true) {
        errs.push('goc_honest.gpt2_battery_v3.verdict_excerpt_verified !== true');
      }
      const struckStatus = at(d.goc_honest, 'pythia410m_armB', 'c3pp_bug_struck', 'status');
      if (typeof struckStatus !== 'string' || !/struck|discarded/i.test(struckStatus)) {
        errs.push(`goc_honest.pythia410m_armB.c3pp_bug_struck.status=${struckStatus}`);
      }
      if (!isSmoke) {
        if (d.goc_honest.status !== 'HONEST_NEGATIVES_ARCHIVED') errs.push(`goc_honest.status=${d.goc_honest.status}`);
        if (d.goc_honest.gpt2_battery_v3.status !== 'HONEST_NEGATIVE') errs.push(`goc_honest.gpt2_battery_v3.status=${d.goc_honest.gpt2_battery_v3.status}`);
        if (d.goc_honest.pythia410m_armB.status !== 'HONEST_NEGATIVE') errs.push(`goc_honest.pythia410m_armB.status=${d.goc_honest.pythia410m_armB.status}`);
        if (!isObject(d.goc_honest.gpt2_battery_v3.provenance) || d.goc_honest.gpt2_battery_v3.provenance.receipt !== null) {
          errs.push('goc_honest.gpt2_battery_v3.provenance receipt must be null (no fabricated receipt)');
        }
      }
    }
    const alphaTiers = d.alpha_tiers || {};
    if (!isSmoke) {
      if (alphaTiers.scalar_bkt_legacy?.status !== 'RETIRED') {
        errs.push(`alpha_tiers.scalar_bkt_legacy.status=${alphaTiers.scalar_bkt_legacy?.status}`);
      }
      for (const k of ['tier1_skeleton', 'tier2_clr_endpoint', 'tier3_conventions', 'tier4_lce']) {
        if (alphaTiers[k]?.status !== 'RETIRED' || alphaTiers[k]?.tier !== 'FALSIFIED / RETIRED') {
          errs.push(`alpha_tiers.${k} not marked RETIRED / FALSIFIED / RETIRED`);
        }
      }
    }
    const r0 = alphaTiers.tier1_skeleton?.R0;
    const bkt = alphaTiers.tier2_clr_endpoint?.inv_alpha_bkt;
    const stat = alphaTiers.tier2_clr_endpoint?.inv_alpha_static;
    const lce = alphaTiers.tier4_lce?.inv_alpha_lce;
    const gf = alphaTiers.tier4_lce?.g_factor;
    if (!near(r0, 0.30320246, 1e-6)) errs.push(`alpha_tiers.tier1_skeleton.R0=${r0}`);
    if (!near(bkt, 137.032, 1e-3)) errs.push(`alpha_tiers.tier2_clr_endpoint.inv_alpha_bkt=${bkt}`);
    if (!near(stat, 143.134, 1e-2)) errs.push(`alpha_tiers.tier2_clr_endpoint.inv_alpha_static=${stat}`);
    if (!near(lce, 137.035999, 1e-6)) errs.push(`alpha_tiers.tier4_lce.inv_alpha_lce=${lce}`);
    if (!near(gf, 2.002319304355, 1e-11)) errs.push(`alpha_tiers.tier4_lce.g_factor=${gf}`);
    add('schema-living_mind_alpha.json', errs.length === 0, errs.length === 0 ? 'Valid' : errs.join('; '));
  }

  // 6. Required paper/ecosystem metadata checks (present in full builds and fixtures)
  const papersRes = readJson('papers_catalog.json');
  let catalogPaperCount = null;
  if (papersRes.error) {
    add('schema-papers_catalog.json', false, papersRes.error);
  } else {
    const papers = Array.isArray(papersRes.data?.papers) ? papersRes.data.papers : [];
    catalogPaperCount = papers.length;
    const paperErrs = [];
    const bySlug = new Map(papers.map((p) => [p.slug, p]));
    if (!papers.length) paperErrs.push('papers_catalog.json has no papers');
    if (typeof papersRes.data?.count !== 'number' || papersRes.data.count !== papers.length) {
      paperErrs.push(`papers_catalog.count=${papersRes.data?.count} !== papers.length=${papers.length}`);
    }
    const seenSlugs = new Set();
    for (const p of papers) {
      if (typeof p?.slug !== 'string' || !p.slug) paperErrs.push('paper missing slug');
      else if (seenSlugs.has(p.slug)) paperErrs.push(`duplicate paper slug ${p.slug}`);
      else seenSlugs.add(p.slug);
      if (!Array.isArray(p?.evidence_tiers) || !p.evidence_tiers.length) paperErrs.push(`${p?.slug || 'paper'} missing evidence_tiers`);
    }
    const discoveredRes = readJson('papers_discovered.json');
    if (!discoveredRes.error) {
      const dCount = discoveredRes.data?.count;
      if (typeof dCount === 'number' && dCount !== papers.length) {
        paperErrs.push(`papers_discovered.count=${dCount} !== papers_catalog ${papers.length}`);
      }
      const dSlugs = new Set((discoveredRes.data?.papers || []).map((p) => p.slug).filter(Boolean));
      if (dSlugs.size && (dSlugs.size !== seenSlugs.size || [...seenSlugs].some((s) => !dSlugs.has(s)))) {
        paperErrs.push('papers_discovered/catalog slug parity mismatch');
      }
    }
    const goc = bySlug.get('geometry-of-consciousness');
    if (!goc) paperErrs.push('missing geometry-of-consciousness paper');
    else {
      if (!Array.isArray(goc.evidence_tiers) || !goc.evidence_tiers.includes('HYPOTHESIS')) paperErrs.push('GoC evidence_tiers missing HYPOTHESIS');
      if (Array.isArray(goc.evidence_tiers) && goc.evidence_tiers.includes('FALSIFIED / RETIRED')) paperErrs.push('GoC evidence_tiers still claims FALSIFIED / RETIRED');
      const passiveRows = (goc.archive?.evidence || []).filter((r) => /passive test/i.test(String(r.scope || '')));
      if (!passiveRows.length) paperErrs.push('GoC archive card missing passive-test row');
      else if (passiveRows.some((r) => r.tier !== 'HYPOTHESIS' || /falsified|retired/i.test(String(r.scope || '')))) {
        paperErrs.push('GoC passive-test card row must be HYPOTHESIS/unresolved');
      }
    }
    const paper00 = bySlug.get('platonic-rotation');
    if (!paper00) paperErrs.push('missing platonic-rotation paper');
    else {
      if ((paper00.evidence_tiers || []).includes('MEASURED (Audited)')) paperErrs.push('Paper 00 evidence_tiers still contains MEASURED (Audited)');
      const label = String(paper00.status_label || '');
      if (/\bAUDITED\b|MEASURED\s*\(Audited\)/i.test(label)) paperErrs.push('Paper 00 status_label still claims audited/measured');
      if (!/99\.3\s*%/.test(label) || !/(?:reported|unresolved)/i.test(label)) paperErrs.push('Paper 00 99.3% status label must be reported/unresolved');
    }
    const paper01 = bySlug.get('zero-nn-platonic-manifold');
    if (paper01) {
      if (!paper01.audit_records_available) paperErrs.push('Paper 01 audit_records_available must be true');
      if (!Array.isArray(paper01.evidence_tiers) || !paper01.evidence_tiers.some((t) => /^(?:PRELIMINARY \/ EXPLORATORY|MEASURED \(Audited\))$/.test(t))) {
        paperErrs.push('Paper 01 missing empirical evidence tier');
      }
    }
    const paper08 = bySlug.get('zero-nn-neural-language-manifold');
    if (paper08) {
      if (!paper08.audit_records_available) paperErrs.push('Paper 08 audit_records_available must be true');
      if (Array.isArray(paper08.evidence_tiers) && paper08.evidence_tiers.includes('MEASURED (Audited)')) {
        const audits = Array.isArray(paper08.archiveAudits) ? paper08.archiveAudits : [];
        const hasConditionalOnly = audits.length > 0 && audits.every((a) => !a?.closure && /caveat|conditional|required before|must be corrected/i.test(String(a?.verdict || '')));
        if (hasConditionalOnly) paperErrs.push('Paper 08 claims MEASURED (Audited) from conditional caveated audits without closure');
      }
    }
    const paper11 = bySlug.get('11-past-future-hankel-living-hippocampus');
    if (paper11) {
      if ((paper11.evidence_tiers || []).includes('MEASURED (Audited)')) paperErrs.push('Paper 11 must not claim MEASURED (Audited)');
      const label = String(paper11.status_label || '');
      if (!/(?:NO-GO|PREPRINT|NOT PEER REVIEWED)/i.test(label)) paperErrs.push('Paper 11 status label missing preprint/NO-GO scope');
    }
    for (const slug of ['07b-living-4d-simplicial-gravity', '07c-living-vacuum-cosmology-axion-leptogenesis', '07d-living-gauge-unification-closure']) {
      const p = bySlug.get(slug);
      if (p && !(p.evidence_tiers || []).includes('PROVEN (Lean 4)')) paperErrs.push(`${slug} missing PROVEN (Lean 4) tier`);
    }
    for (const p of papers) {
      const audits = Array.isArray(p.archiveAudits) ? p.archiveAudits : [];
      for (const a of audits) {
        for (const key of ['kind', 'independence', 'model', 'provenance']) {
          if (!a?.[key]) paperErrs.push(`${p.slug} archive audit missing ${key}`);
        }
        if (!a?.prompt_note && !a?.prompt) paperErrs.push(`${p.slug} archive audit missing prompt_note/prompt`);
        const hash = typeof a?.reviewed_manuscript_sha256 === 'string' ? a.reviewed_manuscript_sha256.trim() : '';
        const hashStatus = typeof a?.hash_status === 'string' ? a.hash_status.trim() : '';
        if (!hash && hashStatus !== 'not-recorded') {
          paperErrs.push(`${p.slug} archive audit must record a reviewed hash or hash_status "not-recorded"`);
        }
        if (hash && (!/^[a-f0-9]{64}$/i.test(hash) || /^0{64}$/.test(hash) || /^(.)\1{63}$/.test(hash))) {
          paperErrs.push(`${p.slug} archive audit reviewed_manuscript_sha256 is not a valid non-trivial SHA-256`);
        }
        if (hash && hashStatus === 'not-recorded') {
          paperErrs.push(`${p.slug} archive audit has both a reviewed hash and hash_status "not-recorded"`);
        }
        if (a?.status !== undefined && (typeof a.status !== 'string' || !a.status.trim())) {
          paperErrs.push(`${p.slug} archive audit status must be a non-empty string when present`);
        }
        if (a?.verdict !== undefined && (typeof a.verdict !== 'string' || !a.verdict.trim())) {
          paperErrs.push(`${p.slug} archive audit verdict must be a non-empty string`);
        }
      }
      if (p.audit_records_support_measured === true && audits.some((a) => a?.hash_status === 'not-recorded' || !a?.reviewed_manuscript_sha256)) {
        paperErrs.push(`${p.slug} audit_records_support_measured=true but an archive audit lacks a recorded reviewed hash`);
      }
      paperErrs.push(...archiveAuditIssues(p));
    }
    add('schema-papers_catalog.json', paperErrs.length === 0,
      paperErrs.length === 0 ? `Valid (${papers.length} papers)` : paperErrs.slice(0, 6).join('; '));
  }

  const ecoRes = readJson('ecosystem_sync.json');
  let ecosystemPaperCount = null;
  if (ecoRes.error) {
    add('schema-ecosystem_sync.json', false, ecoRes.error);
  } else {
    const rows = Array.isArray(ecoRes.data?.program_map) ? ecoRes.data.program_map : [];
    const ecoErrs = [];
    if (!rows.length) ecoErrs.push('ecosystem_sync program_map is empty');
    for (const r of rows) {
      if (!r || typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.summary !== 'string') {
        ecoErrs.push(`program_map row ${r?.id || '?'} missing id/title/summary`);
      }
    }
    if (typeof ecoRes.data?.program_map_count === 'number' && ecoRes.data.program_map_count !== rows.length) {
      ecoErrs.push(`program_map_count=${ecoRes.data.program_map_count} !== rows=${rows.length}`);
    }
    const byId = new Map(rows.map((r) => [r.id, r]));
    const pm29 = byId.get('pm-29');
    if (pm29) {
      const s = String(pm29.summary || '');
      if (!/3\.29|65%\s*SDEC|corrected/i.test(s)) ecoErrs.push('pm-29 missing M5–M8 corrections');
      if (/(?:43\.3\s*[×x]|100%\s*S1N)/i.test(s) && !/(?:no committed|unverified|not verified|archival|no receipt)/i.test(s)) {
        ecoErrs.push('pm-29 repeats unqualified 43.3x hot-VRAM / 100% S1N claims');
      }
    }
    const pm30 = byId.get('pm-30');
    if (pm30) {
      if (!/Test\s*2.*negative|Test-1-only/i.test(String(pm30.summary || ''))) ecoErrs.push('pm-30 missing Gate 18 Test 2 negative / Test-1-only scope');
      const modelText = `${pm30.title || ''} ${pm30.summary || ''} ${pm30.principle || ''}`;
      if (/Qwen3-8B\s*(?:↔|<->|↔|to|vs\.?)\s*Llama-3-8B/i.test(modelText)) {
        ecoErrs.push('pm-30 Gate 18 model identity still Llama-3-8B; expected DeepSeek-R1-Distill-Llama-8B');
      }
    }
    const pm32 = byId.get('pm-32');
    if (pm32 && (!/unresolved|limited negative/i.test(String(pm32.summary || '')) || (pm32.tier_tags || []).includes('FALSIFIED'))) {
      ecoErrs.push('pm-32 knife-edge must be unresolved limited negative, not FALSIFIED');
    }
    const pm34 = byId.get('pm-34');
    if (pm34 && !/pending/i.test(String(pm34.summary || ''))) ecoErrs.push('pm-34 missing pending-receipts scope');
    if (typeof ecoRes.data?.papers_discovered_count === 'number') {
      ecosystemPaperCount = ecoRes.data.papers_discovered_count;
      if (catalogPaperCount !== null && ecosystemPaperCount !== catalogPaperCount) {
        ecoErrs.push(`ecosystem_sync papers_discovered_count=${ecosystemPaperCount} !== papers_catalog ${catalogPaperCount}`);
      }
    }
    add('schema-ecosystem_sync.json', ecoErrs.length === 0,
      ecoErrs.length === 0 ? `Valid (${rows.length} Program Map rows)` : ecoErrs.join('; '));
  }

  return results;
}

// ============================================================================
// 4. Multi-Repo Git Preservation & Sentinel Audit
// ============================================================================

function gitCmd(repoPath, args) {
  return execFileSync('git', ['-C', repoPath, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function runGitPreservationAudit(rootWorkspaceDir) {
  const checks = [];
  const add = (name, passed, detail) => checks.push({ name, passed, detail });

  // Derive coherence_lattice dir and monorepo root
  const latticeDir = path.resolve(rootWorkspaceDir);
  const monorepoRoot = path.resolve(latticeDir, '..', '..');

  const reposToCheck = [];
  const splitLayout = fs.existsSync(path.join(latticeDir, '.gitmodules')) &&
    fs.existsSync(path.join(latticeDir, 'site/src/data/ecosystem_sync.json'));
  if (splitLayout) reposToCheck.push({ label: 'coherence-lattice', dir: latticeDir, requireClean: false });
  if (fs.existsSync(path.join(monorepoRoot, '.git'))) {
    reposToCheck.push({ label: 'parent-monorepo', dir: monorepoRoot, requireClean: false });
  }

  const nestedRel = [
    { rel: 'papers/standalone/coherence_lattice_alpha', requireClean: true },
    { rel: 'papers/standalone/geometry-of-consciousness', requireClean: true },
    { rel: 'standalone/coherence_guided_transformer_pruning_repo', requireClean: false },
    { rel: 'standalone/platonic_rotation_repo', requireClean: false },
    { rel: 'foundation', requireClean: false },
    { rel: 'foundation-alpha-readout', requireClean: false },
    { rel: 'experiments/autoresearch', requireClean: false },
    { rel: 'experiments/autoresearch-macos', requireClean: false },
    { rel: 'experiments/coherence_head/building-from-scratch', requireClean: false },
    { rel: 'llama.cpp', requireClean: false },
    { rel: 'wt-fluid-ci-count-repair', requireClean: false },
    { rel: 'wt-fluid-bilinear-packet', requireClean: false },
    { rel: 'wt-fable-intake', requireClean: false },
  ];

  for (const item of nestedRel) {
    const d = path.join(latticeDir, item.rel);
    if (fs.existsSync(path.join(d, '.git'))) {
      reposToCheck.push({ label: item.rel, dir: d, requireClean: item.requireClean });
    }
  }

  const motherDir = path.resolve(latticeDir);
  const siblingSubs = ['foundation', 'platonic-manifolds', 'coherence-compression', 'geometry-of-consciousness', 'llama.cpp-fold', 'lohecore'];
  for (const sub of siblingSubs) {
    const d = path.join(motherDir, sub);
    if (fs.existsSync(path.join(d, '.git'))) {
      reposToCheck.push({ label: sub, dir: d, requireClean: false });
    }
  }

  const deletions = [];
  const dirtyFrozen = [];

  for (const r of reposToCheck) {
    try {
      const d1 = gitCmd(r.dir, ['diff', '--name-status', '--diff-filter=D']);
      const d2 = gitCmd(r.dir, ['diff', '--cached', '--name-status', '--diff-filter=D']);
      if (d1) deletions.push(`${r.label} unstaged: ${d1}`);
      if (d2) deletions.push(`${r.label} staged: ${d2}`);

      const porcelain = gitCmd(r.dir, ['status', '--porcelain']);
      if (r.requireClean && porcelain) {
        dirtyFrozen.push(`${r.label}: ${porcelain.split('\n').slice(0, 3).join('; ')}`);
      } else if (porcelain) {
        for (const line of porcelain.split('\n')) {
          if (/^([ MARC?]?D|D[ MARC?]|R[ MARC?])\s+/.test(line)) {
            if (!line.includes('explorable/qa/')) {
              deletions.push(`${r.label}: ${line}`);
            }
          }
        }
      }
    } catch (err) {
      deletions.push(`${r.label}: git error ${err.message}`);
    }
  }

  add(
    'git-zero-deletions-multi-repo',
    deletions.length === 0,
    deletions.length === 0
      ? `Verified 0 deletions across ${reposToCheck.length} repositories`
      : deletions.slice(0, 5).join(' | ')
  );

  add(
    'frozen-standalone-repos-clean',
    dirtyFrozen.length === 0,
    dirtyFrozen.length === 0
      ? 'Frozen standalone repos (coherence_lattice_alpha, geometry-of-consciousness) 100% clean'
      : dirtyFrozen.join(' | ')
  );

  // The split repository carries the original empirical bundles, PDFs and demo data.
  // Preserve their exact Git bytes. The historical monorepo retains its 85-page checks.
  if (splitLayout) {
    const assets = [
      'site/src/data/e1_e7_manifold.json',
      'site/src/data/lohecore_compression.json',
      'site/src/data/living_mind_alpha.json',
      'site/src/labs/the-platonic-manifold/data/manifold_demo_data.json',
      'site/public/papers/the-platonic-manifold.pdf',
      'site/public/papers/07a-living-5d-gauge-flavor-slabs.pdf',
      'site/public/papers/07-coherence-lattice-physics-cosmology.pdf',
    ];
    const changed = assets.filter(file => {
      if (!fs.existsSync(path.join(latticeDir, file))) return true;
      const head = gitCmd(latticeDir, ['rev-parse', 'HEAD:' + file]);
      return gitCmd(latticeDir, ['hash-object', '--', file]) !== head ||
        gitCmd(latticeDir, ['rev-parse', ':' + file]) !== head;
    });
    add('release-receipts-and-manuscripts-preserved', !changed.length,
      changed.length ? changed.join(', ') : `Verified ${assets.length} assets against Git HEAD and index`);
    return checks;
  }

  // Sentinel experimental files & legacy 85-page HTML count
  const sentinels = [
    'experiments/r3d_zero_nn_electron_density/results_r3d_gates_T1_T7.json',
    'experiments/zero_nn_e7_frontier/FINDINGS_E7.md',
    'experiments/zero_nn_e7_frontier/cache/e7c_molecules_dataset.json',
    'experiments/zero_nn_e7_frontier/v1_1_results',
    'experiments/zero_nn_platonic_plm/FINDINGS_E6_v4.md',
    'experiments/zero_nn_platonic_plm/cache',
    'experiments/platonic_centroid_causal/results/platonic_centroid_causal_results.json',
    'papers/publication/coherence_lattice_alpha/explorable/index.html',
    'papers/standalone/coherence_lattice_alpha/explorable/index.html',
  ];

  const missingSentinels = [];
  for (const s of sentinels) {
    const fp = path.join(latticeDir, s);
    if (!fs.existsSync(fp)) {
      missingSentinels.push(s);
    }
  }

  const countHtml = (dir) => {
    if (!fs.existsSync(dir)) return 0;
    let count = 0;
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.isDirectory()) walk(path.join(d, e.name));
        else if (e.name.endsWith('.html')) count++;
      }
    };
    walk(dir);
    return count;
  };
  const pubCount = countHtml(path.join(latticeDir, 'papers/publication/coherence_lattice_alpha/explorable'));
  const standCount = countHtml(path.join(latticeDir, 'papers/standalone/coherence_lattice_alpha/explorable'));

  add(
    'experimental-sentinels-and-alpha-preserved',
    missingSentinels.length === 0 && pubCount === 85 && standCount === 85,
    missingSentinels.length === 0 && pubCount === 85 && standCount === 85
      ? `All ${sentinels.length} sentinels present; alpha HTML counts=${pubCount}/${standCount}`
      : `missing=[${missingSentinels.join(', ')}], alphaCounts=${pubCount}/${standCount}`
  );

  return checks;
}

// ============================================================================
// 5. Tier 4 Orchestration (Framing, Ground Truth, Data Schemas, 3 Journeys, Git)
// ============================================================================

export async function runTier4({ site, server, page, options }) {
  const { attachCollectors, scrollToBoot, sleep } = await import('../browser.mjs');
  const checks = [];
  const addCheck = (route, name, passed, detail = '') => {
    checks.push({ tier: 4, route, name, passed, detail });
  };

  const collectors = attachCollectors(page, server.baseUrl);
  await page.setViewport({ width: 1280, height: 800 });

  // Collect rendered text per route for framing lint + ground-truth + honest disclosures + Lean deep-links
  const reviewedQuotes = new Map();
  const routeTexts = new Map();
  const staticRouteTexts = new Map();
  const routeDisclosureTexts = new Map();
  const discoveredDeepLinks = new Map(); // decl -> { decl, url, source }
  const LEAN_PATH_DEEPLINK_RE =
    /(?:^|(?<=["'\s(,]))(?:(?:\.\.?\/)+|\/)?lean\/(?:02-explorer\.html|index\.html)?[?#](?:[^"'\s<>]*&)?node=([^"'\s&#<>${}]+)/g;
  const INTRA_LEAN_REL_DEEPLINK_RE =
    /(?:(?:02-explorer\.html|index\.html)[?#]|href\s*=\s*["'][?#])(?:[^"'\s<>]*&)?node=([^"'\s&#<>${}]+)/g;

  const recordDeepLink = (rawHref, sourceRoute) => {
    if (!rawHref) return;
    const cleaned = String(rawHref).replace(/^href\s*=\s*["']/, '');
    try {
      const basePath = sourceRoute.startsWith('/') ? sourceRoute : `/${sourceRoute}`;
      const resolved = new URL(cleaned, `http://local.test${basePath}`);
      if (resolved.origin !== 'http://local.test') return;
      if (!resolved.pathname.startsWith('/lean/')) return;
      let decl = resolved.searchParams.get('node');
      if (!decl && resolved.hash) {
        decl = new URLSearchParams(resolved.hash.replace(/^#/, '')).get('node');
      }
      if (!decl || !decl.trim() || /\$\{/.test(decl)) return;
      decl = decl.trim();
      const normalizedUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
      if (!discoveredDeepLinks.has(normalizedUrl)) {
        discoveredDeepLinks.set(normalizedUrl, {
          decl,
          url: normalizedUrl,
          pathname: resolved.pathname,
          source: sourceRoute,
        });
      }
    } catch {
      /* ignore malformed URL */
    }
  };

  for (const r of site.routes) {
    collectors.reset();
    try {
      await page.goto(`${server.baseUrl}${r.urlPath}`, {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });
    } catch (err) {
      addCheck(r.urlPath, 'tier4-route-load', false, err.message);
      continue;
    }

    // Extract static HTML Lean deep-links as well as DOM a[href]
    if (r.filePath && fs.existsSync(r.filePath)) {
      const rawHtml = fs.readFileSync(r.filePath, 'utf8');
      const quote = archivedQuote(r.urlPath,rawHtml);
      if (quote) reviewedQuotes.set(r.urlPath,quote);
      LEAN_PATH_DEEPLINK_RE.lastIndex = 0;
      let dm;
      while ((dm = LEAN_PATH_DEEPLINK_RE.exec(rawHtml)) !== null) {
        recordDeepLink(dm[0], r.urlPath);
      }
      if (r.urlPath.startsWith('/lean/')) {
        INTRA_LEAN_REL_DEEPLINK_RE.lastIndex = 0;
        while ((dm = INTRA_LEAN_REL_DEEPLINK_RE.exec(rawHtml)) !== null) {
          recordDeepLink(dm[0], r.urlPath);
        }
      }
    }

    const quote = reviewedQuotes.get(r.urlPath);
    const extracted = await page.evaluate((reviewed) => {
      const title = document.title || '';
      const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';

      // Extract body text via TreeWalker independent of display:none (so hidden/inactive tabs are scanned)
      const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
      const BLOCK_TAGS = new Set([
        'P', 'DIV', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
        'DT', 'DD', 'TD', 'TH', 'TR', 'TABLE', 'SECTION', 'ARTICLE', 'ASIDE',
        'HEADER', 'FOOTER', 'MAIN', 'NAV', 'BLOCKQUOTE', 'FIGCAPTION', 'FIGURE',
        'LABEL', 'BUTTON', 'PRE', 'SUMMARY', 'DETAILS', 'OPTION',
      ]);
      const isSkipped = (node) => {
        let cur = node.parentElement;
        while (cur) {
          if (SKIP_TAGS.has(cur.tagName)) return true;
          if (cur.classList && cur.classList.contains('katex-mathml')) return true;
          if (cur.tagName.toLowerCase() === 'annotation') return true;
          cur = cur.parentElement;
        }
        return false;
      };
      const isMcLive = (node) => {
        let cur = node.parentElement;
        while (cur) {
          if (cur.hasAttribute && cur.hasAttribute('data-mc-live')) return true;
          cur = cur.parentElement;
        }
        return false;
      };
      const blockOwner = (node) => {
        let cur = node.parentElement;
        while (cur && cur !== document.body) {
          if (BLOCK_TAGS.has(cur.tagName)) return cur;
          cur = cur.parentElement;
        }
        return document.body || document.documentElement;
      };
      // Navigation, sidebar and track-card tables of contents repeat chapter
      // labels, and `.eq-provenance` holds Lean declaration citation labels.
      // Both are metadata, not substantive claims, so they are excluded from
      // the honest-disclosure scan. Archived quotations are separately
      // excluded via the `.reading-quotation` branch below.
      const isTocContext = (el) => {
        let cur = el;
        while (cur && cur.nodeType === 1 && cur !== document.body) {
          if (
            cur.matches &&
            cur.matches('nav, [role="navigation"], .toc, .table-of-contents, .card-grid, .pillar-card, .sidebar, .sidebar-group, .nav-links, .eq-provenance')
          ) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      };

      const note = document.querySelector('#reading-scope .reading-annotation');
      const article = reviewed && document.querySelector('.reading-quotation');
      const annotationVisible = !!(note && note.getClientRects().length &&
        getComputedStyle(note).visibility==='visible' && note.getBoundingClientRect().height>0);
      const lines = [];
      const quotedLines = [];
      const staticLines = [];
      const disclosureLines = [];
      let curOwner = null;
      let buf = '';
      let staticBuf = '';
      let disclosureBuf = '';
      let ownerIsToc = false;
      const root = document.body || document.documentElement;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let tn;
      while ((tn = walker.nextNode())) {
        if (isSkipped(tn)) continue;
        const val = tn.nodeValue || '';
        if (!val.trim()) continue;
        if (article && article.contains(tn)) {
          quotedLines.push(val);
          continue;
        }
        const mc = isMcLive(tn);
        const owner = blockOwner(tn);
        if (owner !== curOwner) {
          if (buf.trim()) lines.push(buf.trim());
          if (staticBuf.trim()) staticLines.push(staticBuf.trim());
          if (disclosureBuf.trim()) disclosureLines.push(disclosureBuf.trim());
          curOwner = owner;
          ownerIsToc = isTocContext(owner);
          buf = val;
          staticBuf = mc ? '' : val;
          disclosureBuf = ownerIsToc ? '' : val;
        } else {
          buf += (buf && !/\s$/.test(buf) && !/^\s/.test(val) ? ' ' : '') + val;
          if (!mc) staticBuf += (staticBuf && !/\s$/.test(staticBuf) && !/^\s/.test(val) ? ' ' : '') + val;
          if (!ownerIsToc) {
            disclosureBuf += (disclosureBuf && !/\s$/.test(disclosureBuf) && !/^\s/.test(val) ? ' ' : '') + val;
          }
        }
      }
      if (buf.trim()) lines.push(buf.trim());
      if (staticBuf.trim()) staticLines.push(staticBuf.trim());
      if (disclosureBuf.trim()) disclosureLines.push(disclosureBuf.trim());
      const bodyText = lines.join('\n');
      const staticBodyText = staticLines.join('\n');
      const disclosureBodyText = disclosureLines.join('\n');

      const controlLabels = [
        ...document.querySelectorAll('button, input, select, textarea, img, [aria-label], [title], [placeholder], [alt], figcaption, label'),
      ].map((el) =>
        [
          el.getAttribute('aria-label') || '',
          el.getAttribute('title') || '',
          el.getAttribute('placeholder') || '',
          el.getAttribute('alt') || '',
          el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.tagName === 'FIGCAPTION'
            ? el.textContent || ''
            : '',
        ]
          .filter(Boolean)
          .join(' ')
      );
      const svgTexts = [...document.querySelectorAll('svg text, svg tspan')].map((t) => t.textContent || '');
      const domHrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href') || '');

      // Check core .math-block / .equation-block epistemic backing (deep-link or status badge)
      const BADGE_RE = /\b(?:proven|identity|empirical|measured|hypothesis|preliminary|open|falsified|boundary)\b/i;
      const unbackedBlocks = [];
      const mathBlocks = [...document.querySelectorAll('.math-block, .equation-block')].filter(
        (b) => !b.closest('template')
      );
      for (let i = 0; i < mathBlocks.length; i++) {
        const blk = mathBlocks[i];
        const hasDeepLink = [...blk.querySelectorAll('a[href*="node="]')].some((a) => {
          try {
            const u = new URL(a.getAttribute('href') || '', window.location.href);
            return u.origin === window.location.origin && u.pathname.startsWith('/lean/');
          } catch {
            return false;
          }
        });
        const badgeEls = [...blk.querySelectorAll('.status-pill, .layer-badge, .epistemic-badge, [data-epistemic-status], .badge')];
        const hasBadge = badgeEls.some((b) => {
          const badgeText = [
            b.textContent,
            b.getAttribute('data-epistemic-status'),
            b.getAttribute('aria-label'),
            typeof b.className === 'string' ? b.className : b.getAttribute('class'),
          ]
            .filter(Boolean)
            .join(' ');
          return BADGE_RE.test(badgeText);
        });
        if (!hasDeepLink && !hasBadge) {
          unbackedBlocks.push((blk.textContent || '').trim().slice(0, 60));
        }
      }

      return {
        title,
        metaDesc,
        bodyText,
        staticBodyText,
        disclosureBodyText,
        controlLabels: controlLabels.filter(Boolean),
        svgTexts: svgTexts.filter(Boolean),
        domHrefs,
        mathBlockCount: mathBlocks.length,
        unbackedBlocks,
        annotationVisible,
        quotedText:quotedLines.join(' '),
      };
    }, !!quote);

    if (quote) {
      // Keep a separate review record for each archived original. A change
      // to its source, note or rendered words cancels this attribution.
      const terms = lintFramingText(extracted.quotedText,r.urlPath);
      const claims = lintEpistemicClaims(quote,r.urlPath);
      const readable = !!extracted.quotedText && extracted.annotationVisible;
      addCheck(r.urlPath,'reviewed-source-quotation',readable,
        readable ? `Exact archived text · visible scope note · ${terms.length} terminology and ${claims.length} claim matches in the source`
          : 'Missing reading text or visible scope note for the historical quotation');
    }

    for (const href of extracted.domHrefs || []) {
      if (href.includes('node=')) {
        recordDeepLink(href, r.urlPath);
      }
    }

    if (!options.smoke && extracted.mathBlockCount > 0) {
      addCheck(
        r.urlPath,
        'math-block-epistemic-backing',
        extracted.unbackedBlocks.length === 0,
        extracted.unbackedBlocks.length === 0
          ? `${extracted.mathBlockCount} math/equation block(s) backed by Lean deep-link or epistemic badge`
          : `Unbacked .math-block/.equation-block: ${extracted.unbackedBlocks.slice(0, 2).join(' | ')}`
      );
    }

    const combinedText = [
      extracted.title,
      extracted.metaDesc,
      extracted.bodyText,
      ...extracted.controlLabels,
      ...extracted.svgTexts,
    ].join('\n');
    const staticCombinedText = [
      extracted.title,
      extracted.metaDesc,
      extracted.staticBodyText,
      ...extracted.controlLabels,
      ...extracted.svgTexts,
    ].join('\n');
    // Title/meta are document labels; honest-disclosure coverage is measured
    // over substantive body prose (TOC/navigation/citation metadata and
    // archived quotations are already excluded during extraction).
    const disclosureCombinedText = extracted.disclosureBodyText;
    routeTexts.set(r.urlPath, normalizeNumericProse(combinedText));
    staticRouteTexts.set(r.urlPath, normalizeNumericProse(staticCombinedText));
    routeDisclosureTexts.set(r.urlPath, normalizeNumericProse(disclosureCombinedText));

    // Check 4: Framing Lint (unless --skip-framing)
    if (!options.skipFraming) {
      const chunks = [
        { label: 'title', text: extracted.title },
        { label: 'meta-description', text: extracted.metaDesc },
        { label: 'body', text: extracted.bodyText },
        ...extracted.controlLabels.map((t, i) => ({ label: `control-${i}`, text: t })),
        ...extracted.svgTexts.map((t, i) => ({ label: `svg-text-${i}`, text: t })),
      ];
      const allViolations = [];
      for (const ch of chunks) {
        if (!ch.text.trim()) continue;
        allViolations.push(...lintFramingText(ch.text, ch.label));
      }
      addCheck(
        r.urlPath,
        'standing-principle-framing-lint',
        allViolations.length === 0,
        allViolations.length === 0
          ? '0 framing leaks (Stage A & Stage B clean)'
          : allViolations
              .slice(0, 3)
              .map((v) => `[${v.stage}:${v.ruleId}] "${v.match}" in "${v.snippet}"`)
              .join(' | ')
      );
    }
  }

  // Include machine-readable feeds, search index, and shared data labels in the disclosure scan.
  const extraDisclosureFiles = [
    ['/llms.txt', 'llms.txt'],
    ['/llms-full.txt', 'llms-full.txt'],
    ['/agents.txt', 'agents.txt'],
    ['/.well-known/agent.json', '.well-known/agent.json'],
    ['/data/search_index.json', 'data/search_index.json'],
    ['/data/glossary.json', 'data/glossary.json'],
    ['/data/papers_catalog.json', 'data/papers_catalog.json'],
    ['/data/ecosystem_sync.json', 'data/ecosystem_sync.json'],
  ];
  for (const [urlPath, rel] of extraDisclosureFiles) {
    const fp = path.join(site.rootDir, rel);
    if (!fs.existsSync(fp)) continue;
    try {
      routeDisclosureTexts.set(urlPath, normalizeNumericProse(fs.readFileSync(fp, 'utf8')));
    } catch {
      /* skip unreadable optional scan source */
    }
  }

  // Helper to match routes belonging to a scope (e.g. '/manifold/' matches '/manifold/index.html', '/manifold/01.html')
  const textsForScope = (map, scope) => {
    const matched = [];
    for (const [urlPath, txt] of map.entries()) {
      if (scope === '/') {
        if (urlPath === '/' || urlPath === '/index.html') matched.push({ urlPath, txt });
      } else if (urlPath.startsWith(scope)) {
        matched.push({ urlPath, txt });
      }
    }
    return matched;
  };

  // Check 5a: Ground-Truth Canonical Numbers & Errata Rejection
  for (const metric of currentGroundTruthMetrics(site.rootDir)) {
    // Check across matching scope routes
    let foundScope = false;
    const scopeTexts = [];
    for (const sc of metric.scopes) {
      for (const item of textsForScope(routeTexts, sc)) {
        foundScope = true;
        scopeTexts.push(item);
      }
    }
    const combinedScopeText = scopeTexts.map((x) => x.txt).join('\n');
    const missingPats = metric.patterns.filter((p) => !p.test(combinedScopeText));

    // Check errata globally across ALL pages (using staticRouteTexts so live Monte Carlo widgets don't false-trigger)
    const errataHits = [];
    if (metric.forbidden) {
      for (const [urlPath, txt] of staticRouteTexts.entries()) {
        for (const fRe of metric.forbidden) {
          const m = fRe.exec(txt);
          if (m) {
            const win = txt.slice(Math.max(0, m.index - 100), Math.min(txt.length, m.index + 100));
            if (!metric.forbiddenExempt || !metric.forbiddenExempt.test(win)) {
              errataHits.push(`${urlPath}: "${win}"`);
            }
          }
        }
      }
    }

    const passed = foundScope && missingPats.length === 0 && errataHits.length === 0;
    addCheck(
      metric.scopes[0],
      `ground-truth-${metric.id}`,
      passed,
      passed
        ? metric.desc
        : !foundScope
          ? `No routes matched scope ${metric.scopes.join(', ')}`
          : [
              missingPats.length > 0
                ? `missing patterns: ${missingPats.map(String).join(', ')}${metric.error ? ` (${metric.error})` : ''}`
                : '',
              errataHits.length > 0 ? `erratum detected: ${errataHits.join('; ')}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
    );
  }

  // Check 5b: Mandatory Honest-Disclosure & Boundary Checks
  for (const disc of HONEST_DISCLOSURES) {
    const discScopes = Array.isArray(disc.scopes) ? disc.scopes : [disc.scope];
    const scoped = discScopes.flatMap((sc) => textsForScope(routeDisclosureTexts, sc));
    let passed = false;
    let detail = '';

    if (scoped.length === 0) {
      detail = `No routes matched scope ${discScopes.join(', ')}`;
    } else {
      const globalAnchorRe = new RegExp(disc.anchorRe.source, disc.anchorRe.flags.includes('g') ? disc.anchorRe.flags : disc.anchorRe.flags + 'g');
      const occurrences = [];
      const missing = [];
      for (const { urlPath, txt } of scoped) {
        globalAnchorRe.lastIndex = 0;
        let m;
        while ((m = globalAnchorRe.exec(txt)) !== null) {
          const start = Math.max(0, m.index - 600);
          const end = Math.min(txt.length, m.index + m[0].length + 600);
          const win = txt.slice(start, end);
          occurrences.push({ urlPath, match: m[0] });
          if (!disc.statusRe.test(win)) {
            const snippet = txt
              .slice(Math.max(0, m.index - 55), Math.min(txt.length, m.index + m[0].length + 55))
              .replace(/\s+/g, ' ')
              .trim();
            missing.push({ urlPath, match: m[0], index: m.index, snippet });
          }
          if (m.index === globalAnchorRe.lastIndex) globalAnchorRe.lastIndex++;
        }
      }
      if (occurrences.length === 0) {
        detail = `Missing disclosure anchor ${disc.anchorRe} in ${discScopes.join(', ')}`;
      } else if (missing.length === 0) {
        passed = true;
        detail = `All ${occurrences.length} anchor occurrence(s) across ${scoped.length} source(s) carry honest status (${disc.statusRe}) within ±600 chars`;
      } else {
        detail = `Found ${missing.length}/${occurrences.length} "${disc.anchorRe}" occurrence(s) in ${discScopes.join(', ')} WITHOUT honest status (${disc.statusRe}) within ±600 chars: ${missing
          .slice(0, 4)
          .map((x) => `${x.urlPath}@${x.index} "${x.match}" near "${x.snippet}"`)
          .join(' | ')}`;
      }
    }

    addCheck(discScopes[0], `honest-disclosure-${disc.id}`, passed, detail);
  }

  // Check 5d: Stale claim scan across feeds, search, labs, and shared data labels
  {
    const staleSources = [
      'llms.txt',
      'llms-full.txt',
      'agents.txt',
      '.well-known/agent.json',
      'data/search_index.json',
      'data/glossary.json',
      'data/papers_catalog.json',
      'data/ecosystem_sync.json',
    ];
    const labDir = path.join(site.rootDir, 'labs');
    if (fs.existsSync(labDir)) {
      const walkLabs = (d) => {
        for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
          const fp = path.join(d, entry.name);
          if (entry.isDirectory()) walkLabs(fp);
          else if (entry.isFile() && entry.name.endsWith('.html')) {
            staleSources.push(path.relative(site.rootDir, fp).split(path.sep).join('/'));
          }
        }
      };
      walkLabs(labDir);
    }
    const staleHits = [];
    for (const rel of staleSources) {
      const fp = path.join(site.rootDir, rel);
      if (!fs.existsSync(fp)) continue;
      const text = fs.readFileSync(fp, 'utf8');
      staleHits.push(...findStaleClaimHits(text, rel));
    }
    addCheck(
      '/data/',
      'stale-feed-search-lab-claims',
      staleHits.length === 0,
      staleHits.length === 0
        ? `0 stale BKT/F3/count/role claims across ${staleSources.length} feed, search, lab, and data sources`
        : `stale claims: ${staleHits.slice(0, 6).join('; ')}`
    );
  }

  // Check 4b: Strict Epistemic Claim Lint across dist/**/*.html and dist/**/*.js
  {
    const scan = runEpistemicClaimScan(site.rootDir, reviewedQuotes);
    addCheck(
      '/',
      'strict-epistemic-claim-lint',
      scan.violations.length === 0,
      scan.violations.length === 0
        ? `0 unqualified "zero/0/no free parameters" or "parameter-free" claims across ${scan.fileCount} HTML/JS files outside ${reviewedQuotes.size} separately checked historical quotations`
        : scan.violations
            .slice(0, 3)
            .map((v) => `${v.source}: "${v.match}" in "${v.snippet}"`)
            .join(' | ')
    );
  }

  // Check 5c: JSON Data Schema Assertions (unless --skip-data)
  if (!options.skipData) {
    const dataDir = path.join(site.rootDir, 'data');
    const schemaResults = validateDataBundles(dataDir, { isSmoke: options.smoke });
    for (const sr of schemaResults) {
      addCheck('/data/', sr.name, sr.passed, sr.detail);
    }

    // Check R3D benchmark status vs static prose consistency & 25-reload von Mises determinism (non-smoke)
    if (!options.smoke) {
      const manPath = path.join(dataDir, 'e1_e7_manifold.json');
      if (fs.existsSync(manPath)) {
        const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
        if (man.r3d_t1_t7?.e7c_benchmark?.status === 'available') {
          const idxFile = path.join(site.rootDir, 'index.html');
          const r3dFile = path.join(site.rootDir, 'manifold', '05-molecular-electron-density-r3d.html');
          const idxRaw = fs.existsSync(idxFile) ? fs.readFileSync(idxFile, 'utf8') : '';
          const r3dRaw = fs.existsSync(r3dFile) ? fs.readFileSync(r3dFile, 'utf8') : '';
          const staleIdx = /benchmark in-flight|remains pending/i.test(idxRaw);
          const staleR3d = /benchmark in-flight|remains pending/i.test(r3dRaw);
          addCheck(
            '/manifold/05-molecular-electron-density-r3d.html',
            'r3d-benchmark-prose-consistent',
            !staleIdx && !staleR3d,
            !staleIdx && !staleR3d
              ? 'index.html & 05-molecular-electron-density-r3d.html consistent with available 408-mol R3D benchmark'
              : `Stale R3D prose: index=${staleIdx}, r3d=${staleR3d}`
          );
        }
      }

      if (site.routes.some((r) => r.urlPath === '/curriculum/sections/06-von-mises.html')) {
        const readings = [];
        for (let trial = 0; trial < 25; trial++) {
          await page.goto(`${server.baseUrl}/curriculum/sections/06-von-mises.html`, { waitUntil: 'networkidle0', timeout: 30000 });
          await sleep(40);
          const txt = await page.evaluate(() => document.getElementById('cloud-readout')?.textContent || '');
          readings.push(txt);
        }
        const unique = [...new Set(readings)];
        const hasErratum = readings.some((t) => /(?:^|[^0-9])0\.2975?(?:[^0-9]|$)/.test(t));
        const deterministicOk = unique.length === 1 && !hasErratum && /sample\s*R/.test(unique[0] || '');
        addCheck(
          '/curriculum/sections/06-von-mises.html',
          'von-mises-25x-deterministic-initial-load',
          deterministicOk,
          deterministicOk
            ? `25 consecutive loads deterministically yielded "${unique[0]}"`
            : `unique=${JSON.stringify(unique)}, hasErratum=${hasErratum}`
        );
      }
    }
  }

  // Check 5d: Lean Equation Deep-Link Integrity (JSON membership + live browser inspector check)
  if (!options.skipData) {
    const leanPath = path.join(site.rootDir, 'data', 'lean_foundation.json');
    let validDecls = new Set();
    let leanLoadErr = '';
    try {
      const leanData = JSON.parse(fs.readFileSync(leanPath, 'utf8'));
      for (const n of leanData.nodes || []) {
        if (n?.decl) validDecls.add(n.decl);
      }
      for (const n of leanData.frontier_nodes || []) {
        if (n?.decl) validDecls.add(n.decl);
      }
    } catch (err) {
      leanLoadErr = err.message;
    }

    const dlList = [...discoveredDeepLinks.values()];
    const dlErrs = [];
    if (leanLoadErr) {
      dlErrs.push(`Failed reading lean_foundation.json: ${leanLoadErr}`);
    } else if (dlList.length === 0) {
      dlErrs.push('No Lean equation deep-links (/lean/...?node=...) found across site');
    } else {
      const missingFromJson = dlList.filter((dl) => !validDecls.has(dl.decl));
      if (missingFromJson.length > 0) {
        dlErrs.push(
          `Unknown decl(s) not in lean_foundation.json: ${missingFromJson
            .slice(0, 3)
            .map((m) => `${m.decl} (${m.source})`)
            .join(', ')}`
        );
      }

      // Navigate up to 12 unique deep-link URLs in headless Chrome, stratified across target Lean pathnames
      const byPath = new Map();
      for (const dl of dlList) {
        const p = dl.pathname || '/lean/';
        if (!byPath.has(p)) byPath.set(p, []);
        byPath.get(p).push(dl);
      }
      const sample = [];
      const queues = [...byPath.values()];
      while (sample.length < 12 && queues.some((q) => q.length > 0)) {
        for (const q of queues) {
          if (q.length > 0 && sample.length < 12) sample.push(q.shift());
        }
      }
      for (const dl of sample) {
        collectors.reset();
        try {
          const res = await page.goto(`${server.baseUrl}${dl.url}`, {
            waitUntil: 'networkidle0',
            timeout: 30000,
          });
          await sleep(180);
          const status = res ? res.status() : 0;
          if (status !== 200) {
            dlErrs.push(`${dl.url} -> HTTP ${status}`);
            continue;
          }
          const renderedHasDecl = await page.evaluate((targetDecl) => {
            const isVisible = (el) => {
              let cur = el;
              while (cur && cur.nodeType === 1) {
                if (cur.hasAttribute('hidden')) return false;
                const st = window.getComputedStyle(cur);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
                cur = cur.parentElement;
              }
              return true;
            };

            const INSPECTOR_SEL =
              '#lean-node-inspector, #node-inspector, [data-lean-inspector], .lean-inspector, .node-inspector, .node-detail, [data-inspector], [aria-label*="inspector" i]';
            const inspectors = [...document.querySelectorAll(INSPECTOR_SEL)];
            if (inspectors.length > 0) {
              return inspectors.some((el) => isVisible(el) && (el.innerText || el.textContent || '').includes(targetDecl));
            }

            const selectedRows = [
              ...document.querySelectorAll(
                'tr[aria-selected="true"], tr.selected, .lean-row-selected, [data-decl][aria-selected="true"], [data-decl].selected, [data-selected="true"]'
              ),
            ];
            if (selectedRows.some((el) => isVisible(el) && (el.innerText || el.textContent || '').includes(targetDecl))) {
              return true;
            }
            const searchInputs = [
              ...document.querySelectorAll('input[type="search"], input[data-lean-search], input[id*="search" i]'),
            ];
            if (searchInputs.some((el) => isVisible(el) && (el.value || '').includes(targetDecl))) {
              return true;
            }

            const SKIP_ANCESTORS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH']);
            const root = document.body || document.documentElement;
            if (!root) return false;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            const parts = [];
            let tn;
            while ((tn = walker.nextNode())) {
              let cur = tn.parentElement;
              let skip = false;
              while (cur) {
                if (SKIP_ANCESTORS.has(cur.tagName) || cur.hasAttribute('hidden')) {
                  skip = true;
                  break;
                }
                const st = window.getComputedStyle(cur);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
                  skip = true;
                  break;
                }
                cur = cur.parentElement;
              }
              if (!skip && tn.nodeValue) parts.push(tn.nodeValue);
            }
            return parts.join(' ').includes(targetDecl);
          }, dl.decl);
          const runtimeErrs = collectors.state.consoleErrors.length + collectors.state.pageErrors.length;
          if (!renderedHasDecl) {
            dlErrs.push(`${dl.url} did not render decl "${dl.decl}" in Lean inspector`);
          }
          if (runtimeErrs > 0) {
            dlErrs.push(`${dl.url} runtime errors (${runtimeErrs})`);
          }
        } catch (err) {
          dlErrs.push(`${dl.url} failed: ${err.message}`);
        }
      }
    }

    addCheck(
      '/lean/',
      'lean-deep-link-integrity',
      dlErrs.length === 0,
      dlErrs.length === 0
        ? `Verified ${dlList.length} unique Lean deep-link(s) against lean_foundation.json + ${Math.min(dlList.length, 12)} browser loads`
        : dlErrs.slice(0, 4).join(' | ')
    );
  }

  // Check 1, 2, 3: 3-Persona E2E Browser Journeys
  // Journey 1: Zero-Math Reader Path
  {
    collectors.reset();
    let j1Ok = true;
    let j1Msg = '';
    try {
      await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle0', timeout: 30000 });
      const homeText = await page.evaluate(() => document.body?.innerText || '');
      if (!/No AI|No Neural Networks|coherence|oscillator/i.test(homeText)) {
        throw new Error('Home page missing paradigm-first hero text');
      }

      const visibleLink = async selector => {
        for (const link of await page.$$(selector)) {
          if (await link.isVisible()) return link;
        }
        return null;
      };
      const glossaryLink = await visibleLink('a[href$="glossary.html"]');
      if (!glossaryLink) throw new Error('Home missing link to Glossary');
      await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), glossaryLink.click()]);

      const glossaryText = await page.evaluate(() => document.body?.innerText || '');
      if (!/Phase|Coherence|Manifold|Procrustes|Holonomy/i.test(glossaryText)) {
        throw new Error('Glossary missing core plain-language terms');
      }

      // Navigate to Curriculum
      const currLink = await visibleLink('a[href$="curriculum/"], a[href$="curriculum/index.html"]');
      if (currLink) {
        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), currLink.click()]);
      } else {
        await page.goto(`${server.baseUrl}/curriculum/`, { waitUntil: 'networkidle0' });
      }
      await scrollToBoot(page, { step: 500, delayMs: 50, settleMs: 180 });

      const currOrder = await page.evaluate(() => {
        const badges = [...document.querySelectorAll('.layer-badge')].map((b) => (b.textContent || '').toLowerCase());
        const iIdx = badges.findIndex((t) => t.includes('intuition'));
        const fIdx = badges.findIndex((t) => t.includes('formal'));
        return { badgesCount: badges.length, ok: iIdx === -1 || fIdx === -1 || iIdx <= fIdx };
      });
      if (!currOrder.ok) throw new Error('Curriculum formalism badge appeared before intuition badge');

      // Navigate to Foundations and test wireEquation + interactive slider/button
      await page.goto(`${server.baseUrl}/foundations/`, { waitUntil: 'networkidle0' });
      await scrollToBoot(page, { step: 500, delayMs: 50, settleMs: 180 });
      const eqSym = await page.$('.eq-symbol, .eq-sym');
      if (eqSym) {
        await eqSym.click();
        await sleep(100);
        const detailOk = await page.evaluate(() => {
          const d = document.querySelector('.eq-detail');
          return Boolean(d && window.getComputedStyle(d).display !== 'none' && (d.textContent || '').trim().length > 0);
        });
        if (!detailOk) throw new Error('Foundations wireEquation .eq-detail did not reveal');
      }

      const slider = await page.$('input[type="range"]');
      if (slider) {
        await page.evaluate((el) => {
          const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          s.call(el, el.max || '10');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, slider);
        await sleep(180);
      }

      if (collectors.state.consoleErrors.length + collectors.state.pageErrors.length > 0) {
        throw new Error(`Runtime errors: ${collectors.state.consoleErrors.concat(collectors.state.pageErrors).join('; ')}`);
      }
      j1Msg = 'Home -> Glossary -> Curriculum -> Foundations completed with 0 errors';
    } catch (err) {
      j1Ok = false;
      j1Msg = err.message;
    }
    addCheck('/', 'persona-journey-1-zero-math-reader', j1Ok, j1Msg);
  }

  // Journey 2: Mathematical Researcher Path
  {
    collectors.reset();
    let j2Ok = true;
    let j2Msg = '';
    try {
      const steps = ['/manifold/', '/lohecore/', '/mind/', '/physics/alpha/'];
      let interactiveSteps = 0;
      for (const st of steps) {
        const res = await page.goto(`${server.baseUrl}${st}`, { waitUntil: 'networkidle0', timeout: 30000 });
        if (!res || res.status() !== 200) throw new Error(`${st} returned ${res?.status()}`);
        await scrollToBoot(page, { step: 500, delayMs: 50, settleMs: 180 });

        const canvas = await page.$('canvas');
        const slider = await page.$('input[type="range"]');
        const btn = await page.$('main button:not(.theme-toggle):not(.sound-toggle), .interactive-panel button:not(.theme-toggle):not(.sound-toggle)');
        if (canvas && (slider || btn)) {
          const before = decodePng(await canvas.screenshot());
          if (slider) {
            await page.evaluate((el) => {
              const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              const target = el.value === el.max ? el.min : el.max;
              s.call(el, target);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }, slider);
          } else if (btn) {
            await btn.click();
          }
          await sleep(240);
          const after = decodePng(await canvas.screenshot());
          if (pixelDiffRatio(before, after) > 0.001) {
            interactiveSteps++;
          }
        }
      }
      if (interactiveSteps === 0) {
        throw new Error('No researcher pillar canvas updated on interaction');
      }
      if (collectors.state.consoleErrors.length + collectors.state.pageErrors.length > 0) {
        throw new Error(`Runtime errors: ${collectors.state.consoleErrors.concat(collectors.state.pageErrors).join('; ')}`);
      }
      j2Msg = `Traversed /manifold -> /lohecore -> /mind -> /physics/alpha (${interactiveSteps} live canvas deltas, 0 errors)`;
    } catch (err) {
      j2Ok = false;
      j2Msg = err.message;
    }
    addCheck('/manifold/', 'persona-journey-2-math-researcher', j2Ok, j2Msg);
  }

  // Journey 3: Lean 4 Proof Auditor Path
  {
    collectors.reset();
    let j3Ok = true;
    let j3Msg = '';
    try {
      const res = await page.goto(`${server.baseUrl}/lean/`, { waitUntil: 'networkidle0', timeout: 30000 });
      if (!res || res.status() !== 200) throw new Error(`/lean/ returned ${res?.status()}`);
      await scrollToBoot(page, { step: 500, delayMs: 50, settleMs: 180 });

      const leanText = await page.evaluate(() => document.body?.innerText || '');
      if (!/HARD\s+BOUNDARY/i.test(leanText)) throw new Error('Missing HARD BOUNDARY badge on /lean/');

      // Switch to Registry view if tabs exist
      const regTab = await page.$('[data-lean-view="registry"], button[data-view="registry"]');
      if (regTab) {
        await regTab.click();
        await sleep(150);
      }

      // Filter for K_BKT via rung=1 and kind=assumed if selects exist
      const filterCheck = await page.evaluate(() => {
        const isVisible = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const selects = [...document.querySelectorAll('select')].filter(isVisible);
        for (const s of selects) {
          const opt1 = [...s.options].find((o) => o.value === '1' || /rung\s*1/i.test(o.text));
          const optAssumed = [...s.options].find((o) => /assumed/i.test(o.value) || /assumed/i.test(o.text));
          if (opt1) {
            s.value = opt1.value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          } else if (optAssumed) {
            s.value = optAssumed.value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        const textAfterFilter = document.body?.innerText || '';
        const foundKbkt = /K_BKT/.test(textAfterFilter);

        // Reset selects
        for (const s of selects) {
          s.selectedIndex = 0;
          s.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const search = document.querySelector('input[type="search"], input[type="text"][placeholder*="search" i], input[type="text"][id*="search" i], input[data-lean-search]');
        let foundDirCut = true;
        if (search) {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(search, 'dirCut_spares_orthogonal');
          search.dispatchEvent(new Event('input', { bubbles: true }));
          search.dispatchEvent(new Event('change', { bubbles: true }));
          foundDirCut = /dirCut_spares_orthogonal/.test(document.body?.innerText || '');
          setter.call(search, '');
          search.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return { foundKbkt, foundDirCut };
      });

      if (!filterCheck.foundKbkt) throw new Error('Filtering rung=1/assumed did not display K_BKT');
      if (!filterCheck.foundDirCut) throw new Error('Searching dirCut_spares_orthogonal did not display node');

      // Check DAG and Keystone views
      for (const vName of ['dag', 'keystone']) {
        const tab = await page.$(`[data-lean-view="${vName}"], button[data-view="${vName}"]`);
        if (tab) {
          await tab.click();
          await sleep(150);
          const svgOk = await page.evaluate(() => {
            const isDisplayed = (el) => {
              let cur = el;
              while (cur && cur.nodeType === 1) {
                const cs = window.getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                cur = cur.parentElement;
              }
              return true;
            };
            const svgs = [...document.querySelectorAll('svg')].filter(isDisplayed);
            return svgs.length === 0 || svgs.some((s) => s.getBBox().width > 0);
          });
          if (!svgOk) throw new Error(`Lean ${vName} view rendered empty SVG`);
        }
      }

      if (collectors.state.consoleErrors.length + collectors.state.pageErrors.length > 0) {
        throw new Error(`Runtime errors: ${collectors.state.consoleErrors.concat(collectors.state.pageErrors).join('; ')}`);
      }
      j3Msg = 'HARD BOUNDARY, K_BKT filter, dirCut_spares_orthogonal search, and DAG/Keystone views verified';
    } catch (err) {
      j3Ok = false;
      j3Msg = err.message;
    }
    addCheck('/lean/', 'persona-journey-3-lean-auditor', j3Ok, j3Msg);
  }

  // Check 6: Multi-repo Git Asset Preservation Audit (unless --skip-git)
  if (!options.skipGit) {
    const gitResults = runGitPreservationAudit(options.workspaceRoot);
    for (const gr of gitResults) {
      addCheck('/git/', gr.name, gr.passed, gr.detail);
    }
  }

  return { checks };
}
